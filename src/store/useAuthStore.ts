import { create } from 'zustand';
import { MemberRole } from '../types';

interface AuthState {
  token: string | null;
  memberId: number | null;
  nickname: string;
  avatarColor: string;
  role: MemberRole;
  deviceUuid: string;
  setAuth: (payload: {
    token: string;
    memberId: number;
    nickname: string;
    avatarColor: string;
    role: MemberRole;
  }) => void;
  setRole: (role: MemberRole) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: 'mock-session-token-host-12345',
  memberId: 1,
  nickname: 'Alex (Host)',
  avatarColor: '#8B5CF6',
  role: 'host',
  deviceUuid: 'device-uuid-mock-123',
  setAuth: (payload) => set((state) => ({ ...state, ...payload })),
  setRole: (role) => set({ role }),
  clearAuth: () =>
    set({
      token: null,
      memberId: null,
      nickname: '',
      role: 'guest',
    }),
}));
