import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { askAiMarketAnalyst, generateAiMarketReport } from './src/server/aiService.ts';
import {
  getHistoricalSeries,
  getLiveMarketSnapshot,
  getProviderTelemetry,
} from './src/server/marketService.ts';
import {
  authenticateUser,
  claimAdminPasscode,
  completePasswordReset,
  createAlert,
  createSession,
  createUser,
  deleteAlert,
  deleteCalculation,
  deleteNews,
  getAdminClaimStatus,
  getAnalyticsSummary,
  getSiteConfig,
  getUserBySessionToken,
  incrementAiQueries,
  incrementApiRequests,
  listAlerts,
  listAllUsers,
  listCalculations,
  listNews,
  recordPageView,
  requestPasswordReset,
  revokeSession,
  saveCalculation,
  setUserRole,
  toggleAlert,
  updateSiteConfig,
  updateUserProfile,
  upsertNews,
  verifyAdminPasscode,
} from './src/server/store.ts';
import type { MetalType, PublicUser, TimeframeType } from './src/shared/types.ts';

interface AuthReq extends Request {
  user?: PublicUser;
  authToken?: string;
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimit(maxPerMinute: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'local'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
      return next();
    }
    if (bucket.count >= maxPerMinute) {
      return res.status(429).json({ error: 'Rate limit exceeded. Please retry in a minute.' });
    }
    bucket.count += 1;
    next();
  };
}

function requireAuth(req: AuthReq, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  const token = header.slice(7).trim();
  const user = getUserBySessionToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Invalid or expired session.' });
  }
  req.user = user;
  req.authToken = token;
  next();
}

function requireAdmin(req: AuthReq, res: Response, next: NextFunction) {
  const adminPass = req.headers['x-admin-passcode'];
  if (typeof adminPass === 'string' && verifyAdminPasscode(adminPass)) {
    return next();
  }
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const user = getUserBySessionToken(header.slice(7).trim());
    if (user && user.role === 'admin') {
      req.user = user;
      return next();
    }
  }
  return res.status(403).json({ error: 'Admin authorization required.' });
}

const ALL_SEO_ROUTES = [
  '/',
  '/live-gold-rate',
  '/live-silver-rate',
  '/gold-price-today',
  '/silver-price-today',
  '/gold-rate-india',
  '/silver-rate-india',
  '/gold-rate-by-city',
  '/silver-rate-by-city',
  '/international-gold-price',
  '/international-silver-price',
  '/gold-calculator',
  '/silver-calculator',
  '/gold-vs-silver',
  '/historical-gold-rates',
  '/historical-silver-rates',
  '/market-news',
  '/ai-market-analysis',
  '/alerts',
  '/about-us',
  '/contact-us',
  '/privacy-policy',
  '/terms-and-conditions',
  '/disclaimer',
];

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '1mb' }));

  app.use((req, _res, next) => {
    if (req.path.startsWith('/api/')) {
      incrementApiRequests();
    }
    next();
  });

  // SEO: robots.txt & sitemap.xml
  app.get('/robots.txt', (req, res) => {
    const base = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${base}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const base = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const today = new Date().toISOString().slice(0, 10);
    const urls = ALL_SEO_ROUTES.map(
      (route) =>
        `  <url>\n    <loc>${base}${route}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${
          route === '/' || route.includes('live') || route.includes('today') ? 'hourly' : 'daily'
        }</changefreq>\n  </url>`
    ).join('\n');
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`);
  });

  // Public Market Data APIs
  app.get('/api/markets/live', rateLimit(60), async (req, res) => {
    try {
      const force = req.query.refresh === 'true';
      const data = await getLiveMarketSnapshot(force);
      res.json(data);
    } catch (err) {
      console.error('Market snapshot error:', err);
      res.status(502).json({ error: 'Unable to fetch market snapshot.' });
    }
  });

  app.get('/api/markets/history', rateLimit(40), async (req, res) => {
    try {
      const metalParam = String(req.query.metal || 'GOLD').toUpperCase();
      const metal: MetalType = metalParam === 'SILVER' ? 'SILVER' : 'GOLD';
      const tfParam = String(req.query.timeframe || '3M').toUpperCase() as TimeframeType;
      const validTfs: TimeframeType[] = ['1D', '1W', '1M', '3M', '6M', '1Y', '5Y', 'ALL'];
      const timeframe: TimeframeType = validTfs.includes(tfParam) ? tfParam : '3M';
      const currency = String(req.query.currency || 'USD').toUpperCase() === 'INR' ? 'INR' : 'USD';
      const compare = req.query.compare === 'true';

      const series = await getHistoricalSeries(metal, timeframe, currency, compare);
      res.json(series);
    } catch (err) {
      console.error('Historical series error:', err);
      res.status(502).json({ error: 'Unable to fetch historical market series.' });
    }
  });

  app.get('/api/site-config', (_req, res) => {
    res.json(getSiteConfig());
  });

  app.post('/api/analytics/pageview', (req, res) => {
    const route = typeof req.body?.route === 'string' ? req.body.route : '/';
    recordPageView(route);
    res.json({ ok: true });
  });

  // News API
  app.get('/api/news', (_req, res) => {
    res.json({ articles: listNews() });
  });

  // Gemini AI Market Intelligence APIs
  app.get('/api/ai/report', rateLimit(12), async (req, res) => {
    try {
      incrementAiQueries();
      const force = req.query.refresh === 'true';
      const report = await generateAiMarketReport(force);
      res.json(report);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'AI analysis failed';
      console.error('AI report error:', err);
      res.status(503).json({ error: msg });
    }
  });

  app.post('/api/ai/ask', rateLimit(15), async (req, res) => {
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    if (!question || question.length < 3) {
      return res.status(400).json({ error: 'Please enter a valid market question.' });
    }
    try {
      incrementAiQueries();
      const result = await askAiMarketAnalyst(question);
      res.json(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'AI analyst request failed';
      console.error('AI ask error:', err);
      res.status(503).json({ error: msg });
    }
  });

  // Auth APIs
  app.post('/api/auth/signup', rateLimit(15), (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!name || !email.includes('@') || password.length < 6) {
      return res.status(400).json({ error: 'Name, valid email, and password (min 6 chars) are required.' });
    }
    try {
      const user = createUser({ name, email, password });
      const token = createSession(user.id);
      res.status(201).json({ user, token });
    } catch (err: unknown) {
      res.status(409).json({ error: err instanceof Error ? err.message : 'Signup failed.' });
    }
  });

  app.post('/api/auth/login', rateLimit(20), (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const user = authenticateUser(email, password);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const token = createSession(user.id);
    res.json({ user, token });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthReq, res) => {
    if (req.authToken) revokeSession(req.authToken);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthReq, res) => {
    res.json({ user: req.user });
  });

  app.post('/api/auth/forgot-password', rateLimit(10), (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    if (!email.includes('@')) {
      return res.status(400).json({ error: 'Valid email is required.' });
    }
    const result = requestPasswordReset(email);
    res.json({
      message: 'If an account matches this email, a 6-digit verification code has been issued.',
      ...result,
    });
  });

  app.post('/api/auth/reset-password', rateLimit(10), (req, res) => {
    const email = typeof req.body?.email === 'string' ? req.body.email : '';
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (!email || !code || newPassword.length < 6) {
      return res.status(400).json({ error: 'Email, 6-digit code, and new password (min 6 chars) are required.' });
    }
    const ok = completePasswordReset(email, code, newPassword);
    if (!ok) {
      return res.status(400).json({ error: 'Invalid or expired reset code.' });
    }
    res.json({ ok: true });
  });

  // User Profile, Watchlist, Saved Calculations & Alerts
  app.patch('/api/user/profile', requireAuth, (req: AuthReq, res) => {
    const updates: Record<string, unknown> = {};
    if (typeof req.body?.name === 'string' && req.body.name.trim()) updates.name = req.body.name.trim();
    if (req.body?.theme === 'dark' || req.body?.theme === 'light') updates.theme = req.body.theme;
    if (Array.isArray(req.body?.favoriteMarkets)) {
      updates.favoriteMarkets = req.body.favoriteMarkets.filter((x: unknown) => typeof x === 'string').slice(0, 20);
    }
    if (Array.isArray(req.body?.watchlist)) {
      updates.watchlist = req.body.watchlist.filter((x: unknown) => typeof x === 'string').slice(0, 30);
    }
    if (typeof req.body?.emailNotifications === 'boolean') updates.emailNotifications = req.body.emailNotifications;
    if (typeof req.body?.browserNotifications === 'boolean') updates.browserNotifications = req.body.browserNotifications;

    const updated = updateUserProfile(req.user!.id, updates);
    if (!updated) return res.status(404).json({ error: 'User not found.' });
    res.json({ user: updated });
  });

  app.get('/api/alerts', requireAuth, (req: AuthReq, res) => {
    res.json({ alerts: listAlerts(req.user!.id) });
  });

  app.post('/api/alerts', requireAuth, (req: AuthReq, res) => {
    const metal = req.body?.metal === 'SILVER' ? 'SILVER' : 'GOLD';
    const currency = req.body?.currency === 'INR' ? 'INR' : 'USD';
    const validUnits = ['oz', '10g', '1g', '1kg'];
    const unit = validUnits.includes(req.body?.unit) ? req.body.unit : currency === 'INR' ? '10g' : 'oz';
    const direction = req.body?.direction === 'BELOW' ? 'BELOW' : 'ABOVE';
    const intent = req.body?.intent === 'SELL' ? 'SELL' : 'BUY';
    const targetPrice = Number(req.body?.targetPrice);
    if (!Number.isFinite(targetPrice) || targetPrice <= 0) {
      return res.status(400).json({ error: 'Target price must be greater than zero.' });
    }
    const created = createAlert({
      userId: req.user!.id,
      metal,
      currency,
      unit,
      direction,
      intent,
      targetPrice,
      active: true,
    });
    res.status(201).json({ alert: created });
  });

  app.patch('/api/alerts/:id', requireAuth, (req: AuthReq, res) => {
    const active = Boolean(req.body?.active);
    const updated = toggleAlert(req.params.id, req.user!.id, active);
    if (!updated) return res.status(404).json({ error: 'Alert not found.' });
    res.json({ alert: updated });
  });

  app.delete('/api/alerts/:id', requireAuth, (req: AuthReq, res) => {
    const deleted = deleteAlert(req.params.id, req.user!.id, req.user!.role === 'admin');
    if (!deleted) return res.status(404).json({ error: 'Alert not found.' });
    res.json({ ok: true });
  });

  app.get('/api/calculations', requireAuth, (req: AuthReq, res) => {
    res.json({ calculations: listCalculations(req.user!.id) });
  });

  app.post('/api/calculations', requireAuth, (req: AuthReq, res) => {
    const type = ['GOLD', 'SILVER', 'INVESTMENT', 'COMPARISON', 'JEWELLERY'].includes(req.body?.type)
      ? req.body.type
      : 'GOLD';
    const title = typeof req.body?.title === 'string' ? req.body.title.slice(0, 120) : 'Bullion Calculation';
    const summary = typeof req.body?.summary === 'string' ? req.body.summary.slice(0, 240) : '';
    const inputs = typeof req.body?.inputs === 'object' && req.body.inputs ? req.body.inputs : {};
    const result = typeof req.body?.result === 'object' && req.body.result ? req.body.result : {};
    const saved = saveCalculation({ userId: req.user!.id, type, title, summary, inputs, result });
    res.status(201).json({ calculation: saved });
  });

  app.delete('/api/calculations/:id', requireAuth, (req: AuthReq, res) => {
    const deleted = deleteCalculation(req.params.id, req.user!.id);
    if (!deleted) return res.status(404).json({ error: 'Saved calculation not found.' });
    res.json({ ok: true });
  });

  // Admin Bootstrap & Protected Admin Routes
  app.get('/api/admin/status', (_req, res) => {
    res.json(getAdminClaimStatus());
  });

  app.post('/api/admin/claim', rateLimit(10), (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 6) {
      return res.status(400).json({ error: 'Admin passcode must be at least 6 characters.' });
    }
    const ok = claimAdminPasscode(passcode);
    if (!ok) {
      return res.status(409).json({ error: 'Admin passcode is already configured.' });
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/verify', rateLimit(15), (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    if (!verifyAdminPasscode(passcode)) {
      return res.status(401).json({ error: 'Invalid admin passcode.' });
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    res.json({
      analytics: getAnalyticsSummary(),
      users: listAllUsers(),
      alerts: listAlerts(),
      news: listNews(),
      siteConfig: getSiteConfig(),
      providers: getProviderTelemetry(),
    });
  });

  app.patch('/api/admin/site-config', requireAdmin, (req, res) => {
    const updates: Record<string, unknown> = {};
    if (typeof req.body?.announcement === 'string') updates.announcement = req.body.announcement.slice(0, 300);
    if (typeof req.body?.seoTitle === 'string') updates.seoTitle = req.body.seoTitle.slice(0, 120);
    if (typeof req.body?.seoDescription === 'string') updates.seoDescription = req.body.seoDescription.slice(0, 240);
    if (typeof req.body?.maintenanceMode === 'boolean') updates.maintenanceMode = req.body.maintenanceMode;
    if (Array.isArray(req.body?.providerPriority)) {
      updates.providerPriority = req.body.providerPriority.filter((x: unknown) => typeof x === 'string');
    }
    res.json({ siteConfig: updateSiteConfig(updates) });
  });

  app.post('/api/admin/news', requireAdmin, (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const summary = typeof req.body?.summary === 'string' ? req.body.summary.trim() : '';
    const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
    const category = typeof req.body?.category === 'string' ? req.body.category : 'Gold News';
    const source = typeof req.body?.source === 'string' ? req.body.source.trim() : 'AURUMX Editorial';
    if (!title || !summary) {
      return res.status(400).json({ error: 'Title and summary are required.' });
    }
    const saved = upsertNews({
      id: typeof req.body?.id === 'string' ? req.body.id : undefined,
      title,
      summary,
      content: content || summary,
      category: category as never,
      source,
      imageUrl:
        typeof req.body?.imageUrl === 'string' && req.body.imageUrl.startsWith('/src/assets/')
          ? req.body.imageUrl
          : '/src/assets/images/gold_bar_craft_1796451748922.jpg',
      featured: Boolean(req.body?.featured),
    });
    res.status(201).json({ article: saved });
  });

  app.delete('/api/admin/news/:id', requireAdmin, (req, res) => {
    const ok = deleteNews(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Article not found.' });
    res.json({ ok: true });
  });

  app.patch('/api/admin/users/:id/role', requireAdmin, (req, res) => {
    const role = req.body?.role === 'admin' ? 'admin' : 'user';
    const user = setUserRole(req.params.id, role);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json({ user });
  });

  app.delete('/api/admin/alerts/:id', requireAdmin, (req, res) => {
    const ok = deleteAlert(req.params.id, '', true);
    if (!ok) return res.status(404).json({ error: 'Alert not found.' });
    res.json({ ok: true });
  });

  // Vite Dev Middleware or Static Prod Serving
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AURUMX server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
