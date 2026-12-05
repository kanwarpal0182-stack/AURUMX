import { GoogleGenAI, Type } from '@google/genai';
import type { AiAnalysisResult, MarketSnapshot } from '../shared/types.ts';
import { getHistoricalSeries, getLiveMarketSnapshot } from './marketService.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function computeStatsFromSeries(closes: number[]) {
  if (closes.length < 2) {
    return { periodReturnPct: 0, annualizedVolatilityPct: 0, high: closes[0] ?? 0, low: closes[0] ?? 0 };
  }
  const first = closes[0];
  const last = closes[closes.length - 1];
  const periodReturnPct = Number((((last - first) / first) * 100).toFixed(2));
  const returns: number[] = [];
  for (let i = 1; i < closes.length; i++) {
    returns.push((closes[i] - closes[i - 1]) / closes[i - 1]);
  }
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance = returns.reduce((a, b) => a + (b - mean) ** 2, 0) / returns.length;
  const dailyStd = Math.sqrt(variance);
  const annualizedVolatilityPct = Number((dailyStd * Math.sqrt(252) * 100).toFixed(2));
  return {
    periodReturnPct,
    annualizedVolatilityPct,
    high: Math.max(...closes),
    low: Math.min(...closes),
  };
}

let aiReportCache: { data: AiAnalysisResult; expiresAt: number } | null = null;

export async function generateAiMarketReport(forceRefresh = false): Promise<AiAnalysisResult> {
  if (!forceRefresh && aiReportCache && aiReportCache.expiresAt > Date.now()) {
    return aiReportCache.data;
  }

  const ai = getGeminiClient();
  const [snapshot, goldHist, silverHist] = await Promise.all([
    getLiveMarketSnapshot(),
    getHistoricalSeries('GOLD', '3M', 'USD'),
    getHistoricalSeries('SILVER', '3M', 'USD'),
  ]);

  const goldStats = computeStatsFromSeries(goldHist.points.map((p) => p.close));
  const silverStats = computeStatsFromSeries(silverHist.points.map((p) => p.close));

  const dataContext = buildPromptContext(snapshot, goldStats, silverStats);

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Analyze the following verified bullion market snapshot and 3-month statistical summary. Produce a rigorous, plain-English institutional briefing for AURUMX readers.

${dataContext}`,
    config: {
      systemInstruction:
        'You are the Chief Precious Metals Strategist for AURUMX. Ground every number strictly in the provided data payload. Never invent prices, never guarantee future returns or price targets, and clearly separate observed factual data from analytical scenarios.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          regime: { type: Type.STRING, description: 'Bullish, Bearish, or Neutral for Gold' },
          silverRegime: { type: Type.STRING, description: 'Bullish, Bearish, or Neutral for Silver' },
          headline: { type: Type.STRING, description: 'Concise 8-12 word institutional market headline' },
          goldSummary: { type: Type.STRING, description: '2-3 sentence summary of current Gold spot and India 24K dynamics' },
          silverSummary: { type: Type.STRING, description: '2-3 sentence summary of Silver spot, industrial ratio, and India 1kg dynamics' },
          observedFacts: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '4 concise factual bullet statements quoting exact figures from the payload',
          },
          analyticalDrivers: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '4 analytical drivers and scenario considerations clearly framed as non-guaranteed market factors',
          },
          volatilityAssessment: { type: Type.STRING, description: '2 sentence comparison of Gold vs Silver realized volatility' },
          goldVsSilverRelativeView: { type: Type.STRING, description: '2 sentence commentary on the Gold/Silver ratio' },
          dailyReportMarkdown: {
            type: Type.STRING,
            description: 'Structured daily bullion report in plain prose paragraphs with clear headings',
          },
        },
        required: [
          'regime',
          'silverRegime',
          'headline',
          'goldSummary',
          'silverSummary',
          'observedFacts',
          'analyticalDrivers',
          'volatilityAssessment',
          'goldVsSilverRelativeView',
          'dailyReportMarkdown',
        ],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as Omit<
    AiAnalysisResult,
    'generatedAt' | 'dataSource' | 'isDemoDataBasis' | 'disclaimer'
  >;

  const normalizeRegime = (val?: string): 'Bullish' | 'Bearish' | 'Neutral' => {
    if (val === 'Bullish' || val === 'Bearish' || val === 'Neutral') return val;
    return 'Neutral';
  };

  const result: AiAnalysisResult = {
    generatedAt: new Date().toISOString(),
    dataSource: snapshot.source,
    isDemoDataBasis: snapshot.isDemoFallback,
    regime: normalizeRegime(parsed.regime),
    silverRegime: normalizeRegime(parsed.silverRegime),
    headline: parsed.headline || 'Precious Metals Daily Intelligence Briefing',
    goldSummary: parsed.goldSummary || '',
    silverSummary: parsed.silverSummary || '',
    observedFacts: parsed.observedFacts || [],
    analyticalDrivers: parsed.analyticalDrivers || [],
    volatilityAssessment: parsed.volatilityAssessment || '',
    goldVsSilverRelativeView: parsed.goldVsSilverRelativeView || '',
    dailyReportMarkdown: parsed.dailyReportMarkdown || '',
    disclaimer:
      'Informational intelligence only. Observed figures reflect sourced market feeds at the timestamp above; forward scenarios are analytical commentary and never guarantee future prices or investment returns.',
  };

  aiReportCache = {
    data: result,
    expiresAt: Date.now() + 5 * 60 * 1000,
  };
  return result;
}

export async function askAiMarketAnalyst(question: string): Promise<{
  answer: string;
  generatedAt: string;
  dataSource: string;
  isDemoDataBasis: boolean;
}> {
  const ai = getGeminiClient();
  const [snapshot, goldHist, silverHist] = await Promise.all([
    getLiveMarketSnapshot(),
    getHistoricalSeries('GOLD', '3M', 'USD'),
    getHistoricalSeries('SILVER', '3M', 'USD'),
  ]);

  const goldStats = computeStatsFromSeries(goldHist.points.map((p) => p.close));
  const silverStats = computeStatsFromSeries(silverHist.points.map((p) => p.close));
  const dataContext = buildPromptContext(snapshot, goldStats, silverStats);

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Verified Market Data Context:
${dataContext}

User Question: ${question.slice(0, 600)}`,
    config: {
      systemInstruction:
        'You are the AURUMX Precious Metals Intelligence Analyst. Answer in clear, accessible language grounded strictly in the provided verified market figures. Explicitly distinguish observed market data from analytical commentary, and never promise or guarantee future price targets or investment returns.',
    },
  });

  return {
    answer: response.text ?? 'No analysis returned.',
    generatedAt: new Date().toISOString(),
    dataSource: snapshot.source,
    isDemoDataBasis: snapshot.isDemoFallback,
  };
}

function buildPromptContext(
  snapshot: MarketSnapshot,
  goldStats: ReturnType<typeof computeStatsFromSeries>,
  silverStats: ReturnType<typeof computeStatsFromSeries>
): string {
  return JSON.stringify(
    {
      timestamp: snapshot.timestamp,
      source: snapshot.source,
      isReferenceFallback: snapshot.isDemoFallback,
      xauUsd: snapshot.spot.xauUsd,
      xauChangePct24h: snapshot.spot.xauChangePct24h,
      xagUsd: snapshot.spot.xagUsd,
      xagChangePct24h: snapshot.spot.xagChangePct24h,
      goldSilverRatio: snapshot.spot.goldSilverRatio,
      usdInr: snapshot.fx.usdInr,
      india24kPer10gInr: snapshot.india.gold24k.g10,
      india22kPer10gInr: snapshot.india.gold22k.g10,
      indiaSilverPer1kgInr: snapshot.india.silver.kg1,
      threeMonthGoldReturnPct: goldStats.periodReturnPct,
      threeMonthGoldAnnualizedVolPct: goldStats.annualizedVolatilityPct,
      threeMonthGoldRangeUsd: [goldStats.low, goldStats.high],
      threeMonthSilverReturnPct: silverStats.periodReturnPct,
      threeMonthSilverAnnualizedVolPct: silverStats.annualizedVolatilityPct,
      threeMonthSilverRangeUsd: [silverStats.low, silverStats.high],
    },
    null,
    2
  );
}
