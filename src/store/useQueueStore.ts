import { create } from 'zustand';
import { KaraokeQueueItem } from '../types';

interface QueueState {
  currentPlaying: KaraokeQueueItem | null;
  queue: KaraokeQueueItem[];
  setQueue: (queue: KaraokeQueueItem[]) => void;
  setCurrentPlaying: (item: KaraokeQueueItem | null) => void;
  addToQueue: (item: KaraokeQueueItem) => void;
  removeFromQueue: (queueItemId: number) => void;
  moveItem: (queueItemId: number, direction: 'up' | 'down') => void;
  skipSong: () => void;
}

export const useQueueStore = create<QueueState>((set) => ({
  currentPlaying: null,
  queue: [],
  setQueue: (queue) => set({ queue }),
  setCurrentPlaying: (currentPlaying) => set({ currentPlaying }),
  addToQueue: (item) =>
    set((state) => {
      // The queue.updated / song.started broadcast usually lands before the HTTP response that caused it;
      // adding the same item again would duplicate it (and its list key)
      if (state.currentPlaying?.id === item.id || state.queue.some((q) => q.id === item.id)) {
        return state;
      }
      // If nothing is playing, the first added song becomes currently playing
      if (!state.currentPlaying) {
        return {
          currentPlaying: { ...item, status: 'playing' },
          queue: state.queue,
        };
      }
      return {
        queue: [...state.queue, item],
      };
    }),
  removeFromQueue: (queueItemId) =>
    set((state) => ({
      queue: state.queue.filter((q) => q.id !== queueItemId),
    })),
  moveItem: (queueItemId, direction) =>
    set((state) => {
      const index = state.queue.findIndex((item) => item.id === queueItemId);
      if (index === -1) return state;
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= state.queue.length) return state;

      const newQueue = [...state.queue];
      const [movedItem] = newQueue.splice(index, 1);
      newQueue.splice(targetIndex, 0, movedItem);

      return {
        queue: newQueue.map((item, idx) => ({ ...item, position: idx + 2 })),
      };
    }),
  skipSong: () =>
    set((state) => {
      if (state.queue.length === 0) {
        return { currentPlaying: null };
      }
      const [nextSong, ...remaining] = state.queue;
      return {
        currentPlaying: { ...nextSong, status: 'playing', playedAt: new Date().toISOString() },
        queue: remaining.map((item, idx) => ({ ...item, position: idx + 2 })),
      };
    }),
}));
