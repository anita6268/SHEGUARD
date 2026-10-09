import { useEffect, useRef } from 'react';
import { connectSocket, getSocket, joinJourneyRoom, disconnectSocket } from '../services/socketService';
import useAuthStore from '../store/authStore';

export function useSocket(journeyId = null) {
  const token = useAuthStore((s) => s.token);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!token) return;
    const socket = connectSocket();
    socketRef.current = socket;

    socket.on('connect', () => {
      if (journeyId) joinJourneyRoom(journeyId);
    });

    socket.on('disconnect', () => {});

    socket.on('connect_error', () => {});

    return () => {
      socket.removeAllListeners();
      disconnectSocket();
    };
  }, [token, journeyId]);

  return socketRef.current;
}
