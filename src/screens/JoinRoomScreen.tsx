import React, { useState, useEffect, useRef } from 'react';
import { View, TextInput, ScrollView, StyleSheet, TouchableOpacity, Platform, useWindowDimensions } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Box, Text, useTheme, AVATAR_COLORS } from '../theme';
import { HeaderBar } from '../components/common/HeaderBar';
import { GlassCard } from '../components/common/GlassCard';
import { NeonButton } from '../components/common/NeonButton';
import { AvatarBadge } from '../components/common/AvatarBadge';
import { QRScannerModal } from '../components/room/QRScannerModal';
import { useAuthStore } from '../store/useAuthStore';
import { useRoomStore } from '../store/useRoomStore';
import { roomApi } from '../api/roomApi';

type Props = NativeStackScreenProps<RootStackParamList, 'JoinRoom'>;

export const JoinRoomScreen: React.FC<Props> = ({ route, navigation }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const isTablet = windowWidth >= 768;
  const {
    setAuth,
    nickname: storedNickname,
    avatarColor: storedColor,
    setAvatarColor,
  } = useAuthStore();
  const { setCurrentRoom, lastRoom, setLastRoom } = useRoomStore();

  const codeInputRef = useRef<TextInput>(null);
  const [roomCode, setRoomCode] = useState('');
  const [selectedColor, setSelectedColor] = useState(storedColor || '#06B6D4');
  const [isCodeFocused, setIsCodeFocused] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rejoining, setRejoining] = useState(false);
  const [isScannerVisible, setIsScannerVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-fill room code if provided via navigation route params (deep link / parameter)
  useEffect(() => {
    if (route.params?.code) {
      const cleaned = route.params.code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      setRoomCode(cleaned);
    }
  }, [route.params?.code]);

  // Validate previous room on mount; only clear if the server explicitly confirms it no longer exists (404) or is closed
  useEffect(() => {
    if (lastRoom?.code) {
      roomApi
        .getRoomDetails(lastRoom.code)
        .then((res) => {
          if (res.success && res.data && res.data.status !== 'active') {
            console.log(`🧹 [Auto-Clear] Stale lastRoom ${lastRoom.code} is inactive. Clearing.`);
            setLastRoom(null);
          }
        })
        .catch((err: any) => {
          if (
            err?.status === 404 ||
            err?.code === 'ROOM_NOT_FOUND' ||
            err?.message?.includes('not found') ||
            err?.message?.includes('closed')
          ) {
            console.log(`🧹 [Auto-Clear] Stale lastRoom ${lastRoom.code} is closed or deleted. Clearing.`);
            setLastRoom(null);
          }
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
          avatarColor: selectedColor,
          role: 'guest',
        });
        setAvatarColor(selectedColor);
        setCurrentRoom(response.data.room);
        setLastRoom({
          code: response.data.room.code,
          name: response.data.room.name,
          nickname: response.data.member.nickname,
        });

        navigation.replace('GuestRoom', { roomCode: response.data.room.code });
      }
    } catch (err: any) {
      if (lastRoom?.code === code && (err?.status === 404 || err?.code === 'ROOM_NOT_FOUND')) {
        setLastRoom(null);
      }
      const msg =
        err?.message ||
        (typeof err === 'string'
          ? err
          : 'Room not found or closed. Check the code on the Host screen.');
      setError(msg);
    }
  };

  const handleJoin = async () => {
    if (roomCode.trim().length !== 6) {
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
    setError(null);
    try {
      await joinRoom(lastRoom.code, (lastRoom.nickname || storedNickname || 'Singer').trim());
    } finally {
      setRejoining(false);
    }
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
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 36, 40) },
          isTablet && styles.scrollContentTablet,
        ]}
      >
        {/* Previous Active Room Rejoin Card matching Web Mobile View */}
        {lastRoom && (
          <View style={styles.rejoinCard}>
            <View style={styles.rejoinTopRow}>
              <View style={styles.rejoinBadge}>
                <View style={styles.rejoinPulseDot} />
                <Text style={styles.rejoinBadgeText}>PREVIOUS ACTIVE ROOM</Text>
              </View>
              {lastRoom.nickname ? (
                <Text style={styles.rejoinSingerText}>
                  🎤 {lastRoom.nickname}
                </Text>
              ) : null}
            </View>

            <View style={styles.rejoinBodyRow}>
              <View style={styles.rejoinInfo}>
                <Text style={styles.rejoinRoomName} numberOfLines={1}>
                  {lastRoom.name || 'QueueMic Lounge'}
                </Text>
                <Text style={styles.rejoinRoomCode}>{lastRoom.code}</Text>
              </View>

              <TouchableOpacity
                onPress={handleRejoin}
                disabled={rejoining}
                activeOpacity={0.8}
                style={styles.rejoinBtn}
              >
                <Text style={styles.rejoinBtnText}>
                  {rejoining ? 'Joining...' : '⚡️ Rejoin Room'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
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

          {/* Singer Profile Badge with Live Selected Avatar Color Preview */}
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
            <AvatarBadge
              name={storedNickname || 'Singer'}
              color={selectedColor}
              size={40}
            />
            <Box flex={1}>
              <Text variant="caption" color="textSubtle">
                Joining As
              </Text>
              <Text variant="bodyBold" color="text">
                {storedNickname || 'Singer'}
              </Text>
            </Box>
          </Box>

          {/* Avatar Color Picker Chips (8-color palette) */}
          <Box marginBottom="l">
            <Text variant="bodyBold" marginBottom="s">
              Pick Your Avatar Color
            </Text>
            <Box flexDirection="row" flexWrap="wrap" gap="s">
              {AVATAR_COLORS.map((color) => {
                const isSelected = selectedColor === color;
                return (
                  <TouchableOpacity
                    key={color}
                    onPress={() => setSelectedColor(color)}
                    activeOpacity={0.8}
                    style={[
                      styles.colorChip,
                      { backgroundColor: color },
                      isSelected && styles.colorChipSelected,
                    ]}
                  >
                    {isSelected && (
                      <Box
                        width={8}
                        height={8}
                        borderRadius="full"
                        backgroundColor="white"
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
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
              noShadow
              onPress={() => setIsScannerVisible(true)}
              style={styles.qrScannerBtn}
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
  scrollContentTablet: {
    maxWidth: 620,
    width: '100%',
    alignSelf: 'center',
  },
  fullWidth: {
    width: '100%',
  },
  qrScannerBtn: {
    width: '100%',
    shadowOpacity: 0,
    elevation: 0,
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
  colorChip: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorChipSelected: {
    borderColor: '#FFFFFF',
    transform: [{ scale: 1.15 }],
  },
  rejoinCard: {
    backgroundColor: '#111222',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.35)',
    padding: 16,
    marginBottom: 16,
  },
  rejoinTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  rejoinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rejoinPulseDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  rejoinBadgeText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#10B981',
    letterSpacing: 0.6,
  },
  rejoinSingerText: {
    fontSize: 11,
    color: '#94A3B8',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontWeight: '700',
  },
  rejoinBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rejoinInfo: {
    flex: 1,
    minWidth: 0,
  },
  rejoinRoomName: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  rejoinRoomCode: {
    fontSize: 13,
    fontWeight: '800',
    color: '#06B6D4',
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    letterSpacing: 0.8,
  },
  rejoinBtn: {
    backgroundColor: '#06B6D4',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejoinBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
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
