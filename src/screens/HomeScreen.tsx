import React, { useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, Platform } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { GlassCard } from '../components/common/GlassCard';
import { NeonButton } from '../components/common/NeonButton';
import { roomApi } from '../api/roomApi';

import { useAuthStore } from '../store/useAuthStore';
import { useRoomStore } from '../store/useRoomStore';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const { currentRoom, leaveRoom } = useRoomStore();
  const { role, clearAuth } = useAuthStore();

  // Verify whether the cached active room still exists and is active in the backend
  useEffect(() => {
    if (currentRoom?.code) {
      roomApi
        .getRoomDetails(currentRoom.code)
        .then((res) => {
          if (!res.success || !res.data || res.data.status !== 'active') {
            console.log(`🧹 [Auto-Clear] Stale room ${currentRoom.code} is inactive. Clearing banner.`);
            leaveRoom();
          }
        })
        .catch(() => {
          console.log(`🧹 [Auto-Clear] Stale room ${currentRoom.code} no longer exists. Clearing banner.`);
          leaveRoom();
        });
    }
  }, [currentRoom?.code]);

  const handleResumeRoom = async () => {
    if (!currentRoom) return;

    try {
      const res = await roomApi.getRoomDetails(currentRoom.code);
      if (res.success) {
        if (role === 'host') {
          navigation.navigate('HostPlayer', { roomCode: currentRoom.code });
        } else {
          navigation.navigate('GuestRoom', { roomCode: currentRoom.code });
        }
      }
    } catch (err: any) {
      if (
        err?.code === 'ROOM_NOT_FOUND' ||
        err?.status === 404 ||
        err?.message?.includes('not found') ||
        err?.message?.includes('closed')
      ) {
        leaveRoom();
        clearAuth();
        const msg = 'This party room has ended or no longer exists.';
        if (Platform.OS === 'web') {
          window.alert(msg);
        } else {
          Alert.alert('Room Expired', msg);
        }
      } else {
        if (role === 'host') {
          navigation.navigate('HostPlayer', { roomCode: currentRoom.code });
        } else {
          navigation.navigate('GuestRoom', { roomCode: currentRoom.code });
        }
      }
    }
  };

  const handleDismissRoom = () => {
    leaveRoom();
    clearAuth();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Top Banner */}
      <View style={styles.header}>
        <View style={styles.logoBadge}>
          <Text style={styles.micEmoji}>🎤</Text>
        </View>
        <Text style={styles.title}>QueueMic</Text>
        <Text style={styles.subtitle}>
          No passwords. No login. One host screen on the TV, everyone queues from their phone.
        </Text>
      </View>

      {/* Active Session Quick-Resume Banner */}
      {currentRoom && (
        <View style={styles.activeRoomBanner}>
          <GlassCard style={styles.activeRoomCard} highlight>
            <View style={styles.activeRoomHeader}>
              <View style={styles.activeDot} />
              <Text style={styles.activeRoomLabel}>ACTIVE ROOM DETECTED</Text>
              <TouchableOpacity onPress={handleDismissRoom} style={styles.closeActiveBtn}>
                <Text style={styles.closeActiveText}>✕ Leave</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.activeRoomName}>{currentRoom.name || 'QueueMic Lounge'}</Text>
            <Text style={styles.activeRoomCode}>
              Room Code: <Text style={styles.codeHighlight}>{currentRoom.code}</Text> ({role.toUpperCase()})
            </Text>
            <NeonButton
              title="⚡️ Return to Active Room →"
              onPress={handleResumeRoom}
              variant="primary"
              style={styles.resumeBtn}
            />
          </GlassCard>
        </View>
      )}

      {/* Main Mode Selection Cards */}
      <View style={styles.cardsContainer}>
        {/* Host Mode Card */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => navigation.navigate('CreateRoom')}
        >
          <GlassCard style={styles.actionCard} highlight>
            <View style={styles.cardHeader}>
              <View style={[styles.iconBox, { backgroundColor: 'rgba(139, 92, 246, 0.2)' }]}>
                <Text style={styles.cardIcon}>👑</Text>
              </View>
              <View style={styles.tag}>
                <Text style={styles.tagText}>TV / SOUND HOST</Text>
              </View>
            </View>

            <Text style={styles.cardTitle}>Host a Room</Text>
            <Text style={styles.cardDesc}>
              Connect this device to the TV or Bluetooth speaker. Control playback and video lyrics.
            </Text>

            <NeonButton
              title="Create QueueMic Room →"
              onPress={() => navigation.navigate('CreateRoom')}
              variant="primary"
              style={styles.cardBtn}
            />
          </GlassCard>
        </TouchableOpacity>

        {/* Guest Mode Card */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => navigation.navigate('JoinRoom')}
        >
          <GlassCard style={styles.actionCard}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconBox, { backgroundColor: 'rgba(6, 182, 212, 0.2)' }]}>
                <Text style={styles.cardIcon}>📱</Text>
              </View>
              <View style={[styles.tag, { backgroundColor: 'rgba(6, 182, 212, 0.2)' }]}>
                <Text style={[styles.tagText, { color: colors.secondary }]}>GUEST SINGER</Text>
              </View>
            </View>

            <Text style={styles.cardTitle}>Join a Room</Text>
            <Text style={styles.cardDesc}>
              Scan the Host's TV QR code or enter a 6-digit room code to search and queue songs.
            </Text>

            <NeonButton
              title="Enter Room Code →"
              onPress={() => navigation.navigate('JoinRoom')}
              variant="secondary"
              style={styles.cardBtn}
            />
          </GlassCard>
        </TouchableOpacity>
      </View>

      {/* Quick Tips */}
      <GlassCard style={styles.tipsCard}>
        <Text style={styles.tipsTitle}>💡 How it works</Text>
        <Text style={styles.tipsBody}>
          1. Host creates room and opens Player mode on the TV.
          {'\n'}2. Friends scan the QR code to join from their phones.
          {'\n'}3. Search any song, pick your nickname, and hit queue!
        </Text>
      </GlassCard>

      {/* Brand Footer */}
      <View style={styles.brandFooter}>
        <Text style={styles.brandFooterText}>POWERED BY ZENTRELINK CORE</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    paddingTop: 48,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logoBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(139, 92, 246, 0.25)',
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  micEmoji: {
    fontSize: 28,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.text,
    letterSpacing: 2,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 18,
    maxWidth: 320,
  },
  cardsContainer: {
    gap: 18,
    marginBottom: 24,
  },
  actionCard: {
    padding: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardIcon: {
    fontSize: 24,
  },
  tag: {
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  tagText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.primary,
    letterSpacing: 1,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 6,
  },
  cardDesc: {
    fontSize: 13,
    color: colors.textMuted,
    lineHeight: 19,
    marginBottom: 18,
  },
  cardBtn: {
    width: '100%',
  },
  tipsCard: {
    padding: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.accent,
    marginBottom: 6,
  },
  tipsBody: {
    fontSize: 12,
    color: colors.textMuted,
    lineHeight: 18,
  },
  activeRoomBanner: {
    marginBottom: 20,
  },
  activeRoomCard: {
    padding: 16,
    borderWidth: 1.5,
    borderColor: 'rgba(16, 185, 129, 0.5)',
  },
  activeRoomHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  activeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.success,
    marginRight: 8,
  },
  activeRoomLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: colors.success,
    letterSpacing: 1,
    flex: 1,
  },
  closeActiveBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
  },
  closeActiveText: {
    color: '#F87171',
    fontSize: 11,
    fontWeight: '700',
  },
  activeRoomName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  activeRoomCode: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: 14,
  },
  codeHighlight: {
    color: colors.secondary,
    fontWeight: '800',
  },
  resumeBtn: {
    width: '100%',
  },
  brandFooter: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    marginTop: 8,
  },
  brandFooterText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.textSubtle,
    letterSpacing: 1.5,
  },
});
