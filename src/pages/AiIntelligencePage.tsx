import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Send, ShieldAlert } from 'lucide-react';
import type { AiAnalysisResult } from '../shared/types.ts';
import { formatTimestampIST } from '../utils/formatters.ts';

export const AiIntelligencePage: React.FC = () => {
  const [report, setReport] = useState<AiAnalysisResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [question, setQuestion] = useState('');
  const [qaHistory, setQaHistory] = useState<
    Array<{ q: string; a: string; source: string; ts: string }>
  >([]);
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);

  const loadReport = useCallback(async (force = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/ai/report${force ? '?refresh=true' : ''}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI analysis failed');
      setReport(data as AiAnalysisResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate AI report');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setAsking(true);
    setAskError(null);
    try {
      const res = await fetch('/api/ai/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analyst request failed');
      setQaHistory((prev) => [
        { q: question, a: data.answer, source: data.dataSource, ts: data.generatedAt },
        ...prev,
      ]);
      setQuestion('');
    } catch (err) {
      setAskError(err instanceof Error ? err.message : 'Unable to process question');
    } finally {
      setAsking(false);
    }
  };

  const regimeClass = (r: 'Bullish' | 'Bearish' | 'Neutral') =>
    r === 'Bullish'
      ? 'text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/10'
      : r === 'Bearish'
      ? 'text-red-600 dark:text-red-400 border-red-500/30 bg-red-500/10'
      : 'text-amber-600 dark:text-amber-300 border-amber-500/30 bg-amber-500/10';

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            AI Precious Metals Market Intelligence
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Synthesized directly from live sourced spot, COMEX, FX, and 3-month volatility series. Observed facts are separated from analytical commentary.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadReport(true)}
          disabled={loading}
          className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-[#D4AF37] flex items-center gap-2 whitespace-nowrap disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Regenerate Daily Report
        </button>
      </div>

      {loading && (
        <div className="space-y-4">
          <div className="h-32 rounded-xl bg-slate-200/70 dark:bg-[#111827] animate-pulse" />
          <div className="h-64 rounded-xl bg-slate-200/70 dark:bg-[#111827] animate-pulse" />
        </div>
      )}

      {error && !loading && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-5 text-xs text-red-600 dark:text-red-400 space-y-2">
          <div className="font-semibold">AI Market Report Unavailable</div>
          <div>{error}</div>
        </div>
      )}

      {report && !loading && (
        <>
          {/* Headline & Regime Indicators */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Data Basis: {report.dataSource}
                {report.isDemoDataBasis ? ' (Reference Snapshot)' : ''} · Generated{' '}
                {formatTimestampIST(report.generatedAt)}
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className={`px-2.5 py-1 rounded border ${regimeClass(report.regime)}`}>
                  Gold Regime: {report.regime}
                </span>
                <span className={`px-2.5 py-1 rounded border ${regimeClass(report.silverRegime)}`}>
                  Silver Regime: {report.silverRegime}
                </span>
              </div>
            </div>

            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {report.headline}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3 border-t border-slate-200 dark:border-slate-800/80">
              <div>
                <h3 className="text-xs font-semibold text-[#B48C17] dark:text-[#D4AF37] mb-1.5">
                  AI Gold Market Summary
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {report.goldSummary}
                </p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-slate-700 dark:text-[#C0C7D1] mb-1.5">
                  AI Silver Market Summary
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {report.silverSummary}
                </p>
              </div>
            </div>
          </section>

          {/* Strict Separation: Observed Facts vs Analytical Drivers */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Observed Market Data (Factual)
              </h3>
              <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                {report.observedFacts.map((fact, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {fact}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Analytical Trend Drivers (Non-Guaranteed Commentary)
              </h3>
              <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-4">
                {report.analyticalDrivers.map((drv, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {drv}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Volatility & Relative Performance + Daily Report */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Volatility Analysis
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  {report.volatilityAssessment}
                </p>
              </div>
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800/80">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Gold vs Silver Relative View
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  {report.goldVsSilverRelativeView}
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                AI Daily Bullion Market Report
              </h3>
              <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {report.dailyReportMarkdown}
              </div>
            </div>
          </section>

          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3 text-xs text-amber-800 dark:text-amber-300">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{report.disclaimer}</span>
          </div>
        </>
      )}

      {/* Interactive Market Explainer */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Ask the Market Intelligence Desk
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Ask plain-language questions about today’s Gold/Silver movements, USD/INR impact, or Gold-Silver ratio.
          </p>
        </div>

        <form onSubmit={handleAsk} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g., Why is India 24K gold moving relative to XAU/USD today?"
            className="flex-1 h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm text-slate-900 dark:text-white"
          />
          <button
            type="submit"
            disabled={asking || !question.trim()}
            className="h-10 px-5 rounded-lg bg-[#D4AF37] hover:bg-[#c39e2c] text-[#080B12] font-semibold text-xs flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            {asking ? 'Analyzing...' : 'Analyze'}
          </button>
        </form>

        {askError && <div className="text-xs text-red-500">{askError}</div>}

        {qaHistory.length > 0 && (
          <div className="space-y-4 pt-2">
            {qaHistory.map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-lg bg-slate-50 dark:bg-[#0D1320] border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="text-xs font-semibold text-slate-900 dark:text-white">{item.q}</div>
                <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {item.a}
                </div>
                <div className="text-[11px] text-slate-500">
                  Data Basis: {item.source} · {formatTimestampIST(item.ts)}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
