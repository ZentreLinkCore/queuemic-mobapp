import React, { useState } from 'react';
import { TextInput, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Box, Text, useTheme } from '../theme';
import { HeaderBar } from '../components/common/HeaderBar';
import { GlassCard } from '../components/common/GlassCard';
import { NeonButton } from '../components/common/NeonButton';
import { AvatarBadge } from '../components/common/AvatarBadge';
import { useAuthStore } from '../store/useAuthStore';
import { useRoomStore } from '../store/useRoomStore';
import { roomApi } from '../api/roomApi';

type Props = NativeStackScreenProps<RootStackParamList, 'CreateRoom'>;

export const CreateRoomScreen: React.FC<Props> = ({ navigation }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { setAuth, nickname: storedNickname, avatarColor } = useAuthStore();
  const { setCurrentRoom } = useRoomStore();

  const [roomName, setRoomName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    const hostNickname = (storedNickname || 'Host').trim();

    setLoading(true);
    setError(null);

    try {
      const response = await roomApi.createRoom({
        roomName: roomName.trim() || `${hostNickname}'s Lounge`,
        nickname: hostNickname,
        deviceUuid: useAuthStore.getState().deviceUuid,
      });

      if (response.success && response.data) {
        setAuth({
          token: response.data.token,
          memberId: response.data.member.id,
          nickname: response.data.member.nickname,
          avatarColor: response.data.member.avatarColor,
          role: 'host',
        });
        setCurrentRoom(response.data.room);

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
      <HeaderBar title="Host a QueueMic Room" onBack={() => navigation.goBack()} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 36, 40) },
        ]}
      >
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

          {/* Host Profile Info */}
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
            <AvatarBadge name={storedNickname || 'Host'} color={avatarColor || '#8B5CF6'} size={40} role="host" />
            <Box flex={1}>
              <Text variant="caption" color="textSubtle">
                Hosting As
              </Text>
              <Text variant="bodyBold" color="text">
                {storedNickname || 'Host'}
              </Text>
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
});
