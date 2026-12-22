const rawApiUrl = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const isProdHost =
  typeof window !== 'undefined' &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1';
const BASE_URL =
  isProdHost && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(rawApiUrl)
    ? ''
    : rawApiUrl;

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
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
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
