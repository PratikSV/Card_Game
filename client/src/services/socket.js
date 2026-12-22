import { io } from 'socket.io-client';
import { getStoredToken } from './api.js';

const rawSocketUrl = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const isProdHost =
  typeof window !== 'undefined' &&
  window.location.hostname !== 'localhost' &&
  window.location.hostname !== '127.0.0.1';
const SOCKET_URL =
  isProdHost && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(rawSocketUrl)
    ? undefined
    : rawSocketUrl || undefined;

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

  socketInstance = io(SOCKET_URL, {
    auth: { token },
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
