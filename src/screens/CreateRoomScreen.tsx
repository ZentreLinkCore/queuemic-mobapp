import React, { useState, useEffect } from 'react';
import {
  TextInput,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Box, Text, useTheme, AVATAR_COLORS } from '../theme';
import { HeaderBar } from '../components/common/HeaderBar';
import { GlassCard } from '../components/common/GlassCard';
import { NeonButton } from '../components/common/NeonButton';
import { AvatarBadge } from '../components/common/AvatarBadge';
import { useAuthStore } from '../store/useAuthStore';
import { useRoomStore } from '../store/useRoomStore';
import { roomApi } from '../api/roomApi';
import type { Room } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'CreateRoom'>;

export const CreateRoomScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const isTablet = windowWidth >= 768;
  const {
    role,
    setRole,
    setAuth,
    nickname: storedNickname,
    avatarColor: storedColor,
    setAvatarColor,
  } = useAuthStore();
  const { currentRoom, lastRoom, setCurrentRoom, leaveRoom, setLastRoom } = useRoomStore();

  const [roomName, setRoomName] = useState('');
  const [selectedColor, setSelectedColor] = useState(storedColor || '#8B5CF6');
  const [activeHostedRoom, setActiveHostedRoom] = useState<Room | null>(null);
  const [loading, setLoading] = useState(false);
  const [closing, setClosing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Validate if current device is already hosting an active room on the server
  useEffect(() => {
    let isMounted = true;
    const codeToCheck = currentRoom?.code || (role === 'host' ? lastRoom?.code : null);

    if (codeToCheck && role === 'host') {
      roomApi
        .getRoomDetails(codeToCheck)
        .then((res) => {
          if (!isMounted) return;
          if (res.success && res.data && res.data.status === 'active') {
            setActiveHostedRoom(res.data);
          } else {
            leaveRoom();
            setLastRoom(null);
            setRole('guest');
            setActiveHostedRoom(null);
          }
        })
        .catch(() => {
          if (!isMounted) return;
          leaveRoom();
          setLastRoom(null);
          setRole('guest');
          setActiveHostedRoom(null);
        });
    } else {
      setActiveHostedRoom(null);
    }

    return () => {
      isMounted = false;
    };
  }, [currentRoom?.code, lastRoom?.code, role, leaveRoom, setLastRoom, setRole]);

  const handleReenterActiveRoom = () => {
    if (!activeHostedRoom) return;
    navigation.replace('HostPlayer', { roomCode: activeHostedRoom.code });
  };

  const handleCloseActiveRoom = () => {
    if (!activeHostedRoom) return;

    const performClose = async () => {
      setClosing(true);
      setError(null);
      try {
        await roomApi.closeRoom(activeHostedRoom.code);
      } catch (err: any) {
        console.warn('Close room API call error (clearing local state):', err);
      } finally {
        leaveRoom();
        setLastRoom(null);
        setRole('guest');
        setActiveHostedRoom(null);
        setClosing(false);
      }
    };

    const confirmMsg = `Are you sure you want to end and close "${activeHostedRoom.name || activeHostedRoom.code}"? This will end the party session for all connected singers.`;

    if (Platform.OS === 'web') {
      if (window.confirm(confirmMsg)) {
        performClose();
      }
    } else {
      Alert.alert(
        'End Active Room?',
        confirmMsg,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'End Room', style: 'destructive', onPress: performClose },
        ]
      );
    }
  };

  const handleCreate = async () => {
    const hostNickname = (storedNickname || 'Host').trim();
    const finalRoomName = roomName.trim() || `${hostNickname}'s Lounge`;

    setLoading(true);
    setError(null);

    try {
      const response = await roomApi.createRoom({
        roomName: finalRoomName,
        nickname: hostNickname,
        deviceUuid: useAuthStore.getState().deviceUuid,
      });

      if (response.success && response.data) {
        setAuth({
          token: response.data.token,
          memberId: response.data.member.id,
          nickname: response.data.member.nickname,
          avatarColor: selectedColor,
          role: 'host',
        });
        setAvatarColor(selectedColor);
        setCurrentRoom(response.data.room);
        setLastRoom({
          code: response.data.room.code,
          name: response.data.room.name,
          nickname: response.data.member.nickname,
        });

        // Host lands directly on Host Player TV mode
        navigation.replace('HostPlayer', { roomCode: response.data.room.code });
      }
    } catch (err: any) {
      const msg =
        err?.message ||
        (typeof err === 'string'
          ? err
          : 'Failed to create room. Please check backend connection.');
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box flex={1} backgroundColor="mainBackground">
      <HeaderBar title="Host a Party Room" onBack={() => navigation.goBack()} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 36, 40) },
          isTablet && styles.scrollContentTablet,
        ]}
      >
        {/* Active Room Collision Pre-check Banner */}
        {activeHostedRoom && (
          <Box marginBottom="l">
            <GlassCard highlight accentColor="accent" padding="l">
              <Box
                flexDirection="row"
                alignItems="center"
                justifyContent="space-between"
                marginBottom="s"
              >
                <Box flexDirection="row" alignItems="center">
                  <Box
                    width={8}
                    height={8}
                    borderRadius="full"
                    backgroundColor="accent"
                    marginRight="s"
                  />
                  <Text variant="badge" color="accent">
                    ACTIVE ROOM DETECTED
                  </Text>
                </Box>
                <TouchableOpacity
                  onPress={handleCloseActiveRoom}
                  activeOpacity={0.7}
                  disabled={closing}
                >
                  <Box
                    backgroundColor="dangerGlow"
                    paddingHorizontal="s"
                    paddingVertical="xxs"
                    borderRadius="s"
                    borderWidth={1}
                    borderColor="danger"
                  >
                    <Text variant="captionBold" color="dangerLight">
                      {closing ? 'Ending...' : '✕ End Room'}
                    </Text>
                  </Box>
                </TouchableOpacity>
              </Box>

              <Text variant="h3" marginBottom="xxs">
                {activeHostedRoom.name || 'QueueMic Lounge'}
              </Text>
              <Text variant="caption" color="textMuted" marginBottom="m">
                Room Code:{' '}
                <Text color="secondary" fontWeight="700">
                  {activeHostedRoom.code}
                </Text>{' '}
                • You already have an active hosted room. Re-enter to resume TV playback, or end it to create a new one.
              </Text>

              <NeonButton
                title="⚡️ Re-enter Active Room"
                onPress={handleReenterActiveRoom}
                variant="accent"
                size="md"
              />
            </GlassCard>
          </Box>
        )}

        <GlassCard highlight accentColor="primary" padding="xl">
          <Text variant="h2" marginBottom="xxs">
            Room Setup
          </Text>
          <Text variant="bodyMuted" marginBottom="l">
            Configure your party room and start queuing music.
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

          {/* Host Profile Info with Live Color Preview */}
          <Box
            flexDirection="row"
            alignItems="center"
            backgroundColor="surfaceElevated"
            borderWidth={1}
            borderColor="primaryGlow"
            borderRadius="l"
            padding="m"
            marginBottom="l"
            gap="s"
          >
            <AvatarBadge
              name={storedNickname || 'Host'}
              color={selectedColor}
              size={40}
              role="host"
            />
            <Box flex={1}>
              <Text variant="caption" color="textSubtle">
                Hosting As
              </Text>
              <Text variant="bodyBold" color="text">
                {storedNickname || 'Host'}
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
            <Text variant="bodyBold" marginBottom="s">
              QueueMic Room Name
            </Text>
            <TextInput
              style={[
                styles.input,
                {
                  color: theme.colors.text,
                  borderColor: theme.colors.surfaceBorderLight,
                },
              ]}
              value={roomName}
              onChangeText={setRoomName}
              maxLength={50}
              placeholder={`e.g. ${storedNickname || 'Friday Night'} Lounge`}
              placeholderTextColor={theme.colors.textSubtle}
            />
          </Box>

          <Box
            flexDirection="row"
            alignItems="flex-start"
            backgroundColor="surfaceElevated"
            borderWidth={1}
            borderColor="primaryGlow"
            borderRadius="l"
            padding="m"
            marginBottom="xl"
          >
            <Text fontSize={20} marginRight="s">
              👑
            </Text>
            <Text variant="caption" color="textMuted" flex={1} lineHeight={18}>
              As the Host, this device connects to the TV / sound system and controls live video
              lyrics, queue order, and playback controls.
            </Text>
          </Box>

          <NeonButton
            title="Launch QueueMic Room 🚀"
            onPress={handleCreate}
            loading={loading}
            size="lg"
            variant="primary"
          />
        </GlassCard>
      </ScrollView>
    </Box>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    padding: 20,
    paddingTop: 24,
  },
  scrollContentTablet: {
    maxWidth: 620,
    width: '100%',
    alignSelf: 'center',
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
  dismissErrorBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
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
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 4,
    elevation: 4,
  },
});
