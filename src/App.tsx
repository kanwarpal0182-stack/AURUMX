import React, { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout.tsx';
import { AurumProvider } from './context/AurumContext.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { AiIntelligencePage } from './pages/AiIntelligencePage.tsx';
import { AlertsPage } from './pages/AlertsPage.tsx';
import { CalculatorsPage } from './pages/CalculatorsPage.tsx';
import { ComparisonPage } from './pages/ComparisonPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { IndiaRatesPage } from './pages/IndiaRatesPage.tsx';
import { AboutPage, ContactPage, LegalPage } from './pages/InstitutionalPages.tsx';
import { LiveTerminalPage } from './pages/LiveTerminalPage.tsx';
import { NewsPage } from './pages/NewsPage.tsx';

const ROUTE_META: Record<string, { title: string; desc: string }> = {
  '/': {
    title: 'AURUMX — Live Gold & Silver Market Intelligence',
    desc: 'Track live XAU/USD, XAG/USD spot prices, 24K/22K/18K India bullion rates, interactive TradingView charts, and AI analysis.',
  },
  '/live-gold-rate': {
    title: 'Live Gold Rate (XAU/USD) & Terminal — AURUMX',
    desc: 'Interactive live gold spot chart with Candlestick, MA, EMA, RSI, MACD, and Bollinger Bands.',
  },
  '/live-silver-rate': {
    title: 'Live Silver Rate (XAG/USD) & Terminal — AURUMX',
    desc: 'Live international silver spot price, COMEX futures, and multi-timeframe technical charts.',
  },
  '/gold-price-today': {
    title: 'Gold Price Today (24K, 22K, 18K) — AURUMX',
    desc: 'Today’s gold spot price and India 24K/22K/18K per gram and 10g benchmarks.',
  },
  '/silver-price-today': {
    title: 'Silver Price Today (1g, 100g, 1kg) — AURUMX',
    desc: 'Today’s silver rate per gram and per kilogram across global and Indian markets.',
  },
  '/gold-rate-india': {
    title: 'Gold Rate in India Today (24K / 22K / 18K) — AURUMX',
    desc: 'Live India gold rate with customs duty, 3% GST breakdown, and showroom making charge estimates.',
  },
  '/silver-rate-india': {
    title: 'Silver Rate in India Today — AURUMX',
    desc: 'Live 999 fine silver rates across major Indian cities per gram and per kilogram.',
  },
  '/gold-rate-by-city': {
    title: 'Gold Rate by City in India (15 Cities) — AURUMX',
    desc: 'Compare today’s 24K, 22K, and 18K gold rates across Delhi, Mumbai, Kolkata, Chennai, Bengaluru, and 10 more cities.',
  },
  '/silver-rate-by-city': {
    title: 'Silver Rate by City in India (15 Cities) — AURUMX',
    desc: 'City-wise silver rates per gram and kilogram across 15 Indian bullion markets.',
  },
  '/international-gold-price': {
    title: 'International Gold Price (USD, INR, EUR, GBP) — AURUMX',
    desc: 'Global XAU spot price, COMEX gold futures, and currency conversions.',
  },
  '/international-silver-price': {
    title: 'International Silver Price (USD, INR, EUR, GBP) — AURUMX',
    desc: 'Global XAG spot price and COMEX silver futures.',
  },
  '/gold-calculator': {
    title: 'Gold & Jewellery Price Calculator (GST & Making) — AURUMX',
    desc: 'Calculate exact gold cost by weight, 24K/22K/18K purity, making charges, and 3% GST.',
  },
  '/silver-calculator': {
    title: 'Silver Price & GST Calculator — AURUMX',
    desc: 'Calculate silver bar, coin, or silverware cost per gram or kilogram including GST.',
  },
  '/gold-vs-silver': {
    title: 'Gold vs Silver Ratio & Macro Comparison — AURUMX',
    desc: 'Compare Gold vs Silver relative performance, Gold-Silver ratio, USD/INR, and inflation benchmarks.',
  },
  '/historical-gold-rates': {
    title: 'Historical Gold Rates & OHLC Archive — AURUMX',
    desc: 'Inspect 1D to ALL historical gold prices and daily OHLC archives.',
  },
  '/historical-silver-rates': {
    title: 'Historical Silver Rates & OHLC Archive — AURUMX',
    desc: 'Inspect 1D to ALL historical silver prices and daily OHLC archives.',
  },
  '/market-news': {
    title: 'Precious Metals News & RBI Updates — AURUMX',
    desc: 'Latest gold news, silver industrial trends, RBI updates, and inflation dispatches.',
  },
  '/ai-market-analysis': {
    title: 'AI Gold & Silver Market Intelligence — AURUMX',
    desc: 'AI-synthesized market summaries, volatility assessments, and regime analysis grounded in live data.',
  },
  '/alerts': {
    title: 'Gold & Silver Price Alert System — AURUMX',
    desc: 'Set target buying and selling price alerts with browser and email notifications.',
  },
  '/dashboard': {
    title: 'User Watchlist & Portfolio Dashboard — AURUMX',
    desc: 'Manage favourite markets, saved calculations, alerts, and preferences.',
  },
  '/admin': {
    title: 'AURUMX Admin Operations Console',
    desc: 'Role-protected platform management console.',
  },
};

function RouteObserver() {
  const location = useLocation();

  useEffect(() => {
    const meta = ROUTE_META[location.pathname] || {
      title: 'AURUMX — Gold & Silver Market Intelligence',
      desc: 'Your World of Gold & Silver Intelligence.',
    };
    document.title = meta.title;
    const descTag = document.querySelector('meta[name="description"]');
    if (descTag) descTag.setAttribute('content', meta.desc);

    fetch('/api/analytics/pageview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ route: location.pathname }),
    }).catch(() => {});
  }, [location.pathname]);

  return null;
}

export default function App() {
  return (
    <AurumProvider>
      <BrowserRouter>
        <RouteObserver />
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/live-gold-rate" element={<LiveTerminalPage metal="GOLD" mode="live" />} />
            <Route path="/live-silver-rate" element={<LiveTerminalPage metal="SILVER" mode="live" />} />
            <Route path="/gold-price-today" element={<LiveTerminalPage metal="GOLD" mode="today" />} />
            <Route path="/silver-price-today" element={<LiveTerminalPage metal="SILVER" mode="today" />} />
            <Route path="/international-gold-price" element={<LiveTerminalPage metal="GOLD" mode="international" />} />
            <Route path="/international-silver-price" element={<LiveTerminalPage metal="SILVER" mode="international" />} />
            <Route path="/historical-gold-rates" element={<LiveTerminalPage metal="GOLD" mode="historical" />} />
            <Route path="/historical-silver-rates" element={<LiveTerminalPage metal="SILVER" mode="historical" />} />

            <Route path="/gold-rate-india" element={<IndiaRatesPage metalFocus="GOLD" />} />
            <Route path="/silver-rate-india" element={<IndiaRatesPage metalFocus="SILVER" />} />
            <Route path="/gold-rate-by-city" element={<IndiaRatesPage metalFocus="GOLD" cityMode />} />
            <Route path="/silver-rate-by-city" element={<IndiaRatesPage metalFocus="SILVER" cityMode />} />

            <Route path="/gold-calculator" element={<CalculatorsPage defaultTab="GOLD" />} />
            <Route path="/silver-calculator" element={<CalculatorsPage defaultTab="SILVER" />} />
            <Route path="/gold-vs-silver" element={<ComparisonPage />} />

            <Route path="/market-news" element={<NewsPage />} />
            <Route path="/ai-market-analysis" element={<AiIntelligencePage />} />
            <Route path="/alerts" element={<AlertsPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/admin" element={<AdminPage />} />

            <Route path="/about-us" element={<AboutPage />} />
            <Route path="/contact-us" element={<ContactPage />} />
            <Route
              path="/privacy-policy"
              element={
                <LegalPage
                  title="Privacy Policy"
                  sections={[
                    {
                      heading: '1. Account & Alert Information',
                      body: 'AURUMX collects only the name, email address, watchlist preferences, saved calculations, and price alert thresholds you explicitly submit when creating an account.',
                    },
                    {
                      heading: '2. Credential & Session Security',
                      body: 'Passwords are salted and hashed server-side using scrypt. Authentication tokens are held strictly in active application memory during your session rather than exposed in persistent browser storage.',
                    },
                    {
                      heading: '3. Telemetry & Analytics',
                      body: 'Aggregate page-view counts and API request metrics are recorded without selling or sharing personal browsing profiles with third-party advertisers.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/terms-and-conditions"
              element={
                <LegalPage
                  title="Terms & Conditions"
                  sections={[
                    {
                      heading: '1. Informational Platform Scope',
                      body: 'AURUMX provides bullion market rates, historical charts, tax estimation calculators, and analytical commentary for educational and informational purposes only.',
                    },
                    {
                      heading: '2. Upstream Feed Licensing & Delays',
                      body: 'Spot and futures quotes are sourced from third-party financial market feeds and displayed with source and delay disclosures. Redistribution of raw upstream feeds for commercial resale is prohibited.',
                    },
                    {
                      heading: '3. Acceptable Use',
                      body: 'Automated scraping or bypassing rate limits on AURUMX API endpoints is restricted to preserve feed reliability for all users.',
                    },
                  ]}
                />
              }
            />
            <Route
              path="/disclaimer"
              element={
                <LegalPage
                  title="Market & Investment Disclaimer"
                  sections={[
                    {
                      heading: 'Indicative Rates vs Jeweller Quotations',
                      body: 'City-wise Indian bullion prices published on AURUMX represent indicative landed parity benchmarks excluding showroom making charges, wastage, and 3% GST unless explicitly itemized in our calculators. Actual retail quotations vary by jeweller, purity hallmarking, and local association spreads.',
                    },
                    {
                      heading: 'No Investment Advice or Return Guarantees',
                      body: 'Precious metals carry market, currency, and liquidity risk. Nothing on AURUMX—including AI-generated daily briefings, trend indicators, or historical return calculators—constitutes financial advice or guarantees future prices or investment returns.',
                    },
                  ]}
                />
              }
            />
            <Route path="*" element={<HomePage />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AurumProvider>
  );
}
