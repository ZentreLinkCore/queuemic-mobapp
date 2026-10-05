import { useEffect } from 'react';
import { useRoomStore } from '../store/useRoomStore';
import { useQueueStore } from '../store/useQueueStore';

/**
 * Real-time room WebSocket listener hook (Laravel Reverb / Echo)
 * In Gate 1 (Design-First), sets up subscriptions and mock presence listener.
 * In Gate 2 (Backend Implement), connects directly to live Reverb channels.
 */
export function useEchoRoom(roomCode: string | undefined) {
  const { setConnected, addMember, removeMember } = useRoomStore();
  const { setQueue, setCurrentPlaying } = useQueueStore();

  useEffect(() => {
    if (!roomCode) return;

    setConnected(true);

    // Simulated presence / broadcast handler
    return () => {
      // Cleanup WebSocket listeners on unmount
    };
  }, [roomCode, setConnected, addMember, removeMember, setQueue, setCurrentPlaying]);
}
