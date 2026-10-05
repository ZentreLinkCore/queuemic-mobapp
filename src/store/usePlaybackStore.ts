import { create } from 'zustand';
import { PlaybackState } from '../types';

interface PlaybackStoreState {
  state: PlaybackState;
  currentTimeSeconds: number;
  durationSeconds: number;
  isFullscreen: boolean;
  volume: number;
  setState: (state: PlaybackState) => void;
  setCurrentTime: (currentTimeSeconds: number) => void;
  setDuration: (durationSeconds: number) => void;
  resetPlayback: () => void;
  togglePlayPause: () => void;
  toggleFullscreen: () => void;
}

export const usePlaybackStore = create<PlaybackStoreState>((set) => ({
  state: 'playing',
  currentTimeSeconds: 0,
  durationSeconds: 0,
  isFullscreen: false,
  volume: 1.0,
  setState: (state) => set({ state }),
  setCurrentTime: (currentTimeSeconds) => set({ currentTimeSeconds }),
  setDuration: (durationSeconds) => set({ durationSeconds }),
  resetPlayback: () => set({ currentTimeSeconds: 0, durationSeconds: 0 }),
  togglePlayPause: () =>
    set((s) => ({ state: s.state === 'playing' ? 'paused' : 'playing' })),
  toggleFullscreen: () => set((s) => ({ isFullscreen: !s.isFullscreen })),
}));
