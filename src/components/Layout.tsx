import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Menu,
  Moon,
  RefreshCw,
  Sun,
  X,
} from 'lucide-react';
import { useAurum } from '../context/AurumContext.tsx';
import { formatINR, formatSignedPct, formatTimestampIST, formatUSD } from '../utils/formatters.ts';
import { AuthModal } from './AuthModal.tsx';
import { GlobalSearch } from './GlobalSearch.tsx';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    market,
    refreshMarket,
    selectedCity,
    setSelectedCity,
    theme,
    toggleTheme,
    user,
    setAuthModalOpen,
    siteConfig,
    triggeredNotices,
    dismissNotice,
  } = useAurum();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const location = useLocation();

  const handleManualRefresh = async () => {
    setRefreshing(true);
    await refreshMarket(true);
    setRefreshing(false);
  };

  const tickerItems = market
    ? [
        {
          label: 'XAU/USD Spot',
          value: formatUSD(market.spot.xauUsd),
          pct: market.spot.xauChangePct24h,
        },
        {
          label: 'XAG/USD Spot',
          value: formatUSD(market.spot.xagUsd),
          pct: market.spot.xagChangePct24h,
        },
        {
          label: 'India 24K (10g)',
          value: formatINR(market.india.gold24k.g10),
          pct: market.india.goldChangePct,
        },
        {
          label: 'India 22K (10g)',
          value: formatINR(market.india.gold22k.g10),
          pct: market.india.goldChangePct,
        },
        {
          label: 'India Silver (1kg)',
          value: formatINR(market.india.silver.kg1),
          pct: market.india.silverChangePct,
        },
        {
          label: 'COMEX Gold',
          value: formatUSD(market.futures.comexGoldUsd),
          pct: market.futures.comexGoldChangePct,
        },
        {
          label: 'USD / INR',
          value: `₹${market.fx.usdInr.toFixed(2)}`,
          pct: 0,
        },
        {
          label: 'Gold / Silver Ratio',
          value: `${market.spot.goldSilverRatio.toFixed(1)}x`,
          pct: 0,
        },
      ]
    : [];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A] dark:bg-[#080B12] dark:text-[#F1F5F9]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-14 border-b border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#080B12]/95 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark only */}
          <Link
            to="/"
            className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0 text-[#0F172A] dark:text-white"
          >
            AURUM<span className="text-[#D4AF37]">X</span>
          </Link>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            <Link
              to="/"
              className={`whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white transition-colors ${
                location.pathname === '/' ? 'text-[#D4AF37] dark:text-[#D4AF37]' : ''
              }`}
            >
              Markets
            </Link>
            <Link
              to="/gold-rate-india"
              className={`whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white transition-colors ${
                location.pathname.includes('india') || location.pathname.includes('city')
                  ? 'text-[#D4AF37] dark:text-[#D4AF37]'
                  : ''
              }`}
            >
              India Rates
            </Link>
            <Link
              to="/live-gold-rate"
              className={`whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white transition-colors ${
                location.pathname.includes('live') || location.pathname.includes('historical')
                  ? 'text-[#D4AF37] dark:text-[#D4AF37]'
                  : ''
              }`}
            >
              Live Charts
            </Link>
            <Link
              to="/gold-calculator"
              className={`whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white transition-colors ${
                location.pathname.includes('calculator') || location.pathname === '/gold-vs-silver'
                  ? 'text-[#D4AF37] dark:text-[#D4AF37]'
                  : ''
              }`}
            >
              Calculators
            </Link>
            <Link
              to="/ai-market-analysis"
              className={`whitespace-nowrap shrink-0 hover:text-slate-900 dark:hover:text-white transition-colors ${
                location.pathname === '/ai-market-analysis' || location.pathname === '/market-news'
                  ? 'text-[#D4AF37] dark:text-[#D4AF37]'
                  : ''
              }`}
            >
              Intelligence
            </Link>
          </nav>

          {/* Zone 3: 1 primary action + mobile drawer trigger */}
          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <Link
                to="/dashboard"
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#D4AF37] hover:bg-[#c39e2c] text-[#080B12] transition-colors whitespace-nowrap shrink-0"
              >
                {user.name.split(' ')[0]} Portal
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#D4AF37] hover:bg-[#c39e2c] text-[#080B12] transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle mobile navigation"
              className="md:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 py-4 space-y-3">
          <div className="grid grid-cols-2 gap-2 text-sm font-medium">
            <Link to="/" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">Markets</Link>
            <Link to="/live-gold-rate" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">Live Gold</Link>
            <Link to="/live-silver-rate" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">Live Silver</Link>
            <Link to="/gold-rate-india" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">India Gold</Link>
            <Link to="/silver-rate-india" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">India Silver</Link>
            <Link to="/gold-rate-by-city" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">City Rates</Link>
            <Link to="/gold-calculator" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">Gold Calculator</Link>
            <Link to="/silver-calculator" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">Silver Calculator</Link>
            <Link to="/gold-vs-silver" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">Gold vs Silver</Link>
            <Link to="/ai-market-analysis" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">AI Analysis</Link>
            <Link to="/market-news" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">Market News</Link>
            <Link to="/alerts" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">Price Alerts</Link>
            <Link to="/admin" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">Admin Panel</Link>
          </div>
        </div>
      )}

      {/* Workspace Search & Market Utility Bar */}
      <div className="border-b border-slate-200 dark:border-slate-800/80 bg-slate-50/80 dark:bg-[#0B101B]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <GlobalSearch />

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
            <label className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
              <span className="hidden sm:inline">City:</span>
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                aria-label="Select Indian City"
                className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/50"
              >
                {(market?.india.cities || []).map((c) => (
                  <option key={c.city} value={c.city}>
                    {c.city}
                  </option>
                ))}
                {!market && <option value="Mumbai">Mumbai</option>}
              </select>
            </label>

            <Link
              to="/alerts"
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:border-[#D4AF37]/60 flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Bell className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Alerts</span>
            </Link>

            <Link
              to="/market-news"
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:border-[#D4AF37]/60 flex items-center whitespace-nowrap transition-colors"
            >
              News
            </Link>

            <button
              type="button"
              onClick={handleManualRefresh}
              aria-label="Refresh live bullion quotes"
              className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:border-[#D4AF37]/60 flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="h-9 w-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 hover:border-[#D4AF37]/60 flex items-center justify-center transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-[#D4AF37]" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Animated Bullion Market Ticker */}
        {tickerItems.length > 0 && (
          <div className="border-t border-slate-200/80 dark:border-slate-800/60 overflow-hidden py-1.5 bg-white/70 dark:bg-[#080B12]">
            <div className="aurum-ticker-track">
              {[...tickerItems, ...tickerItems].map((item, idx) => (
                <div
                  key={`${item.label}-${idx}`}
                  className="flex items-center gap-2 px-5 text-xs border-r border-slate-200 dark:border-slate-800/70 whitespace-nowrap"
                >
                  <span className="text-slate-500 dark:text-slate-400 font-medium">{item.label}</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                    {item.value}
                  </span>
                  {item.pct !== 0 && (
                    <span
                      className={`inline-flex items-center gap-0.5 font-mono tabular-nums font-medium ${
                        item.pct >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {item.pct >= 0 ? (
                        <ArrowUpRight className="w-3 h-3" />
                      ) : (
                        <ArrowDownRight className="w-3 h-3" />
                      )}
                      {formatSignedPct(item.pct)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Site Announcement & Reference Fallback Disclosures */}
      {siteConfig?.announcement && (
        <div className="bg-[#D4AF37]/15 border-b border-[#D4AF37]/30 text-xs text-slate-900 dark:text-[#F6E39C] py-2 px-4 text-center">
          {siteConfig.announcement}
        </div>
      )}

      {market?.isDemoFallback && (
        <div className="bg-amber-500/10 border-b border-amber-500/30 py-2 px-4">
          <div className="max-w-[1440px] mx-auto flex items-center justify-center gap-2 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>
              Reference Data Notice: Live upstream bullion endpoints could not be reached from this environment. Displaying verified reference snapshot ({formatTimestampIST(market.timestamp)}).
            </span>
          </div>
        </div>
      )}

      {/* Triggered Price Alert Banners */}
      {triggeredNotices.length > 0 && (
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-3 space-y-2">
          {triggeredNotices.map((n) => (
            <div
              key={n.alertId}
              className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 text-xs text-emerald-800 dark:text-emerald-300"
            >
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 shrink-0" />
                <span className="font-medium">{n.message}</span>
              </div>
              <button
                type="button"
                onClick={() => dismissNotice(n.alertId)}
                className="text-xs underline whitespace-nowrap"
              >
                Dismiss
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {children}
      </main>

      {/* Institutional Multi-Column Footer covering all 23 AURUMX Pages */}
      <footer className="border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0B101B] mt-12">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-10">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
            <div className="lg:col-span-1 space-y-3">
              <div className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white">
                AURUM<span className="text-[#D4AF37]">X</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Your World of Gold &amp; Silver Intelligence. Real-time global spot feeds, Indian city parity benchmarks, analytical charting, and transparent calculators.
              </p>
              {market && (
                <p className="text-[11px] text-slate-500 dark:text-slate-500">
                  Source: {market.source} · {market.dataDelay}
                </p>
              )}
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-3">
                Live Markets
              </h3>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                <li><Link to="/live-gold-rate" className="hover:text-[#D4AF37]">Live Gold Rate</Link></li>
                <li><Link to="/live-silver-rate" className="hover:text-[#D4AF37]">Live Silver Rate</Link></li>
                <li><Link to="/gold-price-today" className="hover:text-[#D4AF37]">Gold Price Today</Link></li>
                <li><Link to="/silver-price-today" className="hover:text-[#D4AF37]">Silver Price Today</Link></li>
                <li><Link to="/international-gold-price" className="hover:text-[#D4AF37]">International Gold Price</Link></li>
                <li><Link to="/international-silver-price" className="hover:text-[#D4AF37]">International Silver Price</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-3">
                India Bullion &amp; History
              </h3>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                <li><Link to="/gold-rate-india" className="hover:text-[#D4AF37]">Gold Rate in India</Link></li>
                <li><Link to="/silver-rate-india" className="hover:text-[#D4AF37]">Silver Rate in India</Link></li>
                <li><Link to="/gold-rate-by-city" className="hover:text-[#D4AF37]">Gold Rate by City</Link></li>
                <li><Link to="/silver-rate-by-city" className="hover:text-[#D4AF37]">Silver Rate by City</Link></li>
                <li><Link to="/historical-gold-rates" className="hover:text-[#D4AF37]">Historical Gold Rates</Link></li>
                <li><Link to="/historical-silver-rates" className="hover:text-[#D4AF37]">Historical Silver Rates</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-3">
                Tools &amp; Intelligence
              </h3>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                <li><Link to="/gold-calculator" className="hover:text-[#D4AF37]">Gold Calculator</Link></li>
                <li><Link to="/silver-calculator" className="hover:text-[#D4AF37]">Silver Calculator</Link></li>
                <li><Link to="/gold-vs-silver" className="hover:text-[#D4AF37]">Gold vs Silver</Link></li>
                <li><Link to="/ai-market-analysis" className="hover:text-[#D4AF37]">AI Market Analysis</Link></li>
                <li><Link to="/market-news" className="hover:text-[#D4AF37]">Market News</Link></li>
                <li><Link to="/alerts" className="hover:text-[#D4AF37]">Price Alert System</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-white mb-3">
                Platform &amp; Governance
              </h3>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                <li><Link to="/dashboard" className="hover:text-[#D4AF37]">User Dashboard</Link></li>
                <li><Link to="/admin" className="hover:text-[#D4AF37]">Admin Operations</Link></li>
                <li><Link to="/about-us" className="hover:text-[#D4AF37]">About Us</Link></li>
                <li><Link to="/contact-us" className="hover:text-[#D4AF37]">Contact Us</Link></li>
                <li><Link to="/privacy-policy" className="hover:text-[#D4AF37]">Privacy Policy</Link></li>
                <li><Link to="/terms-and-conditions" className="hover:text-[#D4AF37]">Terms &amp; Conditions</Link></li>
                <li><Link to="/disclaimer" className="hover:text-[#D4AF37]">Market Disclaimer</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-400">
            <span>
              © {new Date().getFullYear()} AURUMX Bullion Intelligence. Indicative market rates exclude local jeweller making premiums &amp; 3% GST unless itemized.
            </span>
            <div className="flex items-center gap-4">
              <a href="/sitemap.xml" className="hover:text-[#D4AF37]">Sitemap</a>
              <a href="/robots.txt" className="hover:text-[#D4AF37]">Robots</a>
            </div>
          </div>
        </div>
      </footer>

      <AuthModal />
    </div>
  );
};
