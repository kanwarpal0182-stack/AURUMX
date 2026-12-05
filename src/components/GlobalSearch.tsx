import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight } from 'lucide-react';
import { useAurum } from '../context/AurumContext.tsx';

interface SearchEntry {
  label: string;
  category: string;
  route: string;
  citySelect?: string;
}

const STATIC_SEARCH_INDEX: SearchEntry[] = [
  { label: 'Live Gold Rate (XAU/USD & India)', category: 'Live Rates', route: '/live-gold-rate' },
  { label: 'Live Silver Rate (XAG/USD & India)', category: 'Live Rates', route: '/live-silver-rate' },
  { label: 'Gold Price Today', category: 'Daily Benchmark', route: '/gold-price-today' },
  { label: 'Silver Price Today', category: 'Daily Benchmark', route: '/silver-price-today' },
  { label: 'Gold Rate in India (24K / 22K / 18K)', category: 'India Bullion', route: '/gold-rate-india' },
  { label: 'Silver Rate in India (1g / 100g / 1kg)', category: 'India Bullion', route: '/silver-rate-india' },
  { label: 'Gold Rate by City (15 Cities)', category: 'City Rates', route: '/gold-rate-by-city' },
  { label: 'Silver Rate by City (15 Cities)', category: 'City Rates', route: '/silver-rate-by-city' },
  { label: 'International Gold Price (USD / EUR / GBP)', category: 'Global Spot', route: '/international-gold-price' },
  { label: 'International Silver Price & COMEX', category: 'Global Spot', route: '/international-silver-price' },
  { label: 'Gold Calculator (Weight, Purity, GST, Making)', category: 'Calculators', route: '/gold-calculator' },
  { label: 'Silver Calculator (Gram / Kilogram + GST)', category: 'Calculators', route: '/silver-calculator' },
  { label: 'Gold vs Silver Comparison & Inflation', category: 'Comparison', route: '/gold-vs-silver' },
  { label: 'Historical Gold Rates & Performance', category: 'Historical Data', route: '/historical-gold-rates' },
  { label: 'Historical Silver Rates & Performance', category: 'Historical Data', route: '/historical-silver-rates' },
  { label: 'AI Market Analysis (Gemini Intelligence)', category: 'AI Intelligence', route: '/ai-market-analysis' },
  { label: 'Market News & RBI / Macro Updates', category: 'News', route: '/market-news' },
  { label: 'Price Alerts & Target Notifications', category: 'Alerts', route: '/alerts' },
  { label: 'User Dashboard & Watchlist', category: 'Account', route: '/dashboard' },
  { label: 'Admin Operations Panel', category: 'Administration', route: '/admin' },
];

export const GlobalSearch: React.FC = () => {
  const { market, news, setSelectedCity } = useAurum();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const navigate = useNavigate();

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const entries: SearchEntry[] = [...STATIC_SEARCH_INDEX];
    if (market?.india.cities) {
      for (const c of market.india.cities) {
        entries.push({
          label: `${c.city} Gold & Silver Rate (${c.state})`,
          category: 'City Benchmark',
          route: '/gold-rate-by-city',
          citySelect: c.city,
        });
      }
    }
    for (const art of news) {
      entries.push({
        label: art.title,
        category: art.category,
        route: '/market-news',
      });
    }

    return entries.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
    ).slice(0, 8);
  }, [query, market, news]);

  const handleSelect = (entry: SearchEntry) => {
    if (entry.citySelect) {
      setSelectedCity(entry.citySelect);
    }
    setQuery('');
    setFocused(false);
    navigate(entry.route);
  };

  return (
    <div className="relative w-full max-w-md">
      <div className="relative flex items-center">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 180)}
          placeholder="Search gold, silver, cities (e.g. Delhi, Hathras), calculators, news..."
          aria-label="Search AURUMX markets, cities, calculators, and news"
          className="w-full h-9 pl-9 pr-3 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/50"
        />
      </div>

      {focused && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 mt-1.5 z-50 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] shadow-xl overflow-hidden">
          <ul role="listbox" className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {suggestions.map((item, idx) => (
              <li key={`${item.route}-${idx}`}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(item);
                  }}
                  className="w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {item.label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.category}
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
