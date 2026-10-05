import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { HeaderBar } from '../components/common/HeaderBar';
import { GlassCard } from '../components/common/GlassCard';
import { NeonButton } from '../components/common/NeonButton';
import { useAuthStore } from '../store/useAuthStore';
import { useRoomStore } from '../store/useRoomStore';
import { roomApi } from '../api/roomApi';

type Props = NativeStackScreenProps<RootStackParamList, 'JoinRoom'>;

export const JoinRoomScreen: React.FC<Props> = ({ navigation }) => {
  const [roomCode, setRoomCode] = useState('K7P9X2');
  const [nickname, setNickname] = useState('Maria');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { setAuth } = useAuthStore();
  const { setCurrentRoom } = useRoomStore();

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
    setError(null);

    try {
      const response = await roomApi.joinRoom({
        roomCode: roomCode.trim().toUpperCase(),
        nickname: nickname.trim(),
        deviceUuid: 'device-guest-123',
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

        navigation.replace('GuestRoom', { roomCode: response.data.room.code });
      }
    } catch (err: any) {
      const msg = err?.message || (typeof err === 'string' ? err : 'Room not found or closed. Check the code on the Host screen.');
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <HeaderBar title="Join a Party Room" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.content}>
        <GlassCard style={styles.card}>
          <Text style={styles.title}>Enter Room Details</Text>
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
              placeholder="e.g. Maria"
              placeholderTextColor={colors.textSubtle}
            />
          </View>

          <NeonButton
            title="Join Party Room 🎤"
            onPress={handleJoin}
            loading={loading}
            variant="secondary"
            size="lg"
            style={styles.btn}
          />
        </GlassCard>

        {/* Scan Camera QR Mock Feature */}
        <GlassCard style={styles.qrCard}>
          <Text style={styles.qrTitle}>📷 Scan TV QR Code</Text>
          <Text style={styles.qrDesc}>
            Point your camera at the Host's TV screen to join automatically in one tap.
          </Text>
          <NeonButton
            title="Open QR Camera Scanner"
            variant="ghost"
            onPress={handleJoin}
            style={styles.cameraBtn}
          />
        </GlassCard>
      </ScrollView>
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
  card: {
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 4,
    marginBottom: 20,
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
  qrCard: {
    padding: 18,
    alignItems: 'center',
  },
  qrTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 6,
  },
  qrDesc: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: 14,
    lineHeight: 17,
  },
  cameraBtn: {
    width: '100%',
  },
});
