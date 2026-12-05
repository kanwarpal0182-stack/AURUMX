import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Star, Trash2 } from 'lucide-react';
import { useAurum } from '../context/AurumContext.tsx';
import { formatINR, formatUSD } from '../utils/formatters.ts';

const AVAILABLE_MARKETS = [
  { id: 'XAU/USD', label: 'Gold Spot (XAU/USD)' },
  { id: 'XAG/USD', label: 'Silver Spot (XAG/USD)' },
  { id: 'IN-24K', label: 'India 24K Gold (10g)' },
  { id: 'IN-22K', label: 'India 22K Gold (10g)' },
  { id: 'SILVER-1KG', label: 'India Silver (1kg)' },
  { id: 'COMEX-GC', label: 'COMEX Gold Futures' },
];

export const DashboardPage: React.FC = () => {
  const {
    user,
    setAuthModalOpen,
    logout,
    updateProfile,
    market,
    alerts,
    removeAlert,
    calculations,
    deleteUserCalculation,
    theme,
    toggleTheme,
  } = useAurum();

  const [nameInput, setNameInput] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  if (!user) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-10 text-center space-y-4 max-w-lg mx-auto my-8">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">
          Sign In to Access Your AURUMX Dashboard
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Manage your favourite bullion markets, personal watchlist, saved tax calculations, price alerts, and notification settings.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="px-5 py-2.5 rounded-lg bg-[#D4AF37] text-[#080B12] text-xs font-semibold"
        >
          Sign In or Create Account
        </button>
      </div>
    );
  }

  const toggleFavorite = async (marketId: string) => {
    const exists = user.favoriteMarkets.includes(marketId);
    const next = exists
      ? user.favoriteMarkets.filter((m) => m !== marketId)
      : [...user.favoriteMarkets, marketId];
    await updateProfile({ favoriteMarkets: next });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ name: nameInput || user.name });
      setStatusMsg('Profile updated.');
      setTimeout(() => setStatusMsg(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  const resolveWatchPrice = (id: string) => {
    if (!market) return '—';
    switch (id) {
      case 'XAU/USD':
        return formatUSD(market.spot.xauUsd);
      case 'XAG/USD':
        return formatUSD(market.spot.xagUsd);
      case 'IN-24K':
        return formatINR(market.india.gold24k.g10);
      case 'IN-22K':
        return formatINR(market.india.gold22k.g10);
      case 'SILVER-1KG':
        return formatINR(market.india.silver.kg1);
      case 'COMEX-GC':
        return formatUSD(market.futures.comexGoldUsd);
      default:
        return '—';
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Welcome, {user.name}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {user.email} · Role: {user.role.toUpperCase()} · Member since{' '}
            {new Date(user.createdAt).toLocaleDateString('en-IN')}
          </p>
        </div>

        <div className="flex items-center gap-3">
          {user.role === 'admin' && (
            <Link
              to="/admin"
              className="h-9 px-4 rounded-lg border border-[#D4AF37] text-[#B48C17] dark:text-[#D4AF37] text-xs font-semibold flex items-center"
            >
              Admin Console
            </Link>
          )}
          <button
            type="button"
            onClick={logout}
            className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Watchlist & Favourite Markets */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Personal Bullion Watchlist &amp; Favourite Markets
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Click to pin or unpin benchmarks
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {AVAILABLE_MARKETS.map((m) => {
            const pinned = user.favoriteMarkets.includes(m.id);
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => toggleFavorite(m.id)}
                className={`p-4 rounded-lg border text-left flex items-center justify-between transition-colors ${
                  pinned
                    ? 'border-[#D4AF37] bg-[#D4AF37]/10'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'
                }`}
              >
                <div>
                  <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {m.label}
                  </div>
                  <div className="text-lg font-mono tabular-nums font-bold text-slate-900 dark:text-white mt-0.5">
                    {resolveWatchPrice(m.id)}
                  </div>
                </div>
                <Star
                  className={`w-4 h-4 ${
                    pinned ? 'fill-[#D4AF37] text-[#D4AF37]' : 'text-slate-400'
                  }`}
                />
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Saved Calculations */}
        <section className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Saved Calculations ({calculations.length})
            </h2>
            <Link to="/gold-calculator" className="text-xs text-[#D4AF37] hover:underline">
              New Calculation
            </Link>
          </div>
          {calculations.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              No saved calculations yet. Save an estimate from the Gold or Silver calculator.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {calculations.map((calc) => (
                <div key={calc.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                      {calc.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{calc.summary}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteUserCalculation(calc.id)}
                    aria-label="Delete saved calculation"
                    className="p-1.5 text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Active Price Alerts */}
        <section className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Price Alerts ({alerts.length})
            </h2>
            <Link to="/alerts" className="text-xs text-[#D4AF37] hover:underline">
              Manage Alerts
            </Link>
          </div>
          {alerts.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              No price alerts active. Set target buying or selling levels in the Alerts panel.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {alerts.map((a) => (
                <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="text-xs">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {a.metal} ({a.intent})
                    </span>{' '}
                    · {a.direction.toLowerCase()}{' '}
                    <span className="font-mono text-[#D4AF37]">
                      {a.currency === 'INR' ? formatINR(a.targetPrice) : formatUSD(a.targetPrice)}
                    </span>{' '}
                    / {a.unit}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeAlert(a.id)}
                    aria-label="Remove alert"
                    className="p-1.5 text-slate-400 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Profile & Notification Preferences */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          Profile &amp; Preferences
        </h2>

        {statusMsg && (
          <div className="text-xs text-emerald-600 dark:text-emerald-400">{statusMsg}</div>
        )}

        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Display Name
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="mt-1.5 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm text-slate-900 dark:text-white"
            />
          </label>

          <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={user.emailNotifications}
                onChange={(e) => updateProfile({ emailNotifications: e.target.checked })}
                className="w-4 h-4 accent-[#D4AF37]"
              />
              Email Alert Digests
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={user.browserNotifications}
                onChange={(e) => updateProfile({ browserNotifications: e.target.checked })}
                className="w-4 h-4 accent-[#D4AF37]"
              />
              Browser Push Notifications
            </label>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              Theme: {theme === 'dark' ? 'Dark' : 'Light'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 px-5 rounded-lg bg-[#D4AF37] text-[#080B12] text-xs font-semibold"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
