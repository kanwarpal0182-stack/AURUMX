import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDownRight, ArrowRight, ArrowUpRight, LineChart } from 'lucide-react';
import { Sparkline } from '../components/Sparkline.tsx';
import { TradingViewChart } from '../components/TradingViewChart.tsx';
import { useAurum } from '../context/AurumContext.tsx';
import { formatINR, formatSignedPct, formatTimestampIST, formatUSD } from '../utils/formatters.ts';

export const HomePage: React.FC = () => {
  const { market, marketLoading, marketError, selectedCity, setSelectedCity, news } = useAurum();
  const navigate = useNavigate();

  if (marketLoading && !market) {
    return (
      <div className="space-y-6">
        <div className="h-36 rounded-xl bg-slate-200/70 dark:bg-[#111827] animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-44 rounded-xl bg-slate-200/70 dark:bg-[#111827] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (marketError && !market) {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-sm text-red-600 dark:text-red-400">
        {marketError}
      </div>
    );
  }

  if (!market) return null;

  const cityData =
    market.india.cities.find((c) => c.city === selectedCity) || market.india.cities[0];

  const priceCards = [
    {
      title: 'Live Gold Spot (XAU/USD)',
      subtitle: 'International Troy Ounce',
      price: formatUSD(market.spot.xauUsd),
      pct: market.spot.xauChangePct24h,
      delta: `${market.spot.xauChange24h >= 0 ? '+' : ''}${formatUSD(market.spot.xauChange24h)}`,
      spark: market.sparklines.gold,
      tone: 'gold' as const,
      route: '/live-gold-rate',
    },
    {
      title: 'Live Silver Spot (XAG/USD)',
      subtitle: 'International Troy Ounce',
      price: formatUSD(market.spot.xagUsd),
      pct: market.spot.xagChangePct24h,
      delta: `${market.spot.xagChange24h >= 0 ? '+' : ''}${formatUSD(market.spot.xagChange24h)}`,
      spark: market.sparklines.silver,
      tone: 'silver' as const,
      route: '/live-silver-rate',
    },
    {
      title: '24K Gold (999 Fine)',
      subtitle: `India Benchmark · 10 Grams`,
      price: formatINR(market.india.gold24k.g10),
      pct: market.india.goldChangePct,
      delta: `${cityData.dailyDiffGold10g >= 0 ? '+' : ''}${formatINR(cityData.dailyDiffGold10g)}`,
      spark: market.sparklines.gold,
      tone: 'gold' as const,
      route: '/gold-rate-india',
    },
    {
      title: '22K Gold (916 Standard)',
      subtitle: 'India Jewellery · 10 Grams',
      price: formatINR(market.india.gold22k.g10),
      pct: market.india.goldChangePct,
      delta: '91.67% Purity',
      spark: market.sparklines.gold,
      tone: 'gold' as const,
      route: '/gold-rate-india',
    },
    {
      title: '18K Gold (750 Fine)',
      subtitle: 'India Studded · 10 Grams',
      price: formatINR(market.india.gold18k.g10),
      pct: market.india.goldChangePct,
      delta: '75.00% Purity',
      spark: market.sparklines.gold,
      tone: 'gold' as const,
      route: '/gold-rate-india',
    },
    {
      title: '14K Gold (585 Fine)',
      subtitle: 'India Everyday · 10 Grams',
      price: formatINR(market.india.gold14k.g10),
      pct: market.india.goldChangePct,
      delta: '58.33% Purity',
      spark: market.sparklines.gold,
      tone: 'gold' as const,
      route: '/gold-rate-india',
    },
    {
      title: 'Silver Price per Gram',
      subtitle: 'India 999 Fine · 1 Gram',
      price: formatINR(market.india.silver.g1, 2),
      pct: market.india.silverChangePct,
      delta: 'Excl. 3% GST',
      spark: market.sparklines.silver,
      tone: 'silver' as const,
      route: '/silver-rate-india',
    },
    {
      title: 'Silver Price per Kilogram',
      subtitle: 'India Bullion · 1 Kilogram',
      price: formatINR(market.india.silver.kg1),
      pct: market.india.silverChangePct,
      delta: `${cityData.dailyDiffSilver1kg >= 0 ? '+' : ''}${formatINR(cityData.dailyDiffSilver1kg)}`,
      spark: market.sparklines.silver,
      tone: 'silver' as const,
      route: '/live-silver-rate',
    },
  ];

  return (
    <div className="space-y-10">
      {/* Focal Hero Market Terminal */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  Global Spot: <strong className="text-slate-900 dark:text-slate-200">{market.marketStatus.globalSpot.replace('_', ' ')}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  India MCX: <strong className="text-slate-900 dark:text-slate-200">{market.marketStatus.indiaMcx}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">Updated {formatTimestampIST(market.timestamp)}</span>
              </div>

              <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white max-w-2xl">
                Your World of Gold &amp; Silver Intelligence
              </h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
                Real-time international bullion feeds, Indian city parity benchmarks, institutional candlestick analytics, transparent tax calculators, and Gemini-powered market summaries.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800/80">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">XAU / USD Spot</div>
                <div className="text-lg font-mono tabular-nums font-bold text-[#B48C17] dark:text-[#D4AF37]">
                  {formatUSD(market.spot.xauUsd)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">XAG / USD Spot</div>
                <div className="text-lg font-mono tabular-nums font-bold text-slate-800 dark:text-[#C0C7D1]">
                  {formatUSD(market.spot.xagUsd)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{selectedCity} 24K / 10g</div>
                <div className="text-lg font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                  {formatINR(cityData.gold24kPer10g)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">USD / INR Rate</div>
                <div className="text-lg font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                  ₹{market.fx.usdInr.toFixed(2)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/live-gold-rate"
                className="px-4 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#c39e2c] text-[#080B12] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                Open Live Terminal
              </Link>
              <Link
                to="/gold-calculator"
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-[#D4AF37] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                Gold &amp; GST Calculator
              </Link>
              <Link
                to="/ai-market-analysis"
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-[#D4AF37] text-xs font-semibold transition-colors whitespace-nowrap"
              >
                AI Market Intelligence
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4 relative min-h-[220px] bg-[#080B12]">
            <img
              src="/src/assets/images/aurumx_bullion_hero_1796451748812.jpg"
              alt="AURUMX 24K fine gold and 999 fine silver bullion bars"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080B12] via-[#080B12]/35 to-transparent flex flex-col justify-end p-5">
              <div className="text-xs text-slate-300">
                Data Source · {market.source}
              </div>
              <div className="text-xs font-mono text-[#E5C76B] mt-0.5">
                {market.dataDelay}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                {market.marketStatus.nextSessionNote}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 8 Live Gold & Silver Price Cards */}
      <section aria-labelledby="live-rates-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="live-rates-heading" className="text-xl font-semibold text-slate-900 dark:text-white">
              Live Gold &amp; Silver Rates
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Spot, 24K, 22K, 18K, 14K gold and fine silver benchmarks · Excludes retail making charges and 3% GST
            </p>
          </div>
          <Link
            to="/international-gold-price"
            className="inline-flex items-center gap-1 text-xs font-medium text-[#B48C17] dark:text-[#D4AF37] hover:underline whitespace-nowrap"
          >
            International Markets <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {priceCards.map((card) => {
            const up = card.pct >= 0;
            return (
              <div
                key={card.title}
                className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-4 flex flex-col justify-between gap-3 hover:border-[#D4AF37]/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {card.title}
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {card.subtitle}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-0.5 text-xs font-mono tabular-nums font-semibold shrink-0 ${
                      up
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {up ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                    {formatSignedPct(card.pct)}
                  </span>
                </div>

                <div>
                  <div className="text-2xl font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                    {card.price}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                    {card.delta}
                  </div>
                </div>

                <Sparkline values={card.spark} positive={up} tone={card.tone} height={38} />

                <button
                  type="button"
                  onClick={() => navigate(card.route)}
                  className="w-full py-2 px-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37] text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <LineChart className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>View Detailed Chart</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Gold & Silver Weight Denomination Matrix */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Gold Price by Weight &amp; Purity (India)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                1g, 8g (Sovereign), 10g, 100g, and 1kg bullion parity
              </p>
            </div>
            <Link to="/gold-calculator" className="text-xs font-medium text-[#D4AF37] hover:underline">
              Calculate Custom Weight
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 dark:bg-[#0D1320] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="text-left font-medium px-4 py-3">Weight</th>
                  <th className="text-right font-medium px-4 py-3">24K (999)</th>
                  <th className="text-right font-medium px-4 py-3">22K (916)</th>
                  <th className="text-right font-medium px-4 py-3">18K (750)</th>
                  <th className="text-right font-medium px-4 py-3">14K (585)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono tabular-nums">
                {[
                  { label: '1 Gram', key: 'g1' as const },
                  { label: '8 Grams', key: 'g8' as const },
                  { label: '10 Grams', key: 'g10' as const },
                  { label: '100 Grams', key: 'g100' as const },
                  { label: '1 Kilogram', key: 'kg1' as const },
                ].map((row) => (
                  <tr key={row.key} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-sans font-medium text-slate-900 dark:text-white">
                      {row.label}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[#B48C17] dark:text-[#D4AF37]">
                      {formatINR(market.india.gold24k[row.key])}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-800 dark:text-slate-200">
                      {formatINR(market.india.gold22k[row.key])}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-300">
                      {formatINR(market.india.gold18k[row.key])}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-400">
                      {formatINR(market.india.gold14k[row.key])}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-4 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Silver Rates (999 Fine)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  1g, 100g &amp; 1kg India parity
                </p>
              </div>
              <Link to="/silver-calculator" className="text-xs font-medium text-[#D4AF37] hover:underline">
                Calculator
              </Link>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono tabular-nums text-xs">
              <div className="px-4 py-3.5 flex items-center justify-between">
                <span className="font-sans font-medium text-slate-700 dark:text-slate-300">1 Gram Silver</span>
                <span className="font-semibold text-slate-900 dark:text-white">{formatINR(market.india.silver.g1, 2)}</span>
              </div>
              <div className="px-4 py-3.5 flex items-center justify-between">
                <span className="font-sans font-medium text-slate-700 dark:text-slate-300">100 Grams Silver</span>
                <span className="font-semibold text-slate-900 dark:text-white">{formatINR(market.india.silver.g100)}</span>
              </div>
              <div className="px-4 py-3.5 flex items-center justify-between">
                <span className="font-sans font-medium text-slate-700 dark:text-slate-300">1 Kilogram Silver</span>
                <span className="font-semibold text-slate-900 dark:text-white">{formatINR(market.india.silver.kg1)}</span>
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-slate-200 dark:border-slate-800/80 bg-slate-50/70 dark:bg-[#0D1320]">
            <div className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Quick City Selector ({selectedCity})
            </div>
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              aria-label="Choose city for quick bullion rate"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-xs font-medium text-slate-900 dark:text-white"
            >
              {market.india.cities.map((c) => (
                <option key={c.city} value={c.city}>
                  {c.city} — 24K: {formatINR(c.gold24kPer10g)} / Silver 1kg: {formatINR(c.silverPer1kg)}
                </option>
              ))}
            </select>
            <Link
              to="/gold-rate-by-city"
              className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#B48C17] dark:text-[#D4AF37] hover:underline"
            >
              Compare all 15 Indian cities <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive TradingView Chart */}
      <TradingViewChart defaultMetal="GOLD" defaultTimeframe="3M" height={420} />

      {/* Global Benchmarks & Latest News */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              International &amp; Multi-Currency Gold
            </h2>
            <Link to="/international-gold-price" className="text-xs text-[#D4AF37] hover:underline">
              Full Desk
            </Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs font-mono tabular-nums">
            <div className="py-2.5 flex justify-between">
              <span className="font-sans text-slate-600 dark:text-slate-400">Gold Spot (USD / oz)</span>
              <span className="font-semibold text-slate-900 dark:text-white">{formatUSD(market.international.goldPerOz.USD)}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="font-sans text-slate-600 dark:text-slate-400">Gold Spot (INR / oz)</span>
              <span className="font-semibold text-slate-900 dark:text-white">{formatINR(market.international.goldPerOz.INR)}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="font-sans text-slate-600 dark:text-slate-400">Gold Spot (EUR / oz)</span>
              <span className="font-semibold text-slate-900 dark:text-white">€{market.international.goldPerOz.EUR.toLocaleString()}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="font-sans text-slate-600 dark:text-slate-400">Gold Spot (GBP / oz)</span>
              <span className="font-semibold text-slate-900 dark:text-white">£{market.international.goldPerOz.GBP.toLocaleString()}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="font-sans text-slate-600 dark:text-slate-400">COMEX Gold Futures</span>
              <span className="font-semibold text-slate-900 dark:text-white">{formatUSD(market.futures.comexGoldUsd)}</span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="font-sans text-slate-600 dark:text-slate-400">COMEX Silver Futures</span>
              <span className="font-semibold text-slate-900 dark:text-white">{formatUSD(market.futures.comexSilverUsd)}</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Latest Precious Metals Intelligence &amp; News
            </h2>
            <Link to="/market-news" className="text-xs text-[#D4AF37] hover:underline">
              All Updates
            </Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {news.slice(0, 4).map((article) => (
              <Link
                key={article.id}
                to="/market-news"
                className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-4 group"
              >
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {article.category} · {article.source} · {new Date(article.publishedAt).toLocaleDateString('en-IN')}
                  </div>
                  <h3 className="text-sm font-medium text-slate-900 dark:text-white group-hover:text-[#D4AF37] transition-colors mt-0.5 line-clamp-1">
                    {article.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-1 mt-0.5">
                    {article.summary}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-[#D4AF37] shrink-0 mt-2" />
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
