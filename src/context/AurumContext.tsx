import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type {
  MarketSnapshot,
  NewsArticle,
  PriceAlert,
  PublicUser,
  SavedCalculation,
  SiteConfig,
} from '../shared/types.ts';

interface TriggeredNotice {
  alertId: string;
  message: string;
}

interface AurumContextValue {
  market: MarketSnapshot | null;
  marketLoading: boolean;
  marketError: string | null;
  refreshMarket: (force?: boolean) => Promise<void>;
  selectedCity: string;
  setSelectedCity: (city: string) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  user: PublicUser | null;
  authToken: string | null;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<PublicUser>) => Promise<void>;
  alerts: PriceAlert[];
  refreshAlerts: () => Promise<void>;
  addAlert: (input: Omit<PriceAlert, 'id' | 'userId' | 'createdAt' | 'triggeredAt' | 'active'>) => Promise<void>;
  toggleAlertActive: (id: string, active: boolean) => Promise<void>;
  removeAlert: (id: string) => Promise<void>;
  calculations: SavedCalculation[];
  saveUserCalculation: (input: Omit<SavedCalculation, 'id' | 'userId' | 'createdAt'>) => Promise<void>;
  deleteUserCalculation: (id: string) => Promise<void>;
  news: NewsArticle[];
  refreshNews: () => Promise<void>;
  siteConfig: SiteConfig | null;
  triggeredNotices: TriggeredNotice[];
  dismissNotice: (alertId: string) => void;
}

const AurumContext = createContext<AurumContextValue | null>(null);

export function AurumProvider({ children }: { children: React.ReactNode }) {
  const [market, setMarket] = useState<MarketSnapshot | null>(null);
  const [marketLoading, setMarketLoading] = useState(true);
  const [marketError, setMarketError] = useState<string | null>(null);
  const [selectedCity, setSelectedCity] = useState('Mumbai');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Bearer token held strictly in React memory (never persisted in localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [calculations, setCalculations] = useState<SavedCalculation[]>([]);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [siteConfig, setSiteConfig] = useState<SiteConfig | null>(null);
  const [triggeredNotices, setTriggeredNotices] = useState<TriggeredNotice[]>([]);
  const notifiedIdsRef = useRef<Set<string>>(new Set());

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const refreshMarket = useCallback(async (force = false) => {
    try {
      const res = await fetch(`/api/markets/live${force ? '?refresh=true' : ''}`);
      if (!res.ok) throw new Error('Unable to load market feed.');
      const data = (await res.json()) as MarketSnapshot;
      setMarket(data);
      setMarketError(null);
    } catch (err) {
      setMarketError(err instanceof Error ? err.message : 'Market feed unavailable');
    } finally {
      setMarketLoading(false);
    }
  }, []);

  const refreshNews = useCallback(async () => {
    try {
      const res = await fetch('/api/news');
      if (res.ok) {
        const data = (await res.json()) as { articles: NewsArticle[] };
        setNews(data.articles || []);
      }
    } catch {
      // silent
    }
  }, []);

  const refreshSiteConfig = useCallback(async () => {
    try {
      const res = await fetch('/api/site-config');
      if (res.ok) {
        setSiteConfig((await res.json()) as SiteConfig);
      }
    } catch {
      // silent
    }
  }, []);

  useEffect(() => {
    refreshMarket();
    refreshNews();
    refreshSiteConfig();
    const interval = setInterval(() => {
      refreshMarket();
    }, 60_000);
    return () => clearInterval(interval);
  }, [refreshMarket, refreshNews, refreshSiteConfig]);

  const refreshAlerts = useCallback(async () => {
    if (!authToken) {
      setAlerts([]);
      return;
    }
    const res = await fetch('/api/alerts', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { alerts: PriceAlert[] };
      setAlerts(data.alerts || []);
    }
  }, [authToken]);

  const refreshCalculations = useCallback(async () => {
    if (!authToken) {
      setCalculations([]);
      return;
    }
    const res = await fetch('/api/calculations', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.ok) {
      const data = (await res.json()) as { calculations: SavedCalculation[] };
      setCalculations(data.calculations || []);
    }
  }, [authToken]);

  useEffect(() => {
    if (authToken) {
      refreshAlerts();
      refreshCalculations();
    } else {
      setAlerts([]);
      setCalculations([]);
    }
  }, [authToken, refreshAlerts, refreshCalculations]);

  // Evaluate active user price alerts against live snapshot
  useEffect(() => {
    if (!market || alerts.length === 0) return;
    for (const alert of alerts) {
      if (!alert.active || notifiedIdsRef.current.has(alert.id)) continue;
      let currentVal = 0;
      if (alert.metal === 'GOLD') {
        if (alert.currency === 'USD') currentVal = market.spot.xauUsd;
        else if (alert.unit === '1g') currentVal = market.india.gold24k.g1;
        else if (alert.unit === '1kg') currentVal = market.india.gold24k.kg1;
        else currentVal = market.india.gold24k.g10;
      } else {
        if (alert.currency === 'USD') currentVal = market.spot.xagUsd;
        else if (alert.unit === '1g') currentVal = market.india.silver.g1;
        else currentVal = market.india.silver.kg1;
      }
      const crossed =
        (alert.direction === 'ABOVE' && currentVal >= alert.targetPrice) ||
        (alert.direction === 'BELOW' && currentVal <= alert.targetPrice);

      if (crossed) {
        notifiedIdsRef.current.add(alert.id);
        const msg = `${alert.metal} (${alert.intent}) crossed ${alert.direction.toLowerCase()} ${
          alert.currency === 'INR' ? '₹' : '$'
        }${alert.targetPrice.toLocaleString()} (${alert.unit}). Live: ${
          alert.currency === 'INR' ? '₹' : '$'
        }${currentVal.toLocaleString()}`;
        setTriggeredNotices((prev) => [...prev, { alertId: alert.id, message: msg }]);

        if (
          user?.browserNotifications &&
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          new Notification('AURUMX Price Alert', { body: msg });
        }
      }
    }
  }, [market, alerts, user]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      if (authToken) {
        fetch('/api/user/profile', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ theme: next }),
        }).catch(() => {});
      }
      return next;
    });
  }, [authToken]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    setAuthToken(data.token);
    setUser(data.user);
    if (data.user?.theme === 'light' || data.user?.theme === 'dark') {
      setTheme(data.user.theme);
    }
    setAuthModalOpen(false);
  }, []);

  const signup = useCallback(async (name: string, email: string, password: string) => {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Sign up failed');
    setAuthToken(data.token);
    setUser(data.user);
    setAuthModalOpen(false);
  }, []);

  const logout = useCallback(async () => {
    if (authToken) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }
    setAuthToken(null);
    setUser(null);
  }, [authToken]);

  const updateProfile = useCallback(
    async (updates: Partial<PublicUser>) => {
      if (!authToken) throw new Error('Sign in required');
      const res = await fetch('/api/user/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Profile update failed');
      setUser(data.user);
    },
    [authToken]
  );

  const addAlert = useCallback(
    async (input: Omit<PriceAlert, 'id' | 'userId' | 'createdAt' | 'triggeredAt' | 'active'>) => {
      if (!authToken) {
        setAuthModalOpen(true);
        throw new Error('Please sign in to create price alerts.');
      }
      const res = await fetch('/api/alerts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create alert');
      setAlerts((prev) => [data.alert, ...prev]);
    },
    [authToken]
  );

  const toggleAlertActive = useCallback(
    async (id: string, active: boolean) => {
      if (!authToken) return;
      const res = await fetch(`/api/alerts/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ active }),
      });
      if (res.ok) {
        const data = await res.json();
        setAlerts((prev) => prev.map((a) => (a.id === id ? data.alert : a)));
      }
    },
    [authToken]
  );

  const removeAlert = useCallback(
    async (id: string) => {
      if (!authToken) return;
      const res = await fetch(`/api/alerts/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        setAlerts((prev) => prev.filter((a) => a.id !== id));
      }
    },
    [authToken]
  );

  const saveUserCalculation = useCallback(
    async (input: Omit<SavedCalculation, 'id' | 'userId' | 'createdAt'>) => {
      if (!authToken) {
        setAuthModalOpen(true);
        throw new Error('Please sign in to save calculations.');
      }
      const res = await fetch('/api/calculations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Save failed');
      setCalculations((prev) => [data.calculation, ...prev]);
    },
    [authToken]
  );

  const deleteUserCalculation = useCallback(
    async (id: string) => {
      if (!authToken) return;
      const res = await fetch(`/api/calculations/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        setCalculations((prev) => prev.filter((c) => c.id !== id));
      }
    },
    [authToken]
  );

  const dismissNotice = useCallback((alertId: string) => {
    setTriggeredNotices((prev) => prev.filter((n) => n.alertId !== alertId));
  }, []);

  return (
    <AurumContext.Provider
      value={{
        market,
        marketLoading,
        marketError,
        refreshMarket,
        selectedCity,
        setSelectedCity,
        theme,
        toggleTheme,
        user,
        authToken,
        authModalOpen,
        setAuthModalOpen,
        login,
        signup,
        logout,
        updateProfile,
        alerts,
        refreshAlerts,
        addAlert,
        toggleAlertActive,
        removeAlert,
        calculations,
        saveUserCalculation,
        deleteUserCalculation,
        news,
        refreshNews,
        siteConfig,
        triggeredNotices,
        dismissNotice,
      }}
    >
      {children}
    </AurumContext.Provider>
  );
}

export function useAurum() {
  const ctx = useContext(AurumContext);
  if (!ctx) throw new Error('useAurum must be used inside AurumProvider');
  return ctx;
}
