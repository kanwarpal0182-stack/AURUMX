import React, { useMemo, useState } from 'react';
import { Check, Save } from 'lucide-react';
import { useAurum } from '../context/AurumContext.tsx';
import { formatINR, formatUSD } from '../utils/formatters.ts';

interface CalculatorsPageProps {
  defaultTab?: 'GOLD' | 'SILVER' | 'INVESTMENT' | 'COMPARISON' | 'HISTORICAL';
}

export const CalculatorsPage: React.FC<CalculatorsPageProps> = ({ defaultTab = 'GOLD' }) => {
  const { market, selectedCity, saveUserCalculation } = useAurum();
  const [tab, setTab] = useState<'GOLD' | 'SILVER' | 'INVESTMENT' | 'COMPARISON' | 'HISTORICAL'>(defaultTab);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Gold Calculator State
  const [goldWeight, setGoldWeight] = useState(10);
  const [goldPurity, setGoldPurity] = useState<'24K' | '22K' | '18K' | '14K'>('22K');
  const [makingPct, setMakingPct] = useState(10);
  const [includeGst, setIncludeGst] = useState(true);
  const [calcCity, setCalcCity] = useState(selectedCity);

  // Silver Calculator State
  const [silverWeight, setSilverWeight] = useState(1);
  const [silverUnit, setSilverUnit] = useState<'g' | 'kg'>('kg');
  const [silverPurity, setSilverPurity] = useState<'999' | '925'>('999');
  const [silverMakingPct, setSilverMakingPct] = useState(5);
  const [silverIncludeGst, setSilverIncludeGst] = useState(true);

  // Investment / SIP Simulator State
  const [invMetal, setInvMetal] = useState<'GOLD' | 'SILVER'>('GOLD');
  const [monthlyInr, setMonthlyInr] = useState(15000);
  const [years, setYears] = useState(5);
  const [assumedCagr, setAssumedCagr] = useState(10.5);

  // Gold vs Silver Allocation State
  const [capitalInr, setCapitalInr] = useState(500000);
  const [goldSplitPct, setGoldSplitPct] = useState(70);

  // Historical Return Calculator State
  const [histCapitalInr, setHistCapitalInr] = useState(100000);
  const [histYears, setHistYears] = useState<1 | 3 | 5 | 10>(5);

  const cityObj = useMemo(() => {
    if (!market) return null;
    return market.india.cities.find((c) => c.city === calcCity) || market.india.cities[0];
  }, [market, calcCity]);

  const goldBreakdown = useMemo(() => {
    if (!market || !cityObj) return null;
    const per1g24 = cityObj.gold24kPer10g / 10;
    const factor =
      goldPurity === '24K' ? 1 : goldPurity === '22K' ? 22 / 24 : goldPurity === '18K' ? 18 / 24 : 14 / 24;
    const ratePerGram = per1g24 * factor;
    const metalValue = ratePerGram * goldWeight;
    const makingCharge = metalValue * (makingPct / 100);
    const subTotal = metalValue + makingCharge;
    const gst = includeGst ? subTotal * 0.03 : 0;
    const finalTotal = subTotal + gst;
    return { ratePerGram, metalValue, makingCharge, gst, finalTotal };
  }, [market, cityObj, goldPurity, goldWeight, makingPct, includeGst]);

  const silverBreakdown = useMemo(() => {
    if (!market || !cityObj) return null;
    const grams = silverUnit === 'kg' ? silverWeight * 1000 : silverWeight;
    const purityFactor = silverPurity === '999' ? 1 : 0.925;
    const ratePerGram = cityObj.silverPer1g * purityFactor;
    const metalValue = ratePerGram * grams;
    const makingCharge = metalValue * (silverMakingPct / 100);
    const subTotal = metalValue + makingCharge;
    const gst = silverIncludeGst ? subTotal * 0.03 : 0;
    const finalTotal = subTotal + gst;
    return { grams, ratePerGram, metalValue, makingCharge, gst, finalTotal };
  }, [market, cityObj, silverWeight, silverUnit, silverPurity, silverMakingPct, silverIncludeGst]);

  const sipProjection = useMemo(() => {
    const months = years * 12;
    const r = assumedCagr / 100 / 12;
    const totalInvested = monthlyInr * months;
    const futureValue =
      r === 0 ? totalInvested : monthlyInr * (((1 + r) ** months - 1) / r) * (1 + r);
    const estUnitsGrams =
      market && invMetal === 'GOLD'
        ? futureValue / (market.india.gold24k.g10 / 10)
        : market
        ? futureValue / market.india.silver.g1
        : 0;
    return { totalInvested, futureValue, gain: futureValue - totalInvested, estUnitsGrams };
  }, [monthlyInr, years, assumedCagr, market, invMetal]);

  const handleSave = async (
    type: 'GOLD' | 'SILVER' | 'INVESTMENT' | 'COMPARISON' | 'JEWELLERY',
    title: string,
    summary: string,
    inputs: Record<string, string | number>,
    result: Record<string, string | number>
  ) => {
    try {
      await saveUserCalculation({ type, title, summary, inputs, result });
      setSavedNotice('Calculation saved to your dashboard.');
      setTimeout(() => setSavedNotice(null), 3500);
    } catch {
      // AuthModal opens automatically if signed out
    }
  };

  if (!market || !goldBreakdown || !silverBreakdown) {
    return <div className="h-64 rounded-xl bg-slate-200/70 dark:bg-[#111827] animate-pulse" />;
  }

  // Historical benchmark CAGRs for transparent retrospective illustration
  const histCagrMap: Record<1 | 3 | 5 | 10, { gold: number; silver: number }> = {
    1: { gold: 18.4, silver: 22.1 },
    3: { gold: 15.2, silver: 14.8 },
    5: { gold: 13.6, silver: 12.9 },
    10: { gold: 11.4, silver: 8.7 },
  };
  const goldHistFinal = Math.round(histCapitalInr * (1 + histCagrMap[histYears].gold / 100) ** histYears);
  const silverHistFinal = Math.round(histCapitalInr * (1 + histCagrMap[histYears].silver / 100) ** histYears);

  const goldAllocInr = (capitalInr * goldSplitPct) / 100;
  const silverAllocInr = capitalInr - goldAllocInr;
  const goldGramsPurchased = goldAllocInr / (market.india.gold24k.g10 / 10);
  const silverGramsPurchased = silverAllocInr / market.india.silver.g1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Bullion &amp; Jewellery Calculators
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Transparent rate breakdown with purity adjustment, making charges, 3% GST, and portfolio modeling.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#111827] border border-slate-200 dark:border-slate-800">
          {[
            { id: 'GOLD' as const, label: 'Gold & Jewellery' },
            { id: 'SILVER' as const, label: 'Silver' },
            { id: 'INVESTMENT' as const, label: 'SIP Investment' },
            { id: 'COMPARISON' as const, label: 'Gold vs Silver' },
            { id: 'HISTORICAL' as const, label: 'Historical Return' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === item.id
                  ? 'bg-[#D4AF37] text-[#080B12]'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {savedNotice && (
        <div className="px-4 py-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{savedNotice}</span>
        </div>
      )}

      {tab === 'GOLD' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Gold &amp; Jewellery Valuation Inputs
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                City Benchmark
                <select
                  value={calcCity}
                  onChange={(e) => setCalcCity(e.target.value)}
                  className="mt-1.5 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm text-slate-900 dark:text-white"
                >
                  {market.india.cities.map((c) => (
                    <option key={c.city} value={c.city}>
                      {c.city}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Weight (Grams)
                <input
                  type="number"
                  min={0.1}
                  step={0.1}
                  value={goldWeight}
                  onChange={(e) => setGoldWeight(Math.max(0, Number(e.target.value)))}
                  className="mt-1.5 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm font-mono text-slate-900 dark:text-white"
                />
              </label>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                Gold Purity
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(['24K', '22K', '18K', '14K'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setGoldPurity(p)}
                    className={`py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      goldPurity === p
                        ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#B48C17] dark:text-[#D4AF37]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Making Charges ({makingPct}%)
                <input
                  type="range"
                  min={0}
                  max={25}
                  step={0.5}
                  value={makingPct}
                  onChange={(e) => setMakingPct(Number(e.target.value))}
                  className="mt-2 w-full accent-[#D4AF37]"
                />
              </label>

              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer pt-3">
                <input
                  type="checkbox"
                  checked={includeGst}
                  onChange={(e) => setIncludeGst(e.target.checked)}
                  className="w-4 h-4 accent-[#D4AF37]"
                />
                Include 3% India GST (Metal + Making)
              </label>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 flex flex-col justify-between gap-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Transparent Invoice Breakdown
              </h2>
              <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/70 text-xs font-mono tabular-nums">
                <div className="py-2.5 flex justify-between">
                  <span className="font-sans text-slate-500 dark:text-slate-400">Rate per Gram ({goldPurity})</span>
                  <span className="text-slate-900 dark:text-white">{formatINR(goldBreakdown.ratePerGram, 2)}</span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="font-sans text-slate-500 dark:text-slate-400">Base Metal Value ({goldWeight}g)</span>
                  <span className="text-slate-900 dark:text-white">{formatINR(goldBreakdown.metalValue)}</span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="font-sans text-slate-500 dark:text-slate-400">Making Charges ({makingPct}%)</span>
                  <span className="text-slate-900 dark:text-white">{formatINR(goldBreakdown.makingCharge)}</span>
                </div>
                <div className="py-2.5 flex justify-between">
                  <span className="font-sans text-slate-500 dark:text-slate-400">GST (3%)</span>
                  <span className="text-slate-900 dark:text-white">{formatINR(goldBreakdown.gst)}</span>
                </div>
                <div className="pt-4 flex justify-between items-baseline">
                  <span className="font-sans text-sm font-semibold text-slate-900 dark:text-white">
                    Final Estimated Amount
                  </span>
                  <span className="text-2xl font-bold text-[#B48C17] dark:text-[#D4AF37]">
                    {formatINR(goldBreakdown.finalTotal)}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                handleSave(
                  'GOLD',
                  `${goldWeight}g ${goldPurity} Gold (${calcCity})`,
                  `Total ${formatINR(goldBreakdown.finalTotal)} incl. ${makingPct}% making`,
                  { weightG: goldWeight, purity: goldPurity, makingPct, city: calcCity },
                  { finalTotal: Math.round(goldBreakdown.finalTotal) }
                )
              }
              className="w-full h-10 rounded-lg bg-[#D4AF37] hover:bg-[#c39e2c] text-[#080B12] font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              Save Calculation
            </button>
          </div>
        </div>
      )}

      {tab === 'SILVER' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-5">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Silver Price &amp; Tax Calculator
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Weight
                <input
                  type="number"
                  min={0.1}
                  step={0.1}
                  value={silverWeight}
                  onChange={(e) => setSilverWeight(Math.max(0, Number(e.target.value)))}
                  className="mt-1.5 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm font-mono text-slate-900 dark:text-white"
                />
              </label>

              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Unit
                <select
                  value={silverUnit}
                  onChange={(e) => setSilverUnit(e.target.value as 'g' | 'kg')}
                  className="mt-1.5 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm text-slate-900 dark:text-white"
                >
                  <option value="g">Grams (g)</option>
                  <option value="kg">Kilograms (kg)</option>
                </select>
              </label>

              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Purity
                <select
                  value={silverPurity}
                  onChange={(e) => setSilverPurity(e.target.value as '999' | '925')}
                  className="mt-1.5 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm text-slate-900 dark:text-white"
                >
                  <option value="999">999 Fine Silver</option>
                  <option value="925">925 Sterling Silver</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Making / Fabrication ({silverMakingPct}%)
                <input
                  type="range"
                  min={0}
                  max={20}
                  step={0.5}
                  value={silverMakingPct}
                  onChange={(e) => setSilverMakingPct(Number(e.target.value))}
                  className="mt-2 w-full accent-[#C0C7D1]"
                />
              </label>
              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer pt-3">
                <input
                  type="checkbox"
                  checked={silverIncludeGst}
                  onChange={(e) => setSilverIncludeGst(e.target.checked)}
                  className="w-4 h-4 accent-[#D4AF37]"
                />
                Include 3% India GST
              </label>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 flex flex-col justify-between gap-5">
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs font-mono tabular-nums">
              <div className="pb-3 font-sans text-base font-semibold text-slate-900 dark:text-white">
                Silver Cost Breakdown
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="font-sans text-slate-500 dark:text-slate-400">Net Weight</span>
                <span className="text-slate-900 dark:text-white">{silverBreakdown.grams.toLocaleString()} g</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="font-sans text-slate-500 dark:text-slate-400">Metal Value</span>
                <span className="text-slate-900 dark:text-white">{formatINR(silverBreakdown.metalValue)}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="font-sans text-slate-500 dark:text-slate-400">Making ({silverMakingPct}%)</span>
                <span className="text-slate-900 dark:text-white">{formatINR(silverBreakdown.makingCharge)}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="font-sans text-slate-500 dark:text-slate-400">GST (3%)</span>
                <span className="text-slate-900 dark:text-white">{formatINR(silverBreakdown.gst)}</span>
              </div>
              <div className="pt-4 flex justify-between items-baseline">
                <span className="font-sans text-sm font-semibold text-slate-900 dark:text-white">Estimated Total</span>
                <span className="text-2xl font-bold text-slate-900 dark:text-[#C0C7D1]">
                  {formatINR(silverBreakdown.finalTotal)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                handleSave(
                  'SILVER',
                  `${silverWeight}${silverUnit} ${silverPurity} Silver`,
                  `Total ${formatINR(silverBreakdown.finalTotal)}`,
                  { weight: silverWeight, unit: silverUnit, purity: silverPurity },
                  { finalTotal: Math.round(silverBreakdown.finalTotal) }
                )
              }
              className="w-full h-10 rounded-lg bg-[#D4AF37] hover:bg-[#c39e2c] text-[#080B12] font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              Save Silver Calculation
            </button>
          </div>
        </div>
      )}

      {tab === 'INVESTMENT' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Monthly Bullion Accumulation Simulator
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Target Metal
                <select
                  value={invMetal}
                  onChange={(e) => setInvMetal(e.target.value as 'GOLD' | 'SILVER')}
                  className="mt-1.5 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm text-slate-900 dark:text-white"
                >
                  <option value="GOLD">24K Gold Bullion / ETF</option>
                  <option value="SILVER">999 Silver Bullion / ETF</option>
                </select>
              </label>

              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Monthly Contribution (INR)
                <input
                  type="number"
                  min={500}
                  step={500}
                  value={monthlyInr}
                  onChange={(e) => setMonthlyInr(Math.max(500, Number(e.target.value)))}
                  className="mt-1.5 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm font-mono text-slate-900 dark:text-white"
                />
              </label>

              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Horizon ({years} Years)
                <input
                  type="range"
                  min={1}
                  max={25}
                  value={years}
                  onChange={(e) => setYears(Number(e.target.value))}
                  className="mt-2 w-full accent-[#D4AF37]"
                />
              </label>

              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
                Hypothetical Annual Return ({assumedCagr}%)
                <input
                  type="range"
                  min={2}
                  max={18}
                  step={0.5}
                  value={assumedCagr}
                  onChange={(e) => setAssumedCagr(Number(e.target.value))}
                  className="mt-2 w-full accent-[#D4AF37]"
                />
              </label>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Scenario model only: hypothetical annual return is user-defined and never guarantees future bullion performance.
            </p>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-3 font-mono tabular-nums text-xs">
            <h2 className="font-sans text-base font-semibold text-slate-900 dark:text-white">
              Projected Scenario Output
            </h2>
            <div className="py-2 flex justify-between border-b border-slate-100 dark:border-slate-800">
              <span className="font-sans text-slate-500 dark:text-slate-400">Total Capital Invested</span>
              <span className="text-slate-900 dark:text-white">{formatINR(sipProjection.totalInvested)}</span>
            </div>
            <div className="py-2 flex justify-between border-b border-slate-100 dark:border-slate-800">
              <span className="font-sans text-slate-500 dark:text-slate-400">Modeled Appreciation</span>
              <span className="text-emerald-600 dark:text-emerald-400">+{formatINR(sipProjection.gain)}</span>
            </div>
            <div className="py-2 flex justify-between border-b border-slate-100 dark:border-slate-800">
              <span className="font-sans text-slate-500 dark:text-slate-400">Equivalent Metal at Today's Spot</span>
              <span className="text-slate-900 dark:text-white">{sipProjection.estUnitsGrams.toFixed(1)} g</span>
            </div>
            <div className="pt-3 flex justify-between items-baseline">
              <span className="font-sans text-sm font-semibold text-slate-900 dark:text-white">Modeled Value</span>
              <span className="text-2xl font-bold text-[#B48C17] dark:text-[#D4AF37]">
                {formatINR(sipProjection.futureValue)}
              </span>
            </div>
          </div>
        </div>
      )}

      {tab === 'COMPARISON' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Gold vs Silver Portfolio Allocation Calculator
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Total Bullion Budget (INR)
              <input
                type="number"
                min={5000}
                step={5000}
                value={capitalInr}
                onChange={(e) => setCapitalInr(Math.max(5000, Number(e.target.value)))}
                className="mt-1.5 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm font-mono text-slate-900 dark:text-white"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Gold / Silver Weighting ({goldSplitPct}% Gold · {100 - goldSplitPct}% Silver)
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={goldSplitPct}
                onChange={(e) => setGoldSplitPct(Number(e.target.value))}
                className="mt-3 w-full accent-[#D4AF37]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800 font-mono tabular-nums">
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0D1320]">
              <div className="font-sans text-xs text-slate-500 dark:text-slate-400">Gold Allocation ({goldSplitPct}%)</div>
              <div className="text-lg font-bold text-[#B48C17] dark:text-[#D4AF37] mt-1">{formatINR(goldAllocInr)}</div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">≈ {goldGramsPurchased.toFixed(2)} g of 24K Gold</div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0D1320]">
              <div className="font-sans text-xs text-slate-500 dark:text-slate-400">Silver Allocation ({100 - goldSplitPct}%)</div>
              <div className="text-lg font-bold text-slate-900 dark:text-white mt-1">{formatINR(silverAllocInr)}</div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">≈ {(silverGramsPurchased / 1000).toFixed(3)} kg of 999 Silver</div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0D1320]">
              <div className="font-sans text-xs text-slate-500 dark:text-slate-400">Live Gold / Silver Ratio</div>
              <div className="text-lg font-bold text-slate-900 dark:text-white mt-1">{market.spot.goldSilverRatio}x</div>
              <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">XAU {formatUSD(market.spot.xauUsd)} / XAG {formatUSD(market.spot.xagUsd)}</div>
            </div>
          </div>
        </div>
      )}

      {tab === 'HISTORICAL' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Historical Bullion Return Benchmark Calculator
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              Historical Investment Amount (INR)
              <input
                type="number"
                min={1000}
                step={5000}
                value={histCapitalInr}
                onChange={(e) => setHistCapitalInr(Math.max(1000, Number(e.target.value)))}
                className="mt-1.5 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm font-mono text-slate-900 dark:text-white"
              />
            </label>
            <div>
              <div className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                Lookback Period
              </div>
              <div className="grid grid-cols-4 gap-2">
                {([1, 3, 5, 10] as const).map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setHistYears(y)}
                    className={`py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      histYears === y
                        ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#B48C17] dark:text-[#D4AF37]'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {y}Y
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800 font-mono tabular-nums">
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0D1320]">
              <div className="font-sans text-xs text-slate-500 dark:text-slate-400">
                Gold ({histYears}Y Benchmark CAGR {histCagrMap[histYears].gold}%)
              </div>
              <div className="text-xl font-bold text-[#B48C17] dark:text-[#D4AF37] mt-1">
                {formatINR(goldHistFinal)}
              </div>
              <div className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                Gain: +{formatINR(goldHistFinal - histCapitalInr)}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0D1320]">
              <div className="font-sans text-xs text-slate-500 dark:text-slate-400">
                Silver ({histYears}Y Benchmark CAGR {histCagrMap[histYears].silver}%)
              </div>
              <div className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                {formatINR(silverHistFinal)}
              </div>
              <div className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                Gain: +{formatINR(silverHistFinal - histCapitalInr)}
              </div>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Past compound annual returns are historical reference benchmarks and do not predict future returns.
          </p>
        </div>
      )}
    </div>
  );
};
