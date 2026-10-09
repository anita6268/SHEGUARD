import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

let socket = null;

export function getSocket() {
  if (socket) return socket;
  const token = localStorage.getItem('sheguard_token');
  socket = io(SOCKET_URL, {
    auth: { token },
    autoConnect: false,
    reconnection: true,
    reconnectionDelay: 2000,
    reconnectionAttempts: 10,
    transports: ['websocket', 'polling'],
  });
  return socket;
}

export function connectSocket() {
  const s = getSocket();
  if (!s.connected) s.connect();
  return s;
}

export function disconnectSocket() {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}

export function joinJourneyRoom(journeyId) {
  const s = getSocket();
  if (s.connected) s.emit('join:journey', journeyId);
}

export function joinGuardianRoom() {
  const s = getSocket();
  if (s.connected) s.emit('join:guardian');
}

// ---------------------------------------------------------------------------
// Notification event handling
// ---------------------------------------------------------------------------

const notificationListeners = new Set();

export function onNotification(callback) {
  notificationListeners.add(callback);
  return () => notificationListeners.delete(callback);
}

function _emitNotification(payload) {
  notificationListeners.forEach((cb) => cb(payload));
}

export function setupNotificationListeners() {
  const s = getSocket();
  if (!s) return;

  const events = [
    'notification:new',
    'notification',
    'journey:sos',
    'journey:checkin_required',
    'journey:attention',
    'guardian:sos',
    'emergency:update',
  ];

  events.forEach((evt) => {
    s.on(evt, (payload) => {
      const notification = payload?.notification || payload;
      _emitNotification(notification || payload);
    });
  });
}

export function removeNotificationListeners() {
  const s = getSocket();
  if (!s) return;
  s.removeAllListeners('notification:new');
  s.removeAllListeners('notification');
  s.removeAllListeners('journey:sos');
  s.removeAllListeners('journey:checkin_required');
  s.removeAllListeners('journey:attention');
  s.removeAllListeners('guardian:sos');
  s.removeAllListeners('emergency:update');
}
