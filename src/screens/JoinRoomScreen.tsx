import React, { useState, useEffect } from 'react';
import { TextInput, ScrollView, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Box, Text, useTheme } from '../theme';
import { HeaderBar } from '../components/common/HeaderBar';
import { GlassCard } from '../components/common/GlassCard';
import { NeonButton } from '../components/common/NeonButton';
import { QRScannerModal } from '../components/room/QRScannerModal';
import { useAuthStore } from '../store/useAuthStore';
import { useRoomStore } from '../store/useRoomStore';
import { roomApi } from '../api/roomApi';

type Props = NativeStackScreenProps<RootStackParamList, 'JoinRoom'>;

export const JoinRoomScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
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
      setLastRoom(null);
      const msg =
        err?.message ||
        (typeof err === 'string'
          ? err
          : 'Room not found or closed. Check the code on the Host screen.');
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

  const handleScannedCode = async (scannedCode: string) => {
    setRoomCode(scannedCode);
    const singerName = nickname.trim() || storedNickname || 'Singer';
    setNickname(singerName);

    setLoading(true);
    await joinRoom(scannedCode, singerName);
    setLoading(false);
  };

  return (
    <Box flex={1} backgroundColor="mainBackground">
      <HeaderBar title="Join a QueueMic Room" onBack={() => navigation.goBack()} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 36, 40) },
        ]}
      >
        {/* Previous Active Room Rejoin Card */}
        {lastRoom && (
          <GlassCard highlight accentColor="success" padding="l" marginBottom="l">
            <Text variant="badge" color="success" marginBottom="xs">
              ↩ YOUR PREVIOUS ROOM
            </Text>
            <Text variant="h3" numberOfLines={1} marginBottom="xxs">
              {lastRoom.name || 'QueueMic Lounge'}
            </Text>
            <Text variant="bodyMuted" marginBottom="m">
              Code:{' '}
              <Text color="secondary" fontWeight="800">
                {lastRoom.code}
              </Text>{' '}
              • as {lastRoom.nickname}
            </Text>
            <NeonButton
              title="⚡️ Rejoin Room →"
              onPress={handleRejoin}
              loading={rejoining}
              variant="primary"
              size="md"
            />
          </GlassCard>
        )}

        {/* Scan Camera QR Feature Card */}
        <GlassCard highlight accentColor="primary" padding="xl" marginBottom="l">
          <Box alignItems="center">
            <Box
              width={56}
              height={56}
              borderRadius="round"
              backgroundColor="surfaceHighlight"
              borderWidth={1}
              borderColor="primary"
              alignItems="center"
              justifyContent="center"
              marginBottom="s"
            >
              <Text fontSize={26}>📷</Text>
            </Box>
            <Text variant="h3" marginBottom="xs" textAlign="center">
              Instant Camera QR Scanner
            </Text>
            <Text variant="bodyMuted" textAlign="center" marginBottom="l" paddingHorizontal="m">
              Point your camera at the Host's TV screen to join automatically in one tap without typing!
            </Text>
            <NeonButton
              title="⚡️ Open QR Camera Scanner"
              variant="primary"
              size="md"
              onPress={() => setIsScannerVisible(true)}
              style={styles.fullWidth}
            />
          </Box>
        </GlassCard>

        {/* Manual 6-Digit Code Entry Card */}
        <GlassCard padding="xl" marginBottom="xl">
          <Text variant="h3" marginBottom="xxs">
            Or Enter Code Manually
          </Text>
          <Text variant="bodyMuted" marginBottom="l">
            Enter the 6-character code shown on the TV / Host screen.
          </Text>

          {error && (
            <Box
              backgroundColor="dangerGlow"
              borderWidth={1}
              borderColor="danger"
              padding="m"
              borderRadius="m"
              marginBottom="m"
            >
              <Text variant="captionBold" color="dangerLight">
                {error}
              </Text>
            </Box>
          )}

          <Box marginBottom="m">
            <Text variant="bodyBold" marginBottom="s">
              Room Code (6 Characters)
            </Text>
            <TextInput
              style={[
                styles.input,
                styles.codeInput,
                {
                  color: theme.colors.secondary,
                  borderColor: theme.colors.surfaceBorderLight,
                },
              ]}
              value={roomCode}
              onChangeText={(t) => setRoomCode(t.toUpperCase())}
              placeholder="e.g. K7P9X2"
              placeholderTextColor={theme.colors.textSubtle}
              maxLength={8}
              autoCapitalize="characters"
              autoCorrect={false}
            />
          </Box>

          <Box marginBottom="l">
            <Text variant="bodyBold" marginBottom="s">
              Your Singer Nickname
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  color: theme.colors.text,
                  borderColor: theme.colors.surfaceBorderLight,
                },
              ]}
              value={nickname}
              onChangeText={setNickname}
              placeholder="e.g. Alex"
              placeholderTextColor={theme.colors.textSubtle}
            />
          </Box>

          <NeonButton
            title="Join QueueMic Room 🎤"
            onPress={handleJoin}
            loading={loading}
            variant="secondary"
            size="lg"
          />
        </GlassCard>
      </ScrollView>

      {/* Camera QR Scanner Viewfinder Modal */}
      <QRScannerModal
        visible={isScannerVisible}
        onCodeScanned={handleScannedCode}
        onClose={() => setIsScannerVisible(false)}
      />
    </Box>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    padding: 20,
    paddingTop: 20,
  },
  fullWidth: {
    width: '100%',
  },
  input: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontWeight: '600',
  },
  codeInput: {
    fontFamily: 'monospace',
    letterSpacing: 4,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
});
