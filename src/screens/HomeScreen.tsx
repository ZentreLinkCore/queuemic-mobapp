import React, { useEffect, useState } from 'react';
import { TouchableOpacity, ScrollView, Alert, Platform, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Mic } from 'lucide-react-native';
import { Box, Text, useTheme } from '../theme';
import { GlassCard } from '../components/common/GlassCard';
import { NeonButton } from '../components/common/NeonButton';
import { AvatarBadge } from '../components/common/AvatarBadge';
import { NicknameModal } from '../components/common/NicknameModal';
import { roomApi } from '../api/roomApi';
import { useAuthStore } from '../store/useAuthStore';
import { useRoomStore } from '../store/useRoomStore';

type Props = NativeStackScreenProps<RootStackParamList, 'Home'>;

export const HomeScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { currentRoom, leaveRoom } = useRoomStore();
  const { role, clearAuth, nickname, avatarColor } = useAuthStore();

  const [isNicknameModalVisible, setIsNicknameModalVisible] = useState(false);
  const [pendingAction, setPendingAction] = useState<'CreateRoom' | 'JoinRoom' | null>(null);

  // Prompt nickname modal automatically on app open if no nickname has been configured yet
  useEffect(() => {
    if (!nickname || !nickname.trim()) {
      setIsNicknameModalVisible(true);
    }
  }, [nickname]);

  // Verify whether the cached active room still exists and is active in the backend
  useEffect(() => {
    if (currentRoom?.code) {
      roomApi
        .getRoomDetails(currentRoom.code)
        .then((res) => {
          if (!res.success || !res.data || res.data.status !== 'active') {
            console.log(`🧹 [Auto-Clear] Stale room ${currentRoom.code} is inactive. Clearing banner.`);
            leaveRoom();
            clearAuth();
          }
        })
        .catch(() => {
          console.log(`🧹 [Auto-Clear] Stale room ${currentRoom.code} no longer exists. Clearing banner.`);
          leaveRoom();
          clearAuth();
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

  const handleHostPress = () => {
    if (!nickname || !nickname.trim()) {
      setPendingAction('CreateRoom');
      setIsNicknameModalVisible(true);
      return;
    }
    navigation.navigate('CreateRoom');
  };

  const handleJoinPress = () => {
    if (!nickname || !nickname.trim()) {
      setPendingAction('JoinRoom');
      setIsNicknameModalVisible(true);
      return;
    }
    navigation.navigate('JoinRoom');
  };

  const handleNicknameSuccess = () => {
    setIsNicknameModalVisible(false);
    if (pendingAction) {
      const action = pendingAction;
      setPendingAction(null);
      navigation.navigate(action);
    }
  };

  return (
    <Box flex={1} backgroundColor="mainBackground">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top + 16, 36),
            paddingBottom: Math.max(insets.bottom + 36, 48),
          },
        ]}
      >
        {/* Top Header Hero */}
        <Box alignItems="center" marginBottom="l" marginTop="xs">
          <Box
            width={72}
            height={72}
            borderRadius="round"
            backgroundColor="primaryGlow"
            borderWidth={1.5}
            borderColor="primary"
            alignItems="center"
            justifyContent="center"
            marginBottom="m"
            style={styles.logoShadow}
          >
            <Text
              style={{
                fontSize: 30,
                lineHeight: 38,
                textAlign: 'center',
                textAlignVertical: 'center',
                includeFontPadding: false,
              }}
            >
              🎤
            </Text>
          </Box>
          <Text variant="h1" letterSpacing={1.5} textAlign="center">
            QueueMic
          </Text>
          <Text
            variant="bodyMuted"
            textAlign="center"
            marginTop="xs"
            paddingHorizontal="l"
          >
            No passwords. No login. One host screen on the TV, everyone queues from their phone.
          </Text>
        </Box>

        {/* Singer Profile Badge */}
        {nickname ? (
          <Box
            flexDirection="row"
            alignItems="center"
            justifyContent="space-between"
            backgroundColor="surfaceElevated"
            borderWidth={1}
            borderColor="surfaceBorderLight"
            borderRadius="l"
            paddingVertical="s"
            paddingHorizontal="m"
            marginBottom="l"
          >
            <Box flexDirection="row" alignItems="center" gap="s">
              <AvatarBadge name={nickname} color={avatarColor || '#8B5CF6'} size={38} />
              <Box>
                <Text variant="caption" color="textSubtle">
                  Current Singer Profile
                </Text>
                <Text variant="bodyBold" color="text">
                  {nickname}
                </Text>
              </Box>
            </Box>
            <TouchableOpacity
              onPress={() => setIsNicknameModalVisible(true)}
              activeOpacity={0.7}
              style={styles.editBadge}
            >
              <Text variant="captionBold" color="primaryLight">
                ✏️ Change
              </Text>
            </TouchableOpacity>
          </Box>
        ) : null}

        {/* Active Session Quick-Resume Banner */}
        {currentRoom && (
          <Box marginBottom="xl">
            <GlassCard highlight accentColor="success" padding="l">
              <Box
                flexDirection="row"
                alignItems="center"
                justifyContent="space-between"
                marginBottom="m"
              >
                <Box flexDirection="row" alignItems="center">
                  <Box
                    width={10}
                    height={10}
                    borderRadius="full"
                    backgroundColor="success"
                    marginRight="s"
                  />
                  <Text variant="badge" color="success">
                    ACTIVE ROOM DETECTED
                  </Text>
                </Box>
                <TouchableOpacity onPress={handleDismissRoom} activeOpacity={0.7}>
                  <Box
                    backgroundColor="dangerGlow"
                    paddingHorizontal="s"
                    paddingVertical="xxs"
                    borderRadius="s"
                    borderWidth={1}
                    borderColor="danger"
                  >
                    <Text variant="captionBold" color="dangerLight">
                      ✕ Leave
                    </Text>
                  </Box>
                </TouchableOpacity>
              </Box>

              <Text variant="h2" marginBottom="xxs">
                {currentRoom.name || 'QueueMic Lounge'}
              </Text>
              <Text variant="bodyMuted" marginBottom="l">
                Room Code:{' '}
                <Text color="secondary" fontWeight="800">
                  {currentRoom.code}
                </Text>{' '}
                ({role.toUpperCase()})
              </Text>

              <NeonButton
                title="⚡️ Return to Active Room →"
                onPress={handleResumeRoom}
                variant="primary"
                size="md"
              />
            </GlassCard>
          </Box>
        )}

        {/* Main Mode Selection Cards */}
        <Box gap="l" marginBottom="xl">
          {/* Host Mode Card */}
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={handleHostPress}
          >
            <GlassCard highlight accentColor="primary" padding="xl">
              <Box
                flexDirection="row"
                justifyContent="space-between"
                alignItems="center"
                marginBottom="m"
              >
                <Box
                  width={48}
                  height={48}
                  borderRadius="l"
                  backgroundColor="primaryGlow"
                  borderWidth={1}
                  borderColor="primary"
                  alignItems="center"
                  justifyContent="center"
                >
                  <Text fontSize={24}>👑</Text>
                </Box>
                <Box
                  backgroundColor="primaryGlow"
                  borderWidth={1}
                  borderColor="primary"
                  paddingHorizontal="s"
                  paddingVertical="xxs"
                  borderRadius="m"
                >
                  <Text variant="badge" color="primaryLight">
                    TV / SOUND HOST
                  </Text>
                </Box>
              </Box>

              <Text variant="h2" marginBottom="xs">
                Host a Room
              </Text>
              <Text variant="bodyMuted" marginBottom="l">
                Connect this device to the TV or Bluetooth speaker. Control playback and video lyrics.
              </Text>

              <NeonButton
                title="Create QueueMic Room →"
                onPress={handleHostPress}
                variant="primary"
                size="md"
              />
            </GlassCard>
          </TouchableOpacity>

          {/* Guest Mode Card */}
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={handleJoinPress}
          >
            <GlassCard highlight accentColor="secondary" padding="xl">
              <Box
                flexDirection="row"
                justifyContent="space-between"
                alignItems="center"
                marginBottom="m"
              >
                <Box
                  width={48}
                  height={48}
                  borderRadius="l"
                  backgroundColor="secondaryGlow"
                  borderWidth={1}
                  borderColor="secondary"
                  alignItems="center"
                  justifyContent="center"
                >
                  <Text fontSize={24}>📱</Text>
                </Box>
                <Box
                  backgroundColor="secondaryGlow"
                  borderWidth={1}
                  borderColor="secondary"
                  paddingHorizontal="s"
                  paddingVertical="xxs"
                  borderRadius="m"
                >
                  <Text variant="badge" color="secondary">
                    GUEST SINGER
                  </Text>
                </Box>
              </Box>

              <Text variant="h2" marginBottom="xs">
                Join a Room
              </Text>
              <Text variant="bodyMuted" marginBottom="l">
                Scan the Host's TV QR code or enter a 6-digit room code to search and queue songs.
              </Text>

              <NeonButton
                title="Enter Room Code →"
                onPress={handleJoinPress}
                variant="secondary"
                size="md"
              />
            </GlassCard>
          </TouchableOpacity>
        </Box>

        {/* Quick Tips */}
        <GlassCard padding="l" marginBottom="l">
          <Text variant="bodyBold" color="accent" marginBottom="xs">
            💡 How it works
          </Text>
          <Text variant="caption" color="textMuted" lineHeight={20}>
            1. Host creates room and opens Player mode on the TV.{'\n'}
            2. Friends scan the QR code to join from their phones.{'\n'}
            3. Search any song, pick your nickname, and hit queue!
          </Text>
        </GlassCard>

        {/* Brand Footer */}
        <Box alignItems="center" justifyContent="center" paddingVertical="l">
          <Text variant="badge" color="textSubtle" letterSpacing={2}>
            POWERED BY ZENTRELINK CORE
          </Text>
        </Box>
      </ScrollView>

      {/* Mandatory / Interactive Nickname Setup Modal */}
      <NicknameModal
        visible={isNicknameModalVisible}
        isRequired={!nickname || !nickname.trim()}
        onClose={() => setIsNicknameModalVisible(false)}
        onSuccess={handleNicknameSuccess}
      />
    </Box>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    padding: 20,
    paddingTop: 48,
    paddingBottom: 40,
  },
  logoShadow: {
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 14,
  },
  editBadge: {
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.4)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
});
