import React, { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { TradingViewChart } from '../components/TradingViewChart.tsx';
import { useAurum } from '../context/AurumContext.tsx';
import type { HistoricalSeriesResponse, MetalType } from '../shared/types.ts';
import {
  formatCurrency,
  formatINR,
  formatSignedPct,
  formatTimestampIST,
  formatUSD,
} from '../utils/formatters.ts';

interface LiveTerminalPageProps {
  metal: MetalType;
  mode?: 'live' | 'today' | 'international' | 'historical';
}

export const LiveTerminalPage: React.FC<LiveTerminalPageProps> = ({
  metal,
  mode = 'live',
}) => {
  const { market } = useAurum();
  const [recentHistory, setRecentHistory] = useState<HistoricalSeriesResponse | null>(null);

  useEffect(() => {
    fetch(`/api/markets/history?metal=${metal}&timeframe=1M&currency=USD`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setRecentHistory(d);
      })
      .catch(() => {});
  }, [metal]);

  if (!market) {
    return <div className="h-64 rounded-xl bg-slate-200/70 dark:bg-[#111827] animate-pulse" />;
  }

  const isGold = metal === 'GOLD';
  const spotPrice = isGold ? market.spot.xauUsd : market.spot.xagUsd;
  const pct = isGold ? market.spot.xauChangePct24h : market.spot.xagChangePct24h;
  const delta = isGold ? market.spot.xauChange24h : market.spot.xagChange24h;
  const open = isGold ? market.spot.xauOpen : market.spot.xagOpen;
  const high = isGold ? market.spot.xauHigh : market.spot.xagHigh;
  const low = isGold ? market.spot.xauLow : market.spot.xagLow;
  const prev = isGold ? market.spot.xauPrevClose : market.spot.xagPrevClose;
  const comex = isGold ? market.futures.comexGoldUsd : market.futures.comexSilverUsd;
  const multi = isGold ? market.international.goldPerOz : market.international.silverPerOz;

  const pageTitle =
    mode === 'international'
      ? `International ${isGold ? 'Gold (XAU)' : 'Silver (XAG)'} Market`
      : mode === 'historical'
      ? `Historical ${isGold ? 'Gold' : 'Silver'} Rates & Price Archive`
      : mode === 'today'
      ? `${isGold ? 'Gold' : 'Silver'} Price Today`
      : `Live ${isGold ? 'Gold' : 'Silver'} Rate & Terminal`;

  return (
    <div className="space-y-8">
      {/* Terminal Quote Header */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {isGold ? 'XAU / USD · LBMA / COMEX' : 'XAG / USD · LBMA / COMEX'} ·{' '}
              {market.marketStatus.globalSpot.replace('_', ' ')} · Updated{' '}
              {formatTimestampIST(market.timestamp)}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
              {pageTitle}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Source: {market.source} · {market.dataDelay}
            </p>
          </div>

          <div className="flex flex-wrap items-baseline gap-4">
            <div className="text-3xl sm:text-4xl font-mono tabular-nums font-bold text-slate-900 dark:text-white">
              {formatUSD(spotPrice)}
              <span className="text-xs font-sans font-normal text-slate-500 dark:text-slate-400 ml-1">
                / oz
              </span>
            </div>
            <div
              className={`inline-flex items-center gap-1 text-sm font-mono tabular-nums font-semibold ${
                pct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
              }`}
            >
              {pct >= 0 ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
              {delta >= 0 ? '+' : ''}
              {formatUSD(delta)} ({formatSignedPct(pct)})
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mt-6 pt-5 border-t border-slate-200 dark:border-slate-800/80 font-mono tabular-nums text-xs">
          <div>
            <div className="font-sans text-slate-500 dark:text-slate-400">Session Open</div>
            <div className="font-semibold text-slate-900 dark:text-white mt-0.5">{formatUSD(open)}</div>
          </div>
          <div>
            <div className="font-sans text-slate-500 dark:text-slate-400">Day High</div>
            <div className="font-semibold text-slate-900 dark:text-white mt-0.5">{formatUSD(high)}</div>
          </div>
          <div>
            <div className="font-sans text-slate-500 dark:text-slate-400">Day Low</div>
            <div className="font-semibold text-slate-900 dark:text-white mt-0.5">{formatUSD(low)}</div>
          </div>
          <div>
            <div className="font-sans text-slate-500 dark:text-slate-400">Previous Close</div>
            <div className="font-semibold text-slate-900 dark:text-white mt-0.5">{formatUSD(prev)}</div>
          </div>
          <div>
            <div className="font-sans text-slate-500 dark:text-slate-400">COMEX Futures</div>
            <div className="font-semibold text-[#B48C17] dark:text-[#D4AF37] mt-0.5">{formatUSD(comex)}</div>
          </div>
          <div>
            <div className="font-sans text-slate-500 dark:text-slate-400">USD / INR</div>
            <div className="font-semibold text-slate-900 dark:text-white mt-0.5">₹{market.fx.usdInr.toFixed(2)}</div>
          </div>
        </div>
      </section>

      {/* Multi-Currency Conversion Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {(['USD', 'INR', 'EUR', 'GBP'] as const).map((cur) => (
          <div
            key={cur}
            className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-4"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {isGold ? 'Gold' : 'Silver'} per Troy Oz ({cur})
            </div>
            <div className="text-xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-1">
              {formatCurrency(multi[cur], cur)}
            </div>
          </div>
        ))}
      </section>

      {/* Full Interactive TradingView Chart */}
      <TradingViewChart
        defaultMetal={metal}
        defaultTimeframe={mode === 'historical' ? '1Y' : '3M'}
        height={460}
      />

      {/* Historical Daily OHLC Archive Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent Daily Historical Rates ({isGold ? 'XAU / GC=F' : 'XAG / SI=F'})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              USD per troy ounce OHLC + Indian landed parity equivalent
            </p>
          </div>
          {recentHistory && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {recentHistory.source}
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-[#0D1320] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="text-left font-medium px-4 py-3">Date</th>
                <th className="text-right font-medium px-4 py-3">Open (USD)</th>
                <th className="text-right font-medium px-4 py-3">High (USD)</th>
                <th className="text-right font-medium px-4 py-3">Low (USD)</th>
                <th className="text-right font-medium px-4 py-3">Close (USD)</th>
                <th className="text-right font-medium px-4 py-3">
                  Est. India Parity ({isGold ? '24K 10g' : '1kg'})
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono tabular-nums">
              {(recentHistory?.points || [])
                .slice(-15)
                .reverse()
                .map((row) => {
                  const indiaEq = isGold
                    ? Math.round((row.close / 31.1034768) * market.fx.usdInr * 1.06 * 1.0125 * 10)
                    : Math.round((row.close / 31.1034768) * market.fx.usdInr * 1.06 * 1.015 * 1000);
                  return (
                    <tr key={row.time} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-2.5 text-slate-800 dark:text-slate-200">{row.time}</td>
                      <td className="px-4 py-2.5 text-right text-slate-600 dark:text-slate-400">{formatUSD(row.open)}</td>
                      <td className="px-4 py-2.5 text-right text-slate-600 dark:text-slate-400">{formatUSD(row.high)}</td>
                      <td className="px-4 py-2.5 text-right text-slate-600 dark:text-slate-400">{formatUSD(row.low)}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-slate-900 dark:text-white">{formatUSD(row.close)}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-[#B48C17] dark:text-[#D4AF37]">{formatINR(indiaEq)}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
