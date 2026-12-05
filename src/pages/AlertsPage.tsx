import React, { useState } from 'react';
import { Bell, BellRing, Trash2 } from 'lucide-react';
import { useAurum } from '../context/AurumContext.tsx';
import { formatINR, formatUSD } from '../utils/formatters.ts';

export const AlertsPage: React.FC = () => {
  const {
    market,
    user,
    setAuthModalOpen,
    alerts,
    addAlert,
    toggleAlertActive,
    removeAlert,
  } = useAurum();

  const [metal, setMetal] = useState<'GOLD' | 'SILVER'>('GOLD');
  const [currency, setCurrency] = useState<'USD' | 'INR'>('INR');
  const [unit, setUnit] = useState<'oz' | '10g' | '1g' | '1kg'>('10g');
  const [direction, setDirection] = useState<'ABOVE' | 'BELOW'>('BELOW');
  const [intent, setIntent] = useState<'BUY' | 'SELL'>('BUY');
  const [targetPrice, setTargetPrice] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [notifPerm, setNotifPerm] = useState<string>(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  const requestBrowserNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const perm = await Notification.requestPermission();
    setNotifPerm(perm);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const num = Number(targetPrice);
    if (!Number.isFinite(num) || num <= 0) {
      setError('Enter a valid positive target price.');
      return;
    }
    setSubmitting(true);
    try {
      await addAlert({ metal, currency, unit, direction, intent, targetPrice: num });
      setTargetPrice('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create alert');
    } finally {
      setSubmitting(false);
    }
  };

  const currentReference = market
    ? metal === 'GOLD'
      ? currency === 'USD'
        ? formatUSD(market.spot.xauUsd)
        : unit === '1g'
        ? formatINR(market.india.gold24k.g1)
        : unit === '1kg'
        ? formatINR(market.india.gold24k.kg1)
        : formatINR(market.india.gold24k.g10)
      : currency === 'USD'
      ? formatUSD(market.spot.xagUsd)
      : unit === '1g'
      ? formatINR(market.india.silver.g1, 2)
      : formatINR(market.india.silver.kg1)
    : '—';

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Gold &amp; Silver Price Alert System
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Set target buying and selling price thresholds. Alerts trigger automatically as live spot feeds cross your target.
          </p>
        </div>

        {notifPerm !== 'unsupported' && (
          <button
            type="button"
            onClick={requestBrowserNotifications}
            className="h-9 px-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center gap-2 whitespace-nowrap"
          >
            <BellRing className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>
              {notifPerm === 'granted'
                ? 'Browser Alerts Enabled'
                : 'Enable Browser Notifications'}
            </span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Create Price Alert
            </h2>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Current: {currentReference}
            </span>
          </div>

          {error && (
            <div className="px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-500">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Metal
              <select
                value={metal}
                onChange={(e) => setMetal(e.target.value as 'GOLD' | 'SILVER')}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm text-slate-900 dark:text-white"
              >
                <option value="GOLD">Gold</option>
                <option value="SILVER">Silver</option>
              </select>
            </label>

            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Intent
              <select
                value={intent}
                onChange={(e) => setIntent(e.target.value as 'BUY' | 'SELL')}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm text-slate-900 dark:text-white"
              >
                <option value="BUY">Target Buy</option>
                <option value="SELL">Target Sell</option>
              </select>
            </label>

            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Currency
              <select
                value={currency}
                onChange={(e) => {
                  const cur = e.target.value as 'USD' | 'INR';
                  setCurrency(cur);
                  setUnit(cur === 'USD' ? 'oz' : metal === 'GOLD' ? '10g' : '1kg');
                }}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm text-slate-900 dark:text-white"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
              </select>
            </label>

            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Unit
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as 'oz' | '10g' | '1g' | '1kg')}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm text-slate-900 dark:text-white"
              >
                {currency === 'USD' ? (
                  <option value="oz">Troy Oz</option>
                ) : (
                  <>
                    <option value="10g">10 Grams</option>
                    <option value="1g">1 Gram</option>
                    <option value="1kg">1 Kilogram</option>
                  </>
                )}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Condition
              <select
                value={direction}
                onChange={(e) => setDirection(e.target.value as 'ABOVE' | 'BELOW')}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm text-slate-900 dark:text-white"
              >
                <option value="BELOW">Drops Below</option>
                <option value="ABOVE">Rises Above</option>
              </select>
            </label>

            <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Target Price ({currency})
              <input
                type="number"
                step="0.01"
                required
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                placeholder={currency === 'INR' ? '78500' : '2750'}
                className="mt-1 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm font-mono text-slate-900 dark:text-white"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-10 rounded-lg bg-[#D4AF37] hover:bg-[#c39e2c] text-[#080B12] font-semibold text-xs transition-colors"
          >
            {submitting ? 'Saving Alert...' : user ? 'Set Price Alert' : 'Sign In & Set Alert'}
          </button>
        </form>

        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-4">
            Active &amp; Saved Price Alerts
          </h2>

          {!user ? (
            <div className="py-10 text-center space-y-3">
              <Bell className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sign in to create, sync, and manage persistent Gold and Silver price alerts.
              </p>
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="px-4 py-2 rounded-lg bg-[#D4AF37] text-[#080B12] text-xs font-semibold"
              >
                Sign In to Continue
              </button>
            </div>
          ) : alerts.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              You have no price alerts configured yet. Use the form on the left to add your first target.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {alerts.map((a) => (
                <div key={a.id} className="py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {a.metal} · {a.intent} {a.direction.toLowerCase()}{' '}
                      <span className="font-mono tabular-nums text-[#B48C17] dark:text-[#D4AF37]">
                        {a.currency === 'INR' ? formatINR(a.targetPrice) : formatUSD(a.targetPrice)}
                      </span>{' '}
                      <span className="text-xs font-normal text-slate-500">/ {a.unit}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Created {new Date(a.createdAt).toLocaleDateString('en-IN')} ·{' '}
                      {a.active ? 'Monitoring active' : 'Paused'}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleAlertActive(a.id, !a.active)}
                      className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300"
                    >
                      {a.active ? 'Pause' : 'Resume'}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeAlert(a.id)}
                      aria-label="Delete alert"
                      className="p-1.5 rounded text-slate-400 hover:text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
