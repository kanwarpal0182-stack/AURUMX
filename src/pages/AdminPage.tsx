import React, { useCallback, useEffect, useState } from 'react';
import { Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useAurum } from '../context/AurumContext.tsx';
import type { NewsArticle, PriceAlert, PublicUser, SiteConfig } from '../shared/types.ts';

interface AdminOverview {
  analytics: {
    pageViews: Record<string, number>;
    apiRequests: number;
    aiQueries: number;
    totalUsers: number;
    totalAlerts: number;
    activeAlerts: number;
    totalNews: number;
    totalSavedCalculations: number;
  };
  users: PublicUser[];
  alerts: PriceAlert[];
  news: NewsArticle[];
  siteConfig: SiteConfig;
  providers: Record<string, { ok: boolean; latencyMs: number; lastChecked: string; note: string }>;
}

export const AdminPage: React.FC = () => {
  const { user, authToken, refreshNews } = useAurum();
  const [adminStatus, setAdminStatus] = useState<{ configuredViaEnv: boolean; claimed: boolean } | null>(null);
  const [passcode, setPasscode] = useState('');
  const [claimPass, setClaimPass] = useState('');
  const [verifiedPass, setVerifiedPass] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(false);

  // Site Config Form
  const [announcement, setAnnouncement] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [configSaved, setConfigSaved] = useState(false);

  // News Publish Form
  const [newsTitle, setNewsTitle] = useState('');
  const [newsSummary, setNewsSummary] = useState('');
  const [newsCategory, setNewsCategory] = useState<NewsArticle['category']>('Gold News');
  const [newsSource, setNewsSource] = useState('AURUMX Editorial');

  useEffect(() => {
    fetch('/api/admin/status')
      .then((r) => r.json())
      .then(setAdminStatus)
      .catch(() => {});
  }, []);

  const getHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (verifiedPass) h['X-Admin-Passcode'] = verifiedPass;
    if (authToken) h['Authorization'] = `Bearer ${authToken}`;
    return h;
  }, [verifiedPass, authToken]);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/overview', { headers: getHeaders() });
      if (!res.ok) throw new Error('Unauthorized');
      const data = (await res.json()) as AdminOverview;
      setOverview(data);
      setAnnouncement(data.siteConfig.announcement);
      setSeoTitle(data.siteConfig.seoTitle);
      setSeoDescription(data.siteConfig.seoDescription);
      setAuthError(null);
    } catch {
      setOverview(null);
    } finally {
      setLoading(false);
    }
  }, [getHeaders]);

  useEffect(() => {
    if (user?.role === 'admin' || verifiedPass) {
      loadOverview();
    }
  }, [user, verifiedPass, loadOverview]);

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = await fetch('/api/admin/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: claimPass }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAuthError(data.error || 'Unable to claim admin passcode');
      return;
    }
    setVerifiedPass(claimPass);
    setAdminStatus({ configuredViaEnv: false, claimed: true });
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const res = await fetch('/api/admin/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAuthError(data.error || 'Invalid passcode');
      return;
    }
    setVerifiedPass(passcode);
  };

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/site-config', {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ announcement, seoTitle, seoDescription }),
    });
    if (res.ok) {
      setConfigSaved(true);
      setTimeout(() => setConfigSaved(false), 3000);
      loadOverview();
    }
  };

  const handlePublishNews = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsTitle.trim() || !newsSummary.trim()) return;
    const res = await fetch('/api/admin/news', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        title: newsTitle,
        summary: newsSummary,
        category: newsCategory,
        source: newsSource,
      }),
    });
    if (res.ok) {
      setNewsTitle('');
      setNewsSummary('');
      await refreshNews();
      await loadOverview();
    }
  };

  const handleDeleteNews = async (id: string) => {
    await fetch(`/api/admin/news/${id}`, { method: 'DELETE', headers: getHeaders() });
    await refreshNews();
    await loadOverview();
  };

  const handleRoleToggle = async (targetUser: PublicUser) => {
    const nextRole = targetUser.role === 'admin' ? 'user' : 'admin';
    await fetch(`/api/admin/users/${targetUser.id}/role`, {
      method: 'PATCH',
      headers: getHeaders(),
      body: JSON.stringify({ role: nextRole }),
    });
    loadOverview();
  };

  const handleDeleteAlert = async (id: string) => {
    await fetch(`/api/admin/alerts/${id}`, { method: 'DELETE', headers: getHeaders() });
    loadOverview();
  };

  if (!overview && !loading) {
    const needsFirstRunClaim =
      adminStatus && !adminStatus.configuredViaEnv && !adminStatus.claimed;

    return (
      <div className="max-w-md mx-auto my-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-5 h-5 text-[#D4AF37]" />
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">
            {needsFirstRunClaim ? 'Initialize Admin Access' : 'AURUMX Admin Authorization'}
          </h1>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          {needsFirstRunClaim
            ? 'Set an administrator passcode to claim and protect the AURUMX operations console.'
            : 'Enter your administrator passcode or sign in with an administrator account to manage content, news, users, alerts, SEO, and market providers.'}
        </p>

        {authError && (
          <div className="px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-500">
            {authError}
          </div>
        )}

        {needsFirstRunClaim ? (
          <form onSubmit={handleClaim} className="space-y-4">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Create Admin Passcode (min 6 characters)
              <input
                type="password"
                minLength={6}
                required
                value={claimPass}
                onChange={(e) => setClaimPass(e.target.value)}
                className="mt-1.5 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm text-slate-900 dark:text-white"
              />
            </label>
            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-[#D4AF37] text-[#080B12] text-xs font-semibold"
            >
              Claim &amp; Open Admin Console
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerify} className="space-y-4">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Admin Passcode
              <input
                type="password"
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="mt-1.5 w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-sm text-slate-900 dark:text-white"
              />
            </label>
            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-[#D4AF37] text-[#080B12] text-xs font-semibold"
            >
              Unlock Admin Panel
            </button>
          </form>
        )}
      </div>
    );
  }

  if (loading || !overview) {
    return <div className="h-64 rounded-xl bg-slate-200/70 dark:bg-[#111827] animate-pulse" />;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          AURUMX Admin Operations Console
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Role-protected management for platform content, news dispatches, users, price alerts, market provider health, and SEO settings.
        </p>
      </div>

      {/* Analytics Summary */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 font-mono tabular-nums">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-4">
          <div className="font-sans text-xs text-slate-500 dark:text-slate-400">Registered Users</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {overview.analytics.totalUsers}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-4">
          <div className="font-sans text-xs text-slate-500 dark:text-slate-400">Active Price Alerts</div>
          <div className="text-2xl font-bold text-[#D4AF37] mt-1">
            {overview.analytics.activeAlerts}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-4">
          <div className="font-sans text-xs text-slate-500 dark:text-slate-400">API Requests (Session)</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {overview.analytics.apiRequests}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-4">
          <div className="font-sans text-xs text-slate-500 dark:text-slate-400">AI Intelligence Queries</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {overview.analytics.aiQueries}
          </div>
        </div>
      </section>

      {/* Market Provider Telemetry & Site SEO Config */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Market Data Provider Status
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
            {Object.entries(overview.providers).length === 0 ? (
              <p className="text-slate-500 py-4">No upstream probes recorded yet.</p>
            ) : (
              Object.entries(overview.providers).map(([host, info]) => (
                <div key={host} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-mono font-medium text-slate-900 dark:text-white">{host}</div>
                    <div className="text-[11px] text-slate-500">{info.note}</div>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <div className={info.ok ? 'text-emerald-500' : 'text-red-500'}>
                      {info.ok ? 'Operational' : 'Degraded'}
                    </div>
                    <div className="text-[11px] text-slate-500">{info.latencyMs} ms</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <form
          onSubmit={handleSaveConfig}
          className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Site Banner &amp; SEO Configuration
            </h2>
            {configSaved && <span className="text-xs text-emerald-500">Saved</span>}
          </div>

          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Global Announcement Banner (Optional)
            <input
              type="text"
              value={announcement}
              onChange={(e) => setAnnouncement(e.target.value)}
              placeholder="e.g., MCX Evening Session extended hours notice..."
              className="mt-1 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-xs text-slate-900 dark:text-white"
            />
          </label>

          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Default SEO Title
            <input
              type="text"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              className="mt-1 w-full h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-xs text-slate-900 dark:text-white"
            />
          </label>

          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Default Meta Description
            <textarea
              rows={2}
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              className="mt-1 w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-xs text-slate-900 dark:text-white"
            />
          </label>

          <button
            type="submit"
            className="h-9 px-4 rounded-lg bg-[#D4AF37] text-[#080B12] text-xs font-semibold"
          >
            Update Configuration
          </button>
        </form>
      </div>

      {/* News CMS Management */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          News &amp; Market Updates CMS
        </h2>

        <form onSubmit={handlePublishNews} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            required
            placeholder="Headline..."
            value={newsTitle}
            onChange={(e) => setNewsTitle(e.target.value)}
            className="md:col-span-5 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-xs text-slate-900 dark:text-white"
          />
          <select
            value={newsCategory}
            onChange={(e) => setNewsCategory(e.target.value as NewsArticle['category'])}
            className="md:col-span-3 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-xs text-slate-900 dark:text-white"
          >
            <option value="Gold News">Gold News</option>
            <option value="Silver News">Silver News</option>
            <option value="Commodity News">Commodity News</option>
            <option value="RBI Updates">RBI Updates</option>
            <option value="Inflation Updates">Inflation Updates</option>
            <option value="Global Economy">Global Economy</option>
          </select>
          <input
            type="text"
            placeholder="Source"
            value={newsSource}
            onChange={(e) => setNewsSource(e.target.value)}
            className="md:col-span-2 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-xs text-slate-900 dark:text-white"
          />
          <button
            type="submit"
            className="md:col-span-2 h-9 px-3 rounded-lg bg-[#D4AF37] text-[#080B12] text-xs font-semibold flex items-center justify-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Publish
          </button>
          <input
            type="text"
            required
            placeholder="Concise summary..."
            value={newsSummary}
            onChange={(e) => setNewsSummary(e.target.value)}
            className="md:col-span-12 h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#080B12] text-xs text-slate-900 dark:text-white"
          />
        </form>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
          {overview.news.map((art) => (
            <div key={art.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
              <div className="min-w-0">
                <div className="font-medium text-slate-900 dark:text-white truncate">{art.title}</div>
                <div className="text-[11px] text-slate-500">
                  {art.category} · {art.source}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDeleteNews(art.id)}
                className="p-1.5 text-slate-400 hover:text-red-500 shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Users & Alerts Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            User Accounts ({overview.users.length})
          </h2>
          {overview.users.length === 0 ? (
            <p className="text-xs text-slate-500">No registered users yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
              {overview.users.map((u) => (
                <div key={u.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-medium text-slate-900 dark:text-white">{u.name}</div>
                    <div className="text-[11px] text-slate-500">{u.email}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRoleToggle(u)}
                    className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-xs font-mono"
                  >
                    {u.role}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111827] p-6 space-y-3">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Platform Alerts ({overview.alerts.length})
          </h2>
          {overview.alerts.length === 0 ? (
            <p className="text-xs text-slate-500">No user alerts created yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
              {overview.alerts.map((a) => (
                <div key={a.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-white">{a.metal}</span> ·{' '}
                    {a.direction} {a.currency} {a.targetPrice} / {a.unit}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAlert(a.id)}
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
    </div>
  );
};
