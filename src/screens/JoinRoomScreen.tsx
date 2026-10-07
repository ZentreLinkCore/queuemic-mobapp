import React, { useState, useEffect, useRef } from 'react';
import { TextInput, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Box, Text, useTheme } from '../theme';
import { HeaderBar } from '../components/common/HeaderBar';
import { GlassCard } from '../components/common/GlassCard';
import { NeonButton } from '../components/common/NeonButton';
import { AvatarBadge } from '../components/common/AvatarBadge';
import { QRScannerModal } from '../components/room/QRScannerModal';
import { useAuthStore } from '../store/useAuthStore';
import { useRoomStore } from '../store/useRoomStore';
import { roomApi } from '../api/roomApi';

type Props = NativeStackScreenProps<RootStackParamList, 'JoinRoom'>;

export const JoinRoomScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { setAuth, nickname: storedNickname, avatarColor } = useAuthStore();
  const { setCurrentRoom, lastRoom, setLastRoom } = useRoomStore();

  const codeInputRef = useRef<TextInput>(null);
  const [roomCode, setRoomCode] = useState('');
  const [isCodeFocused, setIsCodeFocused] = useState(false);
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

    setLoading(true);
    await joinRoom(roomCode.trim().toUpperCase(), (storedNickname || 'Singer').trim());
    setLoading(false);
  };

  const handleRejoin = async () => {
    if (!lastRoom) return;
    setRejoining(true);
    await joinRoom(lastRoom.code, lastRoom.nickname || storedNickname || 'Singer');
    setRejoining(false);
  };

  const handleScannedCode = async (scannedCode: string) => {
    setRoomCode(scannedCode);
    const singerName = (storedNickname || 'Singer').trim();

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

        {/* 1. Manual 6-Digit Code Entry Card (Top) */}
        <GlassCard highlight accentColor="secondary" padding="xl" marginBottom="l">
          <Text variant="h3" marginBottom="xxs">
            Enter Room Code
          </Text>
          <Text variant="bodyMuted" marginBottom="l">
            Enter the 6-character code shown on the TV / Host screen.
          </Text>

          {error && (
            <Box
              flexDirection="row"
              alignItems="center"
              justifyContent="space-between"
              backgroundColor="dangerGlow"
              borderWidth={1}
              borderColor="danger"
              padding="m"
              borderRadius="m"
              marginBottom="m"
            >
              <Text variant="captionBold" color="dangerLight" flex={1} marginRight="s">
                ⚠️ {error}
              </Text>
              <TouchableOpacity
                onPress={() => setError(null)}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                activeOpacity={0.7}
                style={styles.dismissErrorBtn}
              >
                <Text variant="captionBold" color="dangerLight" fontSize={14}>
                  ✕
                </Text>
              </TouchableOpacity>
            </Box>
          )}

          {/* Singer Profile Badge */}
          <Box
            flexDirection="row"
            alignItems="center"
            backgroundColor="surfaceElevated"
            borderWidth={1}
            borderColor="secondaryGlow"
            borderRadius="l"
            padding="m"
            marginBottom="l"
            gap="s"
          >
            <AvatarBadge name={storedNickname || 'Singer'} color={avatarColor || '#06B6D4'} size={40} />
            <Box flex={1}>
              <Text variant="caption" color="textSubtle">
                Joining As
              </Text>
              <Text variant="bodyBold" color="text">
                {storedNickname || 'Singer'}
              </Text>
            </Box>
          </Box>

          <Box marginBottom="l">
            <Box flexDirection="row" justifyContent="space-between" alignItems="center" marginBottom="s">
              <Text variant="bodyBold">Room Code</Text>
              {roomCode.length > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    setRoomCode('');
                    if (error) setError(null);
                  }}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  activeOpacity={0.7}
                  style={styles.clearCodeBadge}
                >
                  <Text color="textMuted" fontSize={12} fontWeight="700">
                    ✕ Clear Code
                  </Text>
                </TouchableOpacity>
              )}
            </Box>

            {/* 6-Slot Interactive Code Input */}
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => codeInputRef.current?.focus()}
              style={styles.slotsContainer}
            >
              {[0, 1, 2, 3, 4, 5].map((index) => {
                const char = roomCode[index] || '';
                const isCurrent = isCodeFocused && index === roomCode.length;
                const isFilled = Boolean(char);

                return (
                  <Box
                    key={index}
                    style={[
                      styles.slotBox,
                      {
                        borderColor: isCurrent
                          ? theme.colors.secondary
                          : isFilled
                          ? theme.colors.secondaryGlow
                          : error
                          ? theme.colors.danger
                          : theme.colors.surfaceBorderLight,
                        backgroundColor: isCurrent
                          ? 'rgba(6, 182, 212, 0.12)'
                          : isFilled
                          ? 'rgba(6, 182, 212, 0.05)'
                          : 'rgba(255, 255, 255, 0.04)',
                      },
                    ]}
                  >
                    {isFilled ? (
                      <Text
                        variant="h3"
                        color="secondary"
                        fontWeight="800"
                        style={styles.slotText}
                      >
                        {char}
                      </Text>
                    ) : isCurrent ? (
                      <Box style={styles.blinkingCursor}>
                        <Text color="secondary" fontSize={22} fontWeight="300">
                          |
                        </Text>
                      </Box>
                    ) : (
                      <Text color="textSubtle" fontSize={16} fontWeight="700">
                        •
                      </Text>
                    )}
                  </Box>
                );
              })}

              {/* Invisible overlaid TextInput capturing native typing & focus */}
              <TextInput
                ref={codeInputRef}
                style={styles.hiddenInput}
                value={roomCode}
                onFocus={() => setIsCodeFocused(true)}
                onBlur={() => setIsCodeFocused(false)}
                onChangeText={(t) => {
                  const cleaned = t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
                  setRoomCode(cleaned);
                  if (error) setError(null);
                }}
                maxLength={6}
                autoCapitalize="characters"
                autoCorrect={false}
                keyboardType="default"
                caretHidden={true}
              />
            </TouchableOpacity>
          </Box>

          <NeonButton
            title="Join QueueMic Room 🎤"
            onPress={handleJoin}
            loading={loading}
            variant="secondary"
            size="lg"
          />
        </GlassCard>

        {/* 2. Scan Camera QR Feature Card (Bottom) */}
        <GlassCard padding="xl" marginBottom="xl">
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
              Or Scan TV QR Code
            </Text>
            <Text variant="bodyMuted" textAlign="center" marginBottom="l" paddingHorizontal="m">
              Point your camera at the Host's TV screen to join automatically in one tap without typing.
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
  dismissErrorBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderRadius: 8,
  },
  clearCodeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 8,
  },
  slotsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    position: 'relative',
    marginVertical: 4,
  },
  slotBox: {
    flex: 1,
    height: 56,
    marginHorizontal: 3,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotText: {
    textAlign: 'center',
    includeFontPadding: false,
  },
  blinkingCursor: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  hiddenInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.01,
    color: 'transparent',
  },
});
