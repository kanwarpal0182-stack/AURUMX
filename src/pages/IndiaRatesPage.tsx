import React, { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Search } from 'lucide-react';
import { TradingViewChart } from '../components/TradingViewChart.tsx';
import { useAurum } from '../context/AurumContext.tsx';
import { formatINR, formatSignedPct, formatTimestampIST } from '../utils/formatters.ts';

interface IndiaRatesPageProps {
  metalFocus?: 'GOLD' | 'SILVER';
  cityMode?: boolean;
}

export const IndiaRatesPage: React.FC<IndiaRatesPageProps> = ({
  metalFocus = 'GOLD',
  cityMode = false,
}) => {
  const { market, selectedCity, setSelectedCity } = useAurum();
  const [citySearch, setCitySearch] = useState('');

  const filteredCities = useMemo(() => {
    if (!market) return [];
    const q = citySearch.trim().toLowerCase();
    if (!q) return market.india.cities;
    return market.india.cities.filter(
      (c) => c.city.toLowerCase().includes(q) || c.state.toLowerCase().includes(q)
    );
  }, [market, citySearch]);

  if (!market) {
    return (
      <div className="h-64 rounded-xl bg-slate-200/70 dark:bg-[#111827] animate-pulse" />
    );
  }

  const activeCity =
    market.india.cities.find((c) => c.city === selectedCity) || market.india.cities[0];

  const gold24kWithGst = Math.round(activeCity.gold24kPer10g * (1 + market.india.gstPct / 100));
  const gold22kMaking = Math.round(
    activeCity.gold22kPer10g * (activeCity.makingChargeEstimatePct / 100)
  );
  const gold22kJewellerEst = Math.round(
    (activeCity.gold22kPer10g + gold22kMaking) * (1 + market.india.gstPct / 100)
  );

  return (
    <div className="space-y-8">
      {/* Header & City Selector */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              India Bullion Market · {activeCity.city}, {activeCity.state} · Updated{' '}
              {formatTimestampIST(market.timestamp)}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
              {cityMode
                ? `${metalFocus === 'GOLD' ? 'Gold' : 'Silver'} Rate by City in India`
                : `${metalFocus === 'GOLD' ? 'Gold' : 'Silver'} Rate in India Today`}
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 max-w-2xl">
              Landed parity includes {market.india.importDutyPct}% effective customs duty &amp; AIDC. Indicative bullion rates are separated from retail jeweller quotations (3% GST + making charges).
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <label className="text-xs text-slate-500 dark:text-slate-400">
              Selected City
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="mt-1 block h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm font-medium text-slate-900 dark:text-white"
              >
                {market.india.cities.map((c) => (
                  <option key={c.city} value={c.city}>
                    {c.city} ({c.state})
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* City Highlight Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-5 border-t border-slate-200 dark:border-slate-800/80">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {activeCity.city} 24K (10g)
            </div>
            <div className="text-xl font-mono tabular-nums font-bold text-[#B48C17] dark:text-[#D4AF37] mt-0.5">
              {formatINR(activeCity.gold24kPer10g)}
            </div>
            <div
              className={`text-xs font-mono tabular-nums mt-0.5 inline-flex items-center gap-0.5 ${
                market.india.goldChangePct >= 0
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {market.india.goldChangePct >= 0 ? (
                <ArrowUpRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowDownRight className="w-3.5 h-3.5" />
              )}
              {formatSignedPct(market.india.goldChangePct)}
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {activeCity.city} 22K (10g)
            </div>
            <div className="text-xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-0.5">
              {formatINR(activeCity.gold22kPer10g)}
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
              1g: {formatINR(activeCity.gold22kPer1g)}
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {activeCity.city} 18K (10g)
            </div>
            <div className="text-xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-0.5">
              {formatINR(activeCity.gold18kPer10g)}
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
              1g: {formatINR(activeCity.gold18kPer1g)}
            </div>
          </div>

          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {activeCity.city} Silver (1kg)
            </div>
            <div className="text-xl font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-0.5">
              {formatINR(activeCity.silverPer1kg)}
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
              1g: {formatINR(activeCity.silverPer1g, 2)}
            </div>
          </div>
        </div>
      </section>

      {/* Indicative Rate vs Actual Jeweller Quotation Breakdown */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Indicative Bullion Market Rate ({activeCity.city})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pure metal benchmark derived from XAU/USD spot, USD/INR interbank exchange, customs duty, and regional bullion parity—excluding showroom making charges and GST.
          </p>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs font-mono tabular-nums">
            <div className="py-2 flex justify-between">
              <span className="font-sans text-slate-600 dark:text-slate-400">24K Bullion Base (10g)</span>
              <span className="font-semibold text-slate-900 dark:text-white">{formatINR(activeCity.gold24kPer10g)}</span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="font-sans text-slate-600 dark:text-slate-400">Applicable GST (3%)</span>
              <span className="text-slate-700 dark:text-slate-300">+{formatINR(gold24kWithGst - activeCity.gold24kPer10g)}</span>
            </div>
            <div className="py-2 flex justify-between font-semibold">
              <span className="font-sans text-slate-900 dark:text-white">24K Coin/Bar Tax-Paid Est.</span>
              <span className="text-[#B48C17] dark:text-[#D4AF37]">{formatINR(gold24kWithGst)}</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Estimated 22K Retail Jeweller Quotation ({activeCity.city})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Actual jeweller invoices include fabrication/making charges (~{activeCity.makingChargeEstimatePct}% typical city average) plus 3% GST on total metal + making value.
          </p>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs font-mono tabular-nums">
            <div className="py-2 flex justify-between">
              <span className="font-sans text-slate-600 dark:text-slate-400">22K Metal Value (10g)</span>
              <span className="text-slate-900 dark:text-white">{formatINR(activeCity.gold22kPer10g)}</span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="font-sans text-slate-600 dark:text-slate-400">Est. Making Charges ({activeCity.makingChargeEstimatePct}%)</span>
              <span className="text-slate-700 dark:text-slate-300">+{formatINR(gold22kMaking)}</span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="font-sans text-slate-600 dark:text-slate-400">GST (3% on Metal + Making)</span>
              <span className="text-slate-700 dark:text-slate-300">+{formatINR(gold22kJewellerEst - activeCity.gold22kPer10g - gold22kMaking)}</span>
            </div>
            <div className="py-2 flex justify-between font-semibold">
              <span className="font-sans text-slate-900 dark:text-white">Estimated Showroom Invoice (10g)</span>
              <span className="text-[#B48C17] dark:text-[#D4AF37]">{formatINR(gold22kJewellerEst)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* All 15 Cities Comparison Table */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              City-Wise Gold &amp; Silver Rates Across 15 Indian Hubs
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any city row to set it as your active regional benchmark
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="search"
              value={citySearch}
              onChange={(e) => setCitySearch(e.target.value)}
              placeholder="Filter city or state..."
              className="w-full h-8 pl-8 pr-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080B12] text-xs text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-[#0D1320] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="text-left font-medium px-4 py-3">City</th>
                <th className="text-right font-medium px-4 py-3">24K (10g)</th>
                <th className="text-right font-medium px-4 py-3">22K (10g)</th>
                <th className="text-right font-medium px-4 py-3">18K (10g)</th>
                <th className="text-right font-medium px-4 py-3">Silver (1g)</th>
                <th className="text-right font-medium px-4 py-3">Silver (1kg)</th>
                <th className="text-right font-medium px-4 py-3">Daily Diff</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono tabular-nums">
              {filteredCities.map((c) => {
                const isSelected = c.city === activeCity.city;
                const up = c.dailyDiffGold10g >= 0;
                return (
                  <tr
                    key={c.city}
                    onClick={() => setSelectedCity(c.city)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#D4AF37]/10'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="px-4 py-3 font-sans">
                      <div className="font-semibold text-slate-900 dark:text-white">{c.city}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">{c.state}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[#B48C17] dark:text-[#D4AF37]">
                      {formatINR(c.gold24kPer10g)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-800 dark:text-slate-200">
                      {formatINR(c.gold22kPer10g)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-300">
                      {formatINR(c.gold18kPer10g)}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-300">
                      {formatINR(c.silverPer1g, 2)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900 dark:text-white">
                      {formatINR(c.silverPer1kg)}
                    </td>
                    <td
                      className={`px-4 py-3 text-right font-medium ${
                        up
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {up ? '+' : ''}
                      {formatINR(metalFocus === 'SILVER' ? c.dailyDiffSilver1kg : c.dailyDiffGold10g)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Historical INR Chart */}
      <TradingViewChart
        defaultMetal={metalFocus}
        defaultCurrency="INR"
        defaultTimeframe="3M"
        height={380}
        title={`India ${metalFocus === 'GOLD' ? 'Gold (24K / 10g)' : 'Silver (999 / 1kg)'} Historical Parity`}
      />
    </div>
  );
};
