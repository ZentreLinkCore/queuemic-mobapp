import { createNavigationContainerRef } from '@react-navigation/native';
import { RootStackParamList } from './types';
import { useRoomStore } from '../store/useRoomStore';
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
