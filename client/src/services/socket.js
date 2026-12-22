import { io } from 'socket.io-client';
import { getStoredToken } from './api.js';

const isBrowser = typeof window !== 'undefined';
const isLocalHostname = (hostname) =>
  hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]' || hostname === '::1';

function resolveSocketUrl() {
  const value = String(import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (!value) return undefined;

  if (isBrowser) {
    if (!isLocalHostname(window.location.hostname)) {
      try {
        const parsed = new URL(value, window.location.origin);
        if (isLocalHostname(parsed.hostname)) return undefined;
        if (parsed.origin === window.location.origin) return undefined;
      } catch {
        // Relative value — fall through.
      }
    }
  }

  return value.replace(/\/api$/i, '') || undefined;
}

const SOCKET_URL = resolveSocketUrl();
let socketInstance = null;

export function getRoomSocket() {
  const token = getStoredToken();
  if (!token) return null;

  if (socketInstance) {
    socketInstance.auth = { token };
    if (!socketInstance.connected) {
      socketInstance.connect();
    }
    return socketInstance;
  }

  // In production SOCKET_URL is undefined, so io() connects to the current
  // origin (same service that serves the React app on Render).
  socketInstance = io(SOCKET_URL, {
    auth: { token },
    withCredentials: true,
    transports: ['websocket', 'polling'],
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 5,
  });

  return socketInstance;
}

export function disconnectRoomSocket() {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}

export function emitWithAck(socket, event, payload = {}) {
  return new Promise((resolve, reject) => {
    if (!socket) {
      reject(new Error('Not connected to server. Please log in and try again.'));
      return;
    }
    const timer = setTimeout(() => {
      reject(new Error('Server did not respond in time. Please try again.'));
    }, 8000);

    socket.emit(event, payload, (response) => {
      clearTimeout(timer);
      if (!response?.ok) {
        reject(new Error(response?.error || 'Request failed.'));
        return;
      }
      resolve(response);
    });
  });
}
