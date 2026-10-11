import React, { useEffect } from 'react';
import { StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { Mic } from 'lucide-react-native';
import { Box, Text, useTheme } from '../theme';
import { useAuthStore } from '../store/useAuthStore';
import { useRoomStore } from '../store/useRoomStore';
import { roomApi } from '../api/roomApi';
import { autoExitRoomSession } from '../navigation/navigationRef';
import { checkAppVersion } from '../services/versionChecker';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    let resolved = false;

    const checkSession = (force: boolean = false) => {
      if (resolved) return;
      const isHydrated = useAuthStore.persist.hasHydrated() && useRoomStore.persist.hasHydrated();
      if (!isHydrated && !force) return;
      resolved = true;

      // Not awaited: the update modal is mounted app-wide and a required update cannot be dismissed, so it
      // covers whichever screen loads next — a slow or unreachable version endpoint never holds the splash
      checkAppVersion();

      const auth = useAuthStore.getState();
      const roomState = useRoomStore.getState();

      if (auth.token && roomState.currentRoom?.code) {
        const roomCode = roomState.currentRoom.code;
        const roomScreen = auth.role === 'host' ? 'HostPlayer' : 'GuestRoom';

        // Ask the server before showing the room: walking into an ended room and being bounced straight
        // back out looks like a glitch. The server also expires rooms whose host is long gone on this very request.
        roomApi
          .getRoomDetails(roomCode)
          .then((res) => {
            // The server decides who hosts: a host transfer this device missed while closed is applied here
            const data: any = res?.data;
            const hostMemberId = data?.host_member_id ?? data?.hostMemberId;
            if (hostMemberId == null) {
              navigation.replace(roomScreen, { roomCode });
              return;
            }
            const role = hostMemberId === auth.memberId ? 'host' : 'guest';
            if (role !== auth.role) {
              useAuthStore.getState().setRole(role);
            }
            navigation.replace(role === 'host' ? 'HostPlayer' : 'GuestRoom', { roomCode });
          })
          .catch((err: any) => {
            if (err?.code === 'ROOM_NOT_FOUND') {
              autoExitRoomSession(err?.message || 'Your previous party has ended.');
              return;
            }
            if (err?.code === 'INVALID_SESSION' || err?.code === 'UNAUTHENTICATED') {
              // The room may still be running; keep lastRoom so the Join screen can offer "Rejoin Room"
              useRoomStore.getState().leaveRoom();
              navigation.replace('Home');
              return;
            }
            // Offline or server unreachable: keep the session and let the room screen retry
            navigation.replace(roomScreen, { roomCode });
          });
        return;
      }

      navigation.replace('Home');
    };

    if (useAuthStore.persist.hasHydrated() && useRoomStore.persist.hasHydrated()) {
      const timer = setTimeout(() => checkSession(), 400);
      return () => clearTimeout(timer);
    }

    const unsubAuth = useAuthStore.persist.onFinishHydration(() => checkSession());
    const unsubRoom = useRoomStore.persist.onFinishHydration(() => checkSession());
    const timer = setTimeout(() => checkSession(true), 3000);

    return () => {
      unsubAuth?.();
      unsubRoom?.();
      clearTimeout(timer);
    };
  }, [navigation]);

  return (
    <Box
      flex={1}
      backgroundColor="mainBackground"
      alignItems="center"
      justifyContent="center"
      padding="xl"
    >
      <Box
        width={100}
        height={100}
        borderRadius="round"
        backgroundColor="surfaceElevated"
        borderWidth={2}
        borderColor="primaryGlow"
        alignItems="center"
        justifyContent="center"
        marginBottom="xl"
        style={styles.glowCircle}
      >
        <Text style={styles.emojiText}>🎙️</Text>
      </Box>

      <Text variant="hero" letterSpacing={3} marginBottom="xs">
        QueueMic
      </Text>
      <Text variant="bodyMuted" letterSpacing={0.5}>
        Sing Together. Queue Instantly.
      </Text>

      <Box
        position="absolute"
        bottom={Math.max(insets.bottom + 28, 56)}
        backgroundColor="surfaceElevated"
        paddingHorizontal="m"
        paddingVertical="xs"
        borderRadius="m"
        borderWidth={1}
        borderColor="surfaceBorder"
      >
        <Text variant="badge" color="textSubtle" letterSpacing={1.5}>
          POWERED BY ZENTRELINK CORE
        </Text>
      </Box>
    </Box>
  );
};

const styles = StyleSheet.create({
  glowCircle: {
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 24,
    elevation: 10,
    overflow: 'visible',
  },
  emojiText: {
    fontSize: 48,
    lineHeight: Platform.select({ ios: 60, android: 62, default: 60 }),
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
    overflow: 'visible',
  },
});
