import React, { useEffect, useState } from 'react';
import { TradingViewChart } from '../components/TradingViewChart.tsx';
import { useAurum } from '../context/AurumContext.tsx';
import type { HistoricalSeriesResponse } from '../shared/types.ts';
import { formatINR, formatSignedPct, formatUSD } from '../utils/formatters.ts';

export const ComparisonPage: React.FC = () => {
  const { market } = useAurum();
  const [gold1Y, setGold1Y] = useState<HistoricalSeriesResponse | null>(null);
  const [silver1Y, setSilver1Y] = useState<HistoricalSeriesResponse | null>(null);

  useEffect(() => {
    Promise.all([
      fetch('/api/markets/history?metal=GOLD&timeframe=1Y&currency=USD').then((r) => r.json()),
      fetch('/api/markets/history?metal=SILVER&timeframe=1Y&currency=USD').then((r) => r.json()),
    ])
      .then(([g, s]) => {
        setGold1Y(g);
        setSilver1Y(s);
      })
      .catch(() => {});
  }, []);

  if (!market) {
    return <div className="h-64 rounded-xl bg-slate-200/70 dark:bg-[#111827] animate-pulse" />;
  }

  const calcReturn = (series: HistoricalSeriesResponse | null) => {
    if (!series || series.points.length < 2) return null;
    const first = series.points[0].close;
    const last = series.points[series.points.length - 1].close;
    return Number((((last - first) / first) * 100).toFixed(2));
  };

  const gold1YRet = calcReturn(gold1Y);
  const silver1YRet = calcReturn(silver1Y);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          Gold vs Silver &amp; Macro Comparison
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Relative performance, Gold-to-Silver ratio, currency purchasing power (USD/INR), and inflation hedging metrics.
        </p>
      </div>

      {/* Key Ratio Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Gold / Silver Ratio</div>
          <div className="text-2xl font-mono tabular-nums font-bold text-[#B48C17] dark:text-[#D4AF37] mt-1">
            {market.spot.goldSilverRatio}x
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
            Ounces of silver required to buy 1 oz of gold
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Gold Spot (USD / INR)</div>
          <div className="text-xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1">
            {formatUSD(market.spot.xauUsd)}
          </div>
          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1">
            24K India: {formatINR(market.india.gold24k.g10)} / 10g
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Silver Spot (USD / INR)</div>
          <div className="text-xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1">
            {formatUSD(market.spot.xagUsd)}
          </div>
          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1">
            India 1kg: {formatINR(market.india.silver.kg1)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">1-Year Period Spread</div>
          <div className="text-xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1">
            {gold1YRet !== null ? `Au ${formatSignedPct(gold1YRet)}` : 'Loading...'}
          </div>
          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-1">
            {silver1YRet !== null ? `Ag ${formatSignedPct(silver1YRet)}` : 'Calculating...'}
          </p>
        </div>
      </section>

      {/* Normalized Comparison Chart */}
      <TradingViewChart
        defaultMetal="GOLD"
        defaultTimeframe="1Y"
        defaultCompare={true}
        height={440}
        title="Normalized Gold vs Silver Relative Performance (%)"
      />

      {/* Macro Comparison Table: Gold vs Silver vs USD vs INR vs Inflation */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800/80">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Structural Asset &amp; Purchasing Power Comparison
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Comparing monetary bullion against fiat benchmarks and long-run inflation characteristics
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-[#0D1320] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="text-left font-medium px-4 py-3">Benchmark / Asset</th>
                <th className="text-left font-medium px-4 py-3">Primary Role</th>
                <th className="text-right font-medium px-4 py-3">Current Quote / Benchmark</th>
                <th className="text-right font-medium px-4 py-3">24h Move</th>
                <th className="text-left font-medium px-4 py-3">Inflation &amp; Volatility Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
              <tr>
                <td className="px-4 py-3 font-semibold text-[#B48C17] dark:text-[#D4AF37]">Gold (XAU/USD)</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">Monetary Reserve &amp; Sovereign Hedge</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                  {formatUSD(market.spot.xauUsd)} / oz
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">{formatSignedPct(market.spot.xauChangePct24h)}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-400">Lower volatility; central bank reserve anchor</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-[#C0C7D1]">Silver (XAG/USD)</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">Dual Monetary + Industrial (Solar/Tech)</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                  {formatUSD(market.spot.xagUsd)} / oz
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">{formatSignedPct(market.spot.xagChangePct24h)}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-400">Higher beta; industrial demand sensitivity</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">USD / INR Exchange</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">Domestic Import Parity Multiplier</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                  ₹{market.fx.usdInr.toFixed(2)} / USD
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">FX Live</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-400">INR depreciation amplifies domestic gold returns</td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">India CPI Inflation Target</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">Purchasing Power Hurdle (RBI Band)</td>
                <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                  4.0% (±2.0%)
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">Policy Band</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-400">Long-term real-rate &amp; currency hedge benchmark</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
