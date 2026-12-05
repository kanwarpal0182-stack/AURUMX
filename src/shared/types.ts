export type MetalType = 'GOLD' | 'SILVER';
export type TimeframeType = '1D' | '1W' | '1M' | '3M' | '6M' | '1Y' | '5Y' | 'ALL';
export type ChartStyleType = 'candlestick' | 'line' | 'area' | 'bar';

export interface OhlcPoint {
  time: string; // YYYY-MM-DD or unix seconds string/number handled on client
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface CityBullionRate {
  city: string;
  state: string;
  gold24kPer10g: number;
  gold22kPer10g: number;
  gold18kPer10g: number;
  gold24kPer1g: number;
  gold22kPer1g: number;
  gold18kPer1g: number;
  silverPer1g: number;
  silverPer1kg: number;
  dailyDiffGold10g: number;
  dailyDiffSilver1kg: number;
  makingChargeEstimatePct: number;
}

export interface MarketSnapshot {
  timestamp: string;
  isDemoFallback: boolean;
  fallbackReason?: string;
  source: string;
  dataDelay: string;
  marketStatus: {
    globalSpot: 'OPEN' | 'WEEKEND_CLOSED' | 'DAILY_BREAK';
    comexFutures: 'OPEN' | 'CLOSED';
    indiaMcx: 'OPEN' | 'CLOSED';
    nextSessionNote: string;
  };
  spot: {
    xauUsd: number;
    xauChange24h: number;
    xauChangePct24h: number;
    xauOpen: number;
    xauHigh: number;
    xauLow: number;
    xauPrevClose: number;
    xagUsd: number;
    xagChange24h: number;
    xagChangePct24h: number;
    xagOpen: number;
    xagHigh: number;
    xagLow: number;
    xagPrevClose: number;
    goldSilverRatio: number;
  };
  futures: {
    comexGoldUsd: number;
    comexGoldChangePct: number;
    comexSilverUsd: number;
    comexSilverChangePct: number;
  };
  fx: {
    usdInr: number;
    usdEur: number;
    usdGbp: number;
    source: string;
  };
  international: {
    goldPerOz: { USD: number; INR: number; EUR: number; GBP: number };
    silverPerOz: { USD: number; INR: number; EUR: number; GBP: number };
  };
  india: {
    gold24k: { g1: number; g8: number; g10: number; g100: number; kg1: number };
    gold22k: { g1: number; g8: number; g10: number; g100: number; kg1: number };
    gold18k: { g1: number; g8: number; g10: number; g100: number; kg1: number };
    gold14k: { g1: number; g8: number; g10: number; g100: number; kg1: number };
    silver: { g1: number; g100: number; kg1: number };
    goldChangePct: number;
    silverChangePct: number;
    importDutyPct: number;
    gstPct: number;
    cities: CityBullionRate[];
  };
  sparklines: {
    gold: number[];
    silver: number[];
  };
}

export interface HistoricalSeriesResponse {
  symbol: string;
  metal: MetalType;
  currency: 'USD' | 'INR';
  timeframe: TimeframeType;
  source: string;
  isDemoFallback: boolean;
  lastUpdated: string;
  points: OhlcPoint[];
  comparisonSilverPoints?: OhlcPoint[];
}

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  content: string;
  category:
    | 'Gold News'
    | 'Silver News'
    | 'Commodity News'
    | 'Global Economy'
    | 'RBI Updates'
    | 'Inflation Updates'
    | 'International Market News'
    | 'Precious Metals Analysis';
  source: string;
  imageUrl: string;
  publishedAt: string;
  featured: boolean;
}

export interface PriceAlert {
  id: string;
  userId: string;
  metal: MetalType;
  currency: 'USD' | 'INR';
  unit: 'oz' | '10g' | '1g' | '1kg';
  direction: 'ABOVE' | 'BELOW';
  intent: 'BUY' | 'SELL';
  targetPrice: number;
  active: boolean;
  triggeredAt: string | null;
  createdAt: string;
}

export interface SavedCalculation {
  id: string;
  userId: string;
  type: 'GOLD' | 'SILVER' | 'INVESTMENT' | 'COMPARISON' | 'JEWELLERY';
  title: string;
  summary: string;
  inputs: Record<string, string | number>;
  result: Record<string, string | number>;
  createdAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  theme: 'dark' | 'light';
  favoriteMarkets: string[];
  watchlist: string[];
  emailNotifications: boolean;
  browserNotifications: boolean;
  createdAt: string;
}

export interface AiAnalysisResult {
  generatedAt: string;
  dataSource: string;
  isDemoDataBasis: boolean;
  regime: 'Bullish' | 'Bearish' | 'Neutral';
  silverRegime: 'Bullish' | 'Bearish' | 'Neutral';
  headline: string;
  goldSummary: string;
  silverSummary: string;
  observedFacts: string[];
  analyticalDrivers: string[];
  volatilityAssessment: string;
  goldVsSilverRelativeView: string;
  dailyReportMarkdown: string;
  disclaimer: string;
}

export interface SiteConfig {
  announcement: string;
  seoTitle: string;
  seoDescription: string;
  maintenanceMode: boolean;
  providerPriority: string[];
}
