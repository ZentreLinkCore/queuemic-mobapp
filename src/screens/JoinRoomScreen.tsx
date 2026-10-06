import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { HeaderBar } from '../components/common/HeaderBar';
import { GlassCard } from '../components/common/GlassCard';
import { NeonButton } from '../components/common/NeonButton';
import { QRScannerModal } from '../components/room/QRScannerModal';
import { useAuthStore } from '../store/useAuthStore';
import { useRoomStore } from '../store/useRoomStore';
import { roomApi } from '../api/roomApi';

type Props = NativeStackScreenProps<RootStackParamList, 'JoinRoom'>;

export const JoinRoomScreen: React.FC<Props> = ({ navigation }) => {
  const { setAuth, nickname: storedNickname } = useAuthStore();
  const { setCurrentRoom, lastRoom, setLastRoom } = useRoomStore();

  const [roomCode, setRoomCode] = useState('');
  const [nickname, setNickname] = useState(lastRoom?.nickname || storedNickname || '');
  const [loading, setLoading] = useState(false);
  const [rejoining, setRejoining] = useState(false);
  const [isScannerVisible, setIsScannerVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Validate previous room on mount; if inactive, closed, or deleted, automatically clear the rejoin card
  useEffect(() => {
    if (lastRoom?.code) {
      roomApi
        .getRoomDetails(lastRoom.code)
        .then((res) => {
          if (!res.success || !res.data || res.data.status !== 'active') {
            console.log(`🧹 [Auto-Clear] Stale lastRoom ${lastRoom.code} is inactive. Clearing.`);
            setLastRoom(null);
          }
        })
        .catch(() => {
          console.log(`🧹 [Auto-Clear] Stale lastRoom ${lastRoom.code} is not available. Clearing.`);
          setLastRoom(null);
        });
    }
  }, [lastRoom?.code]);

  // Same device + same room puts this guest back in their existing seat (no duplicate member)
  const joinRoom = async (code: string, singerNickname: string) => {
    setError(null);
    try {
      const response = await roomApi.joinRoom({
        roomCode: code,
        nickname: singerNickname,
        deviceUuid: useAuthStore.getState().deviceUuid,
      });

      if (response.success && response.data) {
        setAuth({
          token: response.data.token,
          memberId: response.data.member.id,
          nickname: response.data.member.nickname,
          avatarColor: response.data.member.avatarColor,
          role: 'guest',
        });
        setCurrentRoom(response.data.room);
        setLastRoom({
          code: response.data.room.code,
          name: response.data.room.name,
          nickname: response.data.member.nickname,
        });

        navigation.replace('GuestRoom', { roomCode: response.data.room.code });
      }
    } catch (err: any) {
      // If room is not found, closed, or inactive, clear lastRoom immediately so the Rejoin card disappears
      setLastRoom(null);
      const msg = err?.message || (typeof err === 'string' ? err : 'Room not found or closed. Check the code on the Host screen.');
      setError(msg);
    }
  };

  const handleJoin = async () => {
    if (!roomCode.trim() || roomCode.trim().length < 4) {
      setError('Please enter a valid 6-character room code');
      return;
    }
    if (!nickname.trim()) {
      setError('Please enter your singer nickname');
      return;
    }

    setLoading(true);
    await joinRoom(roomCode.trim().toUpperCase(), nickname.trim());
    setLoading(false);
  };

  const handleRejoin = async () => {
    if (!lastRoom) return;
    setRejoining(true);
    await joinRoom(lastRoom.code, lastRoom.nickname);
    setRejoining(false);
  };

  // Called when the QR code is scanned via camera
  const handleScannedCode = async (scannedCode: string) => {
    setRoomCode(scannedCode);
    const singerName = nickname.trim() || storedNickname || 'Singer';
    setNickname(singerName);

    setLoading(true);
    await joinRoom(scannedCode, singerName);
    setLoading(false);
  };

  return (
    <View style={styles.container}>
      <HeaderBar title="Join a QueueMic Room" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.content}>
        {/* Previous Active Room Rejoin Card */}
        {lastRoom && (
          <GlassCard style={styles.rejoinCard} highlight>
            <Text style={styles.rejoinLabel}>↩ YOUR PREVIOUS ROOM</Text>
            <Text style={styles.rejoinName} numberOfLines={1}>
              {lastRoom.name || 'QueueMic Lounge'}
            </Text>
            <Text style={styles.rejoinMeta}>
              Code: <Text style={styles.rejoinCode}>{lastRoom.code}</Text> • as {lastRoom.nickname}
            </Text>
            <NeonButton
              title="⚡️ Rejoin Room →"
              onPress={handleRejoin}
              loading={rejoining}
              variant="primary"
              style={styles.btn}
            />
          </GlassCard>
        )}

        {/* Scan Camera QR Feature Card */}
        <GlassCard style={styles.qrCard} highlight>
          <View style={styles.qrIconBadge}>
            <Text style={styles.qrCameraEmoji}>📷</Text>
          </View>
          <Text style={styles.qrTitle}>Instant Camera QR Scanner</Text>
          <Text style={styles.qrDesc}>
            Point your camera at the Host's TV screen to join automatically in one tap without typing!
          </Text>
          <NeonButton
            title="⚡️ Open QR Camera Scanner"
            variant="primary"
            onPress={() => setIsScannerVisible(true)}
            style={styles.cameraBtn}
          />
        </GlassCard>

        {/* Manual 6-Digit Code Entry Card */}
        <GlassCard style={styles.card}>
          <Text style={styles.title}>Or Enter Code Manually</Text>
          <Text style={styles.subtitle}>
            Enter the 6-character code shown on the TV / Host screen.
          </Text>

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Room Code (6 Characters)</Text>
            <TextInput
              style={[styles.input, styles.codeInput]}
              value={roomCode}
              onChangeText={(t) => setRoomCode(t.toUpperCase())}
              placeholder="e.g. K7P9X2"
              placeholderTextColor={colors.textSubtle}
              maxLength={8}
              autoCapitalize="characters"
              autoCorrect={false}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Your Nickname</Text>
            <TextInput
              style={styles.input}
              value={nickname}
              onChangeText={setNickname}
              placeholder="e.g. Alex"
              placeholderTextColor={colors.textSubtle}
            />
          </View>

          <NeonButton
            title="Join QueueMic Room 🎤"
            onPress={handleJoin}
            loading={loading}
            variant="secondary"
            size="lg"
            style={styles.btn}
          />
        </GlassCard>
      </ScrollView>

      {/* Camera QR Scanner Viewfinder Modal */}
      <QRScannerModal
        visible={isScannerVisible}
        onCodeScanned={handleScannedCode}
        onClose={() => setIsScannerVisible(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 20,
    gap: 16,
  },
  rejoinCard: {
    padding: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(16, 185, 129, 0.5)',
  },
  rejoinLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: colors.success,
    letterSpacing: 1,
    marginBottom: 8,
  },
  rejoinName: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 4,
  },
  rejoinMeta: {
    fontSize: 13,
    color: colors.textMuted,
  },
  rejoinCode: {
    color: colors.secondary,
    fontWeight: '800',
  },
  qrCard: {
    padding: 20,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(139, 92, 246, 0.4)',
    backgroundColor: 'rgba(139, 92, 246, 0.08)',
  },
  qrIconBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(139, 92, 246, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  qrCameraEmoji: {
    fontSize: 26,
  },
  qrTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 6,
  },
  qrDesc: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 18,
  },
  cameraBtn: {
    width: '100%',
  },
  card: {
    padding: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 4,
    marginBottom: 18,
    lineHeight: 18,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  input: {
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderWidth: 1,
    borderColor: colors.borderLight,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  codeInput: {
    fontFamily: 'monospace',
    letterSpacing: 4,
    fontSize: 20,
    fontWeight: '800',
    color: colors.secondary,
    textAlign: 'center',
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: colors.error,
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
  },
  errorText: {
    color: colors.error,
    fontSize: 13,
    fontWeight: '600',
  },
  btn: {
    marginTop: 8,
  },
});
