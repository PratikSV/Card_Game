const isBrowser = typeof window !== 'undefined';
const isLocalHostname = (hostname) =>
  hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' || hostname === '::1';

function isLocalhostUrl(value) {
  if (!value) return false;
  if (value.startsWith('/')) return false;
  try {
    const parsed = new URL(value, isBrowser ? window.location.origin : 'http://localhost');
    return isLocalHostname(parsed.hostname);
  } catch {
    return /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(value);
  }
}

function resolveApiBaseUrl() {
  let value = String(import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (!value || value === '/') return '';
  // Request paths already start with /api, so strip a trailing /api from the env value.
  value = value.replace(/\/api$/i, '');

  if (isBrowser) {
    // Production (e.g. Render) must use same-origin requests. Never let a
    // leftover localhost VITE_API_URL from local builds break production.
    if (!isLocalHostname(window.location.hostname) && isLocalhostUrl(value)) {
      return '';
    }
    // If VITE_API_URL points to the same origin, use relative URLs.
    try {
      const parsed = new URL(value);
      if (parsed.origin === window.location.origin) return '';
    } catch {
      // Relative base URL (or empty) — keep as-is.
    }
  }

  return value;
}

const API_BASE_URL = resolveApiBaseUrl();
const TOKEN_KEY = 'mendicot_token';

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // Ignore storage errors (private browsing, etc.)
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    Accept: 'application/json',
    ...(options.headers || {}),
  };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    // Works for same-origin bearer-token requests and keeps the door open for
    // Secure/SameSite cookies if cookie auth is added later.
    credentials: 'include',
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message = data?.error || data?.message || `Request failed (${res.status})`;
    const err = new Error(message);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  health: () => request('/api/health'),
  register: (payload) =>
    request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  me: () => request('/api/auth/me', { cache: 'no-store' }),
  deleteMe: () => request('/api/auth/me', { method: 'DELETE' }),
  saveMatch: (payload) =>
    request('/api/matches', { method: 'POST', body: JSON.stringify(payload) }),
  getMatches: () => request('/api/matches', { cache: 'no-store' }),
  getLeaderboard: () => request('/api/leaderboard', { cache: 'no-store' }),
  createRoom: (payload = {}) =>
    request('/api/rooms', { method: 'POST', body: JSON.stringify(payload) }),
  joinRoom: (code) =>
    request(`/api/rooms/${encodeURIComponent(code)}/join`, { method: 'POST' }),
  getRoom: (code) => request(`/api/rooms/${encodeURIComponent(code)}`),
};
