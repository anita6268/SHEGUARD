import { useEffect, useRef } from 'react';
import { connectSocket, joinJourneyRoom } from '../services/socketService';
import useAuthStore from '../store/authStore';

export function useSocket(journeyId = null) {
  const token = useAuthStore((s) => s.token);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!token) return;
    const socket = connectSocket();
    socketRef.current = socket;

    const handleConnect = () => {
      if (journeyId) joinJourneyRoom(journeyId);
    };

    socket.on('connect', handleConnect);

    // If the socket is already connected (e.g., when re-mounting under
    // React StrictMode which simulates unmount+remount in development, or
    // when navigating between pages where the shared socket singleton
    // persists), join the journey room immediately instead of waiting for
    // the next 'connect' event — which would never fire for an already-
    // connected socket.
    if (socket.connected && journeyId) {
      joinJourneyRoom(journeyId);
    }

    return () => {
      // Remove ONLY this hook's listener. Do NOT disconnect the socket or
      // call disconnectSocket() here — the socket is a shared module-level
      // singleton used by AppLayout, JourneyDetailPage, ShieldModePage, and
      // GuardianDashboardPage. Disconnecting it on every component unmount
      // (especially under React StrictMode, which simulates unmount+remount
      // in development) interrupts the in-flight WebSocket handshake and
      // produces "WebSocket connection closing before establishment" errors.
      // The socket is intentionally kept alive with its built-in automatic
      // reconnection logic (reconnection: true, reconnectionDelay: 2000,
      // reconnectionAttempts: 10) and is only explicitly disconnected on
      // logout (see authStore.logout).
      socket.off('connect', handleConnect);
    };
  }, [token, journeyId]);

  return socketRef.current;
}
