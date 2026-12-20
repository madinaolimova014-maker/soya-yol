export const ADMIN_EMAIL = 'madinaolimova014@gmail.com';

const ADMIN_CRED_KEY = 'soya_yol_admin_cred_v1';
const CUSTOMERS_KEY = 'soya_yol_customers_v1';
const ANALYTICS_KEY = 'soya_yol_analytics_v1';

export interface CustomerAccount {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface AuthSession {
  role: 'admin' | 'customer';
  name: string;
  email: string;
}

interface StoredAdminCredential {
  email: string;
  salt: string;
  hash: string;
  updatedAt: string;
}

export interface AnalyticsSnapshot {
  totalSearches: number;
  shadedChoices: number;
  fastestChoices: number;
  walkChoices: number;
  bikeChoices: number;
  coolingSpotClicks: number;
  routeCounts: Record<string, number>;
  spotCounts: Record<string, number>;
  recentEvents: Array<{
    id: string;
    label: string;
    detail: string;
    at: string;
  }>;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hashWithSalt(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await window.crypto.subtle.digest('SHA-256', data);
  return bytesToHex(new Uint8Array(digest));
}

function generateSalt(): string {
  const buf = new Uint8Array(16);
  window.crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  const email = normalizeEmail(raw);
  return email.length <= 120 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function hasAdminPasswordConfigured(): boolean {
  try {
    const raw = window.localStorage.getItem(ADMIN_CRED_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as StoredAdminCredential;
    return Boolean(parsed?.salt && parsed?.hash && parsed?.email === ADMIN_EMAIL);
  } catch {
    return false;
  }
}

export async function setAdminPassword(newPassword: string): Promise<{ ok: boolean; error?: string }> {
  const clean = newPassword.trim();
  if (clean.length < 4 || clean.length > 64) {
    return { ok: false, error: 'Parol kamida 4 ta belgidan iborat bo‘lishi kerak.' };
  }
  const salt = generateSalt();
  const hash = await hashWithSalt(clean, salt);
  const record: StoredAdminCredential = {
    email: ADMIN_EMAIL,
    salt,
    hash,
    updatedAt: new Date().toISOString(),
  };
  window.localStorage.setItem(ADMIN_CRED_KEY, JSON.stringify(record));
  return { ok: true };
}

export async function verifyAdminLogin(
  emailRaw: string,
  passwordRaw: string
): Promise<{ ok: boolean; error?: string }> {
  const email = normalizeEmail(emailRaw);
  if (email !== ADMIN_EMAIL) {
    return {
      ok: false,
      error: 'Admin panelga faqat tasdiqlangan akkaunt kira oladi.',
    };
  }
  try {
    const raw = window.localStorage.getItem(ADMIN_CRED_KEY);
    if (!raw) {
      return { ok: false, error: 'Avval admin parolini o‘rnating.' };
    }
    const parsed = JSON.parse(raw) as StoredAdminCredential;
    const candidate = await hashWithSalt(passwordRaw.trim(), parsed.salt);
    if (candidate !== parsed.hash) {
      return { ok: false, error: 'Parol noto‘g‘ri.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Kirishda xatolik yuz berdi.' };
  }
}

export function loadCustomers(): CustomerAccount[] {
  try {
    const raw = window.localStorage.getItem(CUSTOMERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function registerCustomer(
  nameRaw: string,
  emailRaw: string
): { ok: boolean; customer?: CustomerAccount; error?: string } {
  const name = nameRaw.trim().slice(0, 60);
  const email = normalizeEmail(emailRaw);

  if (name.length < 2) {
    return { ok: false, error: 'Iltimos, ismingizni kiriting.' };
  }
  if (!isValidEmail(email)) {
    return { ok: false, error: 'Email manzilni to‘g‘ri kiriting.' };
  }

  const list = loadCustomers();
  const existing = list.find((c) => c.email === email);
  if (existing) {
    return { ok: true, customer: existing };
  }

  const customer: CustomerAccount = {
    id: `cust-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name,
    email,
    createdAt: new Date().toISOString(),
  };

  try {
    window.localStorage.setItem(CUSTOMERS_KEY, JSON.stringify([customer, ...list].slice(0, 200)));
  } catch {
    // Ignore storage quota issues
  }
  recordEvent('Yangi xaridor', `${name} · ${email}`);
  return { ok: true, customer };
}

export function deleteCustomer(id: string): CustomerAccount[] {
  const next = loadCustomers().filter((c) => c.id !== id);
  try {
    window.localStorage.setItem(CUSTOMERS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

export function getEmptyAnalytics(): AnalyticsSnapshot {
  return {
    totalSearches: 0,
    shadedChoices: 0,
    fastestChoices: 0,
    walkChoices: 0,
    bikeChoices: 0,
    coolingSpotClicks: 0,
    routeCounts: {},
    spotCounts: {},
    recentEvents: [],
  };
}

export function loadAnalytics(): AnalyticsSnapshot {
  try {
    const raw = window.localStorage.getItem(ANALYTICS_KEY);
    if (!raw) return getEmptyAnalytics();
    const parsed = JSON.parse(raw) as Partial<AnalyticsSnapshot>;
    return {
      totalSearches: Number(parsed.totalSearches || 0),
      shadedChoices: Number(parsed.shadedChoices || 0),
      fastestChoices: Number(parsed.fastestChoices || 0),
      walkChoices: Number(parsed.walkChoices || 0),
      bikeChoices: Number(parsed.bikeChoices || 0),
      coolingSpotClicks: Number(parsed.coolingSpotClicks || 0),
      routeCounts: parsed.routeCounts || {},
      spotCounts: parsed.spotCounts || {},
      recentEvents: Array.isArray(parsed.recentEvents) ? parsed.recentEvents : [],
    };
  } catch {
    return getEmptyAnalytics();
  }
}

function saveAnalytics(snapshot: AnalyticsSnapshot): void {
  try {
    window.localStorage.setItem(ANALYTICS_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage errors
  }
}

export function recordEvent(label: string, detail: string): void {
  const snap = loadAnalytics();
  snap.recentEvents = [
    {
      id: `ev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      label,
      detail,
      at: new Date().toISOString(),
    },
    ...snap.recentEvents,
  ].slice(0, 30);
  saveAnalytics(snap);
}

export function trackRouteSearch(routeLabel: string, mode: 'walk' | 'bike'): void {
  const snap = loadAnalytics();
  snap.totalSearches += 1;
  if (mode === 'walk') snap.walkChoices += 1;
  else snap.bikeChoices += 1;
  snap.routeCounts[routeLabel] = (snap.routeCounts[routeLabel] || 0) + 1;
  snap.recentEvents = [
    {
      id: `ev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      label: 'Marshrut qidirildi',
      detail: `${routeLabel} · ${mode === 'walk' ? 'Piyoda' : 'Velosiped'}`,
      at: new Date().toISOString(),
    },
    ...snap.recentEvents,
  ].slice(0, 30);
  saveAnalytics(snap);
}

export function trackRouteChoice(routeType: 'shaded' | 'fastest', routeLabel: string): void {
  const snap = loadAnalytics();
  if (routeType === 'shaded') snap.shadedChoices += 1;
  else snap.fastestChoices += 1;
  snap.recentEvents = [
    {
      id: `ev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      label: routeType === 'shaded' ? 'Soyali yo‘l tanlandi' : 'Tez yo‘l tanlandi',
      detail: routeLabel,
      at: new Date().toISOString(),
    },
    ...snap.recentEvents,
  ].slice(0, 30);
  saveAnalytics(snap);
}

export function trackCoolingSpotClick(spotName: string): void {
  const snap = loadAnalytics();
  snap.coolingSpotClicks += 1;
  snap.spotCounts[spotName] = (snap.spotCounts[spotName] || 0) + 1;
  snap.recentEvents = [
    {
      id: `ev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      label: 'Salqin nuqta ochildi',
      detail: spotName,
      at: new Date().toISOString(),
    },
    ...snap.recentEvents,
  ].slice(0, 30);
  saveAnalytics(snap);
}

export function resetAnalytics(): AnalyticsSnapshot {
  const empty = getEmptyAnalytics();
  saveAnalytics(empty);
  return empty;
}
