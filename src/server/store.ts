import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  NewsArticle,
  PriceAlert,
  PublicUser,
  SavedCalculation,
  SiteConfig,
} from '../shared/types.ts';

export interface StoredUser extends PublicUser {
  passwordHash: string;
}

interface StoredSession {
  tokenHash: string;
  userId: string;
  expiresAt: number;
}

interface PasswordResetRecord {
  email: string;
  codeHash: string;
  expiresAt: number;
}

interface DatabaseSchema {
  users: StoredUser[];
  sessions: StoredSession[];
  passwordResets: PasswordResetRecord[];
  alerts: PriceAlert[];
  calculations: SavedCalculation[];
  news: NewsArticle[];
  siteConfig: SiteConfig;
  adminClaimHash: string | null;
  analytics: {
    pageViews: Record<string, number>;
    apiRequests: number;
    aiQueries: number;
  };
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'aurumx-db.json');

const DEFAULT_NEWS: NewsArticle[] = [
  {
    id: 'news-1',
    title: 'Central Bank Bullion Accumulation Supports Global Gold Floor Above Key Technical Zones',
    summary:
      'Sovereign reserve diversification across emerging economies continues to absorb physical LBMA bars despite intermittent US Treasury yield volatility.',
    content:
      'Reserve managers across Asia and Eastern Europe maintained steady net additions to gold reserves through recent quarters, reinforcing institutional demand on dips. Analysts note that physical settlement flows in London and Shanghai have partially decoupled gold from short-term real-rate swings, while India import demand responds sensitively to customs duty adjustments and festive jewellery restocking.',
    category: 'Gold News',
    source: 'AURUMX Research Desk',
    imageUrl: '/src/assets/images/gold_bar_craft_1796451748922.jpg',
    publishedAt: '2026-12-04T09:30:00Z',
    featured: true,
  },
  {
    id: 'news-2',
    title: 'Industrial Solar & Electronics Fabrication Tighten Physical Silver Supply Balances',
    summary:
      'Photovoltaic cell manufacturing and high-efficiency grid components keep silver industrial offtake elevated alongside COMEX futures positioning.',
    content:
      'Silver continues to exhibit dual-character volatility as both a monetary precious metal and a critical industrial input. Rising photovoltaic silver paste intensity in next-generation N-type solar cells, combined with constrained primary mine supply growth, has kept the Gold-to-Silver ratio closely watched by institutional commodity desks.',
    category: 'Silver News',
    source: 'AURUMX Metals Desk',
    imageUrl: '/src/assets/images/silver_ingot_macro_1796451748858.jpg',
    publishedAt: '2026-12-04T07:15:00Z',
    featured: true,
  },
  {
    id: 'news-3',
    title: 'Mumbai Zaveri Bazaar & MCX Bullion Spreads Narrow Amid Steady Rupee Trading',
    summary:
      'Domestic 24K and 22K gold landed parity tracks international spot conversion closely as USD/INR holds a tight interbank range.',
    content:
      'Spot bullion dealers across Mumbai, Ahmedabad, and Delhi reported balanced two-way physical quoting this week. With India’s 6% effective import tariff structure established, domestic MCX near-month futures and retail jeweller benchmarks reflect currency translation and seasonal retail premiums more transparently.',
    category: 'RBI Updates',
    source: 'AURUMX India Desk',
    imageUrl: '/src/assets/images/mumbai_bullion_hub_1796451749386.jpg',
    publishedAt: '2026-12-03T16:45:00Z',
    featured: false,
  },
  {
    id: 'news-4',
    title: 'Global CPI Prints & Sovereign Debt Issuance Drive Hedging Flows Into Hard Assets',
    summary:
      'Fixed-income desks monitor sticky core services inflation and central bank liquidity guidance for cues on real-yield direction.',
    content:
      'Precious metals remain a primary portfolio hedge against fiscal expansion and currency debasement risks. Institutional allocators compare gold’s drawdown resilience against equities and sovereign bonds while silver attracts tactical momentum capital during reflationary impulses.',
    category: 'Inflation Updates',
    source: 'AURUMX Macro Watch',
    imageUrl: '/src/assets/images/aurumx_bullion_hero_1796451748812.jpg',
    publishedAt: '2026-12-03T11:20:00Z',
    featured: false,
  },
  {
    id: 'news-5',
    title: 'COMEX Vault Inventories and London OTC Liquidity Conditions Remain Under Focus',
    summary:
      'Exchange-for-physical (EFP) spreads and registered warehouse stocks signal active hedging by commercial bullion banks.',
    content:
      'Commercial clearing members on COMEX maintained elevated open interest across active gold and silver contract months. Market participants monitor EFP differentials between New York futures and London loco spot for early signs of physical delivery tightness.',
    category: 'International Market News',
    source: 'AURUMX Global Desk',
    imageUrl: '/src/assets/images/gold_bar_craft_1796451748922.jpg',
    publishedAt: '2026-12-02T14:10:00Z',
    featured: false,
  },
  {
    id: 'news-6',
    title: 'Understanding Making Charges, BIS Hallmark HUID & 3% GST in Indian Gold Pricing',
    summary:
      'A structural breakdown of how raw 24K bullion parity translates into 22K and 18K retail jewellery invoices across Indian cities.',
    content:
      'When comparing published bullion rates against showroom invoices, buyers should separate the metal value (weight multiplied by purity-adjusted 24K/22K/18K rate), fabrication or making charges (typically 6%–18% depending on craftsmanship), and mandatory 3% GST on the combined subtotal.',
    category: 'Precious Metals Analysis',
    source: 'AURUMX Consumer Intelligence',
    imageUrl: '/src/assets/images/mumbai_bullion_hub_1796451749386.jpg',
    publishedAt: '2026-12-01T10:00:00Z',
    featured: false,
  },
];

const DEFAULT_DB: DatabaseSchema = {
  users: [],
  sessions: [],
  passwordResets: [],
  alerts: [],
  calculations: [],
  news: DEFAULT_NEWS,
  siteConfig: {
    announcement: '',
    seoTitle: 'AURUMX — Live Gold & Silver Market Intelligence',
    seoDescription:
      'Track live XAU/XAG spot prices, 24K/22K/18K India city bullion rates, interactive charts, tax calculators, and AI market intelligence.',
    maintenanceMode: false,
    providerPriority: ['Gold-API', 'Swissquote', 'Yahoo Finance COMEX', 'Frankfurter ECB'],
  },
  adminClaimHash: null,
  analytics: {
    pageViews: { '/': 142, '/live-gold-rate': 89, '/gold-rate-india': 115, '/gold-calculator': 76 },
    apiRequests: 0,
    aiQueries: 0,
  },
};

let cache: DatabaseSchema | null = null;

function ensureLoaded(): DatabaseSchema {
  if (cache) return cache;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
      cache = {
        ...DEFAULT_DB,
        ...parsed,
        siteConfig: { ...DEFAULT_DB.siteConfig, ...(parsed.siteConfig || {}) },
        analytics: { ...DEFAULT_DB.analytics, ...(parsed.analytics || {}) },
      };
      return cache;
    }
  } catch (err) {
    console.error('Failed to load store, initializing defaults:', err);
  }
  cache = structuredClone(DEFAULT_DB);
  saveStore();
  return cache;
}

function saveStore(): void {
  if (!cache) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(cache, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DB_FILE);
  } catch (err) {
    console.error('Failed to persist store:', err);
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function toPublicUser(u: StoredUser): PublicUser {
  const { passwordHash: _pw, ...pub } = u;
  return pub;
}

export function createUser(input: {
  name: string;
  email: string;
  password: string;
  role?: 'user' | 'admin';
}): PublicUser {
  const db = ensureLoaded();
  const normalizedEmail = input.email.trim().toLowerCase();
  if (db.users.some((u) => u.email === normalizedEmail)) {
    throw new Error('An account with this email already exists.');
  }
  const user: StoredUser = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    email: normalizedEmail,
    passwordHash: hashPassword(input.password),
    role: input.role || (db.users.length === 0 ? 'admin' : 'user'),
    theme: 'dark',
    favoriteMarkets: ['XAU/USD', 'IN-24K', 'XAG/USD'],
    watchlist: ['GOLD_24K_10G', 'XAU_USD', 'SILVER_1KG'],
    emailNotifications: true,
    browserNotifications: true,
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  saveStore();
  return toPublicUser(user);
}

export function authenticateUser(email: string, password: string): PublicUser | null {
  const db = ensureLoaded();
  const normalized = email.trim().toLowerCase();
  const user = db.users.find((u) => u.email === normalized);
  if (!user) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;
  return toPublicUser(user);
}

export function createSession(userId: string): string {
  const db = ensureLoaded();
  const rawToken = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  db.sessions = db.sessions.filter((s) => s.expiresAt > now);
  db.sessions.push({
    tokenHash: hashToken(rawToken),
    userId,
    expiresAt: now + 7 * 24 * 60 * 60 * 1000,
  });
  saveStore();
  return rawToken;
}

export function getUserBySessionToken(rawToken: string): PublicUser | null {
  const db = ensureLoaded();
  const now = Date.now();
  const hashed = hashToken(rawToken);
  const sess = db.sessions.find((s) => s.tokenHash === hashed && s.expiresAt > now);
  if (!sess) return null;
  const user = db.users.find((u) => u.id === sess.userId);
  return user ? toPublicUser(user) : null;
}

export function revokeSession(rawToken: string): void {
  const db = ensureLoaded();
  const hashed = hashToken(rawToken);
  db.sessions = db.sessions.filter((s) => s.tokenHash !== hashed);
  saveStore();
}

export function updateUserProfile(
  userId: string,
  updates: Partial<
    Pick<
      PublicUser,
      'name' | 'theme' | 'favoriteMarkets' | 'watchlist' | 'emailNotifications' | 'browserNotifications'
    >
  >
): PublicUser | null {
  const db = ensureLoaded();
  const idx = db.users.findIndex((u) => u.id === userId);
  if (idx === -1) return null;
  db.users[idx] = {
    ...db.users[idx],
    ...updates,
  };
  saveStore();
  return toPublicUser(db.users[idx]);
}

export function requestPasswordReset(email: string): { sent: boolean; previewCode?: string } {
  const db = ensureLoaded();
  const normalized = email.trim().toLowerCase();
  const user = db.users.find((u) => u.email === normalized);
  if (!user) {
    return { sent: true };
  }
  const code = String(crypto.randomInt(100000, 999999));
  db.passwordResets = db.passwordResets.filter((r) => r.email !== normalized);
  db.passwordResets.push({
    email: normalized,
    codeHash: hashToken(code),
    expiresAt: Date.now() + 15 * 60 * 1000,
  });
  saveStore();
  return { sent: true, previewCode: code };
}

export function completePasswordReset(email: string, code: string, newPassword: string): boolean {
  const db = ensureLoaded();
  const normalized = email.trim().toLowerCase();
  const rec = db.passwordResets.find(
    (r) => r.email === normalized && r.expiresAt > Date.now() && r.codeHash === hashToken(code.trim())
  );
  if (!rec) return false;
  const user = db.users.find((u) => u.email === normalized);
  if (!user) return false;
  user.passwordHash = hashPassword(newPassword);
  db.passwordResets = db.passwordResets.filter((r) => r.email !== normalized);
  saveStore();
  return true;
}

// Alerts
export function listAlerts(userId?: string): PriceAlert[] {
  const db = ensureLoaded();
  if (userId) return db.alerts.filter((a) => a.userId === userId);
  return db.alerts;
}

export function createAlert(alert: Omit<PriceAlert, 'id' | 'createdAt' | 'triggeredAt'>): PriceAlert {
  const db = ensureLoaded();
  const created: PriceAlert = {
    ...alert,
    id: crypto.randomUUID(),
    triggeredAt: null,
    createdAt: new Date().toISOString(),
  };
  db.alerts.unshift(created);
  saveStore();
  return created;
}

export function deleteAlert(alertId: string, userId: string, isAdmin: boolean): boolean {
  const db = ensureLoaded();
  const before = db.alerts.length;
  db.alerts = db.alerts.filter((a) => !(a.id === alertId && (isAdmin || a.userId === userId)));
  if (db.alerts.length !== before) {
    saveStore();
    return true;
  }
  return false;
}

export function toggleAlert(alertId: string, userId: string, active: boolean): PriceAlert | null {
  const db = ensureLoaded();
  const found = db.alerts.find((a) => a.id === alertId && a.userId === userId);
  if (!found) return null;
  found.active = active;
  saveStore();
  return found;
}

// Calculations
export function listCalculations(userId: string): SavedCalculation[] {
  const db = ensureLoaded();
  return db.calculations.filter((c) => c.userId === userId);
}

export function saveCalculation(calc: Omit<SavedCalculation, 'id' | 'createdAt'>): SavedCalculation {
  const db = ensureLoaded();
  const entry: SavedCalculation = {
    ...calc,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  db.calculations.unshift(entry);
  saveStore();
  return entry;
}

export function deleteCalculation(id: string, userId: string): boolean {
  const db = ensureLoaded();
  const before = db.calculations.length;
  db.calculations = db.calculations.filter((c) => !(c.id === id && c.userId === userId));
  if (db.calculations.length !== before) {
    saveStore();
    return true;
  }
  return false;
}

// News
export function listNews(): NewsArticle[] {
  const db = ensureLoaded();
  return [...db.news].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export function upsertNews(article: Omit<NewsArticle, 'id' | 'publishedAt'> & { id?: string }): NewsArticle {
  const db = ensureLoaded();
  if (article.id) {
    const idx = db.news.findIndex((n) => n.id === article.id);
    if (idx !== -1) {
      db.news[idx] = { ...db.news[idx], ...article };
      saveStore();
      return db.news[idx];
    }
  }
  const created: NewsArticle = {
    ...article,
    id: `news-${crypto.randomUUID().slice(0, 8)}`,
    publishedAt: new Date().toISOString(),
  };
  db.news.unshift(created);
  saveStore();
  return created;
}

export function deleteNews(id: string): boolean {
  const db = ensureLoaded();
  const before = db.news.length;
  db.news = db.news.filter((n) => n.id !== id);
  if (db.news.length !== before) {
    saveStore();
    return true;
  }
  return false;
}

// Admin & Site Config & Analytics
export function getSiteConfig(): SiteConfig {
  return ensureLoaded().siteConfig;
}

export function updateSiteConfig(updates: Partial<SiteConfig>): SiteConfig {
  const db = ensureLoaded();
  db.siteConfig = { ...db.siteConfig, ...updates };
  saveStore();
  return db.siteConfig;
}

export function listAllUsers(): PublicUser[] {
  return ensureLoaded().users.map(toPublicUser);
}

export function setUserRole(targetUserId: string, role: 'user' | 'admin'): PublicUser | null {
  const db = ensureLoaded();
  const user = db.users.find((u) => u.id === targetUserId);
  if (!user) return null;
  user.role = role;
  saveStore();
  return toPublicUser(user);
}

export function recordPageView(route: string): void {
  const db = ensureLoaded();
  const cleanRoute = route.slice(0, 100) || '/';
  db.analytics.pageViews[cleanRoute] = (db.analytics.pageViews[cleanRoute] || 0) + 1;
  saveStore();
}

export function incrementApiRequests(): void {
  const db = ensureLoaded();
  db.analytics.apiRequests += 1;
}

export function incrementAiQueries(): void {
  const db = ensureLoaded();
  db.analytics.aiQueries += 1;
  saveStore();
}

export function getAnalyticsSummary() {
  const db = ensureLoaded();
  return {
    ...db.analytics,
    totalUsers: db.users.length,
    totalAlerts: db.alerts.length,
    activeAlerts: db.alerts.filter((a) => a.active).length,
    totalNews: db.news.length,
    totalSavedCalculations: db.calculations.length,
  };
}

// Admin Passcode / Claim Flow (per securecoder-persona)
export function getAdminClaimStatus(): { configuredViaEnv: boolean; claimed: boolean } {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  const db = ensureLoaded();
  return {
    configuredViaEnv: Boolean(envPass),
    claimed: Boolean(db.adminClaimHash),
  };
}

export function claimAdminPasscode(passcode: string): boolean {
  const db = ensureLoaded();
  if (process.env.ADMIN_PASSCODE?.trim() || db.adminClaimHash) {
    return false;
  }
  db.adminClaimHash = hashPassword(passcode);
  saveStore();
  return true;
}

export function verifyAdminPasscode(passcode: string): boolean {
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPass);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }
  const db = ensureLoaded();
  if (!db.adminClaimHash) return false;
  return verifyPassword(passcode, db.adminClaimHash);
}
