import { io } from 'socket.io-client';
import { getStoredToken } from './api.js';

const SOCKET_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '') || undefined;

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
