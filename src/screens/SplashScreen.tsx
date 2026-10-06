import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';

import { useAuthStore } from '../store/useAuthStore';
import { useRoomStore } from '../store/useRoomStore';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export const SplashScreen: React.FC<Props> = ({ navigation }) => {
  useEffect(() => {
    let resolved = false;

    const checkSession = (force: boolean = false) => {
      if (resolved) return;
      // Each store hydrates on its own; deciding after only the first one would drop a valid session on reload
      const isHydrated = useAuthStore.persist.hasHydrated() && useRoomStore.persist.hasHydrated();
      if (!isHydrated && !force) return;
      resolved = true;

      const auth = useAuthStore.getState();
      const roomState = useRoomStore.getState();

      if (auth.token && roomState.currentRoom?.code) {
        if (auth.role === 'host') {
          navigation.replace('HostPlayer', { roomCode: roomState.currentRoom.code });
          return;
        } else {
          navigation.replace('GuestRoom', { roomCode: roomState.currentRoom.code });
          return;
        }
      }

      navigation.replace('Home');
    };

    // If already hydrated, proceed directly
    if (useAuthStore.persist.hasHydrated() && useRoomStore.persist.hasHydrated()) {
      const timer = setTimeout(() => checkSession(), 400);
      return () => clearTimeout(timer);
    }

    const unsubAuth = useAuthStore.persist.onFinishHydration(() => checkSession());
    const unsubRoom = useRoomStore.persist.onFinishHydration(() => checkSession());
    // Safety net so a storage failure never leaves the user stuck on the splash
    const timer = setTimeout(() => checkSession(true), 3000);

    return () => {
      unsubAuth?.();
      unsubRoom?.();
      clearTimeout(timer);
    };
  }, [navigation]);

  return (
    <View style={styles.container}>
      <View style={styles.glowCircle}>
        <Text style={styles.logoIcon}>🎤</Text>
      </View>
      <Text style={styles.appName}>KARAOKE PARTY</Text>
      <Text style={styles.tagline}>Sing Together. Queue Instantly.</Text>
      <View style={styles.footerBadge}>
        <Text style={styles.footerText}>POWERED BY QUEUEMIC CLOUD</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  glowCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.6,
    shadowRadius: 24,
    elevation: 10,
    marginBottom: 24,
  },
  logoIcon: {
    fontSize: 52,
  },
  appName: {
    fontSize: 28,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: 3,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 14,
    color: colors.textMuted,
    letterSpacing: 0.5,
  },
  footerBadge: {
    position: 'absolute',
    bottom: 36,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  footerText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.textSubtle,
    letterSpacing: 1.5,
  },
});
