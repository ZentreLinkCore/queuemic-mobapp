import { create } from 'zustand';
import { Room, RoomMember } from '../types';

interface RoomState {
  currentRoom: Room | null;
  members: RoomMember[];
  isConnected: boolean;
  isQrModalVisible: boolean;
  isMemberListVisible: boolean;
  setCurrentRoom: (room: Room | null) => void;
  setMembers: (members: RoomMember[]) => void;
  addMember: (member: RoomMember) => void;
  removeMember: (memberId: number) => void;
  setConnected: (connected: boolean) => void;
  setQrModalVisible: (visible: boolean) => void;
  setMemberListVisible: (visible: boolean) => void;
  leaveRoom: () => void;
}

export const useRoomStore = create<RoomState>((set) => ({
  currentRoom: {
    id: 1,
    code: 'K7P9X2',
    name: 'Friday Karaoke Jam 🎤',
    hostMemberId: 1,
    status: 'active',
    createdAt: new Date().toISOString(),
  },
  members: [
    {
      id: 1,
      roomId: 1,
      nickname: 'Alex (Host)',
      avatarColor: '#8B5CF6',
      role: 'host',
      isConnected: true,
      lastSeenAt: new Date().toISOString(),
    },
    {
      id: 2,
      roomId: 1,
      nickname: 'Maria',
      avatarColor: '#EC4899',
      role: 'guest',
      isConnected: true,
      lastSeenAt: new Date().toISOString(),
    },
    {
      id: 3,
      roomId: 1,
      nickname: 'Pedro',
      avatarColor: '#06B6D4',
      role: 'guest',
      isConnected: true,
      lastSeenAt: new Date().toISOString(),
    },
    {
      id: 4,
      roomId: 1,
      nickname: 'Sarah J',
      avatarColor: '#10B981',
      role: 'guest',
      isConnected: true,
      lastSeenAt: new Date().toISOString(),
    },
  ],
  isConnected: true,
  isQrModalVisible: false,
  isMemberListVisible: false,
  setCurrentRoom: (currentRoom) => set({ currentRoom }),
  setMembers: (members) => set({ members }),
  addMember: (member) =>
    set((state) => ({
      members: [...state.members.filter((m) => m.id !== member.id), member],
    })),
  removeMember: (memberId) =>
    set((state) => ({
      members: state.members.filter((m) => m.id !== memberId),
    })),
  setConnected: (isConnected) => set({ isConnected }),
  setQrModalVisible: (isQrModalVisible) => set({ isQrModalVisible }),
  setMemberListVisible: (isMemberListVisible) => set({ isMemberListVisible }),
  leaveRoom: () => set({ currentRoom: null, members: [] }),
}));
