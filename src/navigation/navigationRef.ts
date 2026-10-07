import { createNavigationContainerRef } from '@react-navigation/native';
import { RootStackParamList } from './types';
import { useRoomStore } from '../store/useRoomStore';
import { useAuthStore } from '../store/useAuthStore';
import { usePlaybackStore } from '../store/usePlaybackStore';
import { useQueueStore } from '../store/useQueueStore';
import { MemberRole } from '../types';
import { Alert, Platform } from 'react-native';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function navigateToHome() {
  if (navigationRef.isReady()) {
    navigationRef.resetRoot({
      index: 0,
      routes: [{ name: 'Home' }],
    });
  }
}

/**
 * After a host transfer, moves this device to the room screen matching its new role.
 * No-op when already there, so the API response and the host.transferred broadcast can both call it.
 */
export function switchRoomScreen(roomCode: string, role: MemberRole) {
  const target = role === 'host' ? 'HostPlayer' : 'GuestRoom';
  if (!navigationRef.isReady() || navigationRef.getCurrentRoute()?.name === target) return;
  navigationRef.resetRoot({
    index: 0,
    routes: [{ name: target, params: { roomCode } }],
  });
}

// When this device last changed role, so a server answer requested before that change cannot undo it
let ownRoleChangedAt = 0;

/**
 * The one place this device changes its own room role: after its own host transfer, on host.transferred,
 * and when a re-sync finds the server disagrees (e.g. a transfer missed while the phone was locked).
 * `knownAt` is when the server's answer was requested; one older than the last change is stale and ignored.
 */
export function applyOwnRole(roomCode: string, role: MemberRole, knownAt: number = Date.now()) {
  const auth = useAuthStore.getState();
  if (knownAt < ownRoleChangedAt || auth.role === role) return;
  auth.setRole(role);
  ownRoleChangedAt = Date.now();
  switchRoomScreen(roomCode, role);
}

/**
 * Automatically cleans up room state and redirects to Home when a room no longer exists or is closed
 */
export function autoExitRoomSession(reasonMessage?: string) {
  useRoomStore.getState().leaveRoom();
  useRoomStore.getState().setLastRoom(null);
  usePlaybackStore.getState().resetPlayback();
  useQueueStore.getState().setCurrentPlaying(null);
  useQueueStore.getState().setQueue([]);

  if (reasonMessage) {
    if (Platform.OS === 'web') {
      window.alert(reasonMessage);
    } else {
      Alert.alert('Party Room Ended', reasonMessage);
    }
  }

  navigateToHome();
}
