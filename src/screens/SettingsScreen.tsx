import React, { useState } from 'react';
import { ScrollView, Switch, Alert, Platform, StyleSheet } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Box, Text, useTheme } from '../theme';
import { HeaderBar } from '../components/common/HeaderBar';
import { GlassCard } from '../components/common/GlassCard';
import { NeonButton } from '../components/common/NeonButton';
import { QRCodeModal } from '../components/room/QRCodeModal';
import { MemberListSheet } from '../components/room/MemberListSheet';
import { useRoomStore } from '../store/useRoomStore';
import { useAuthStore } from '../store/useAuthStore';
import { useQueueStore } from '../store/useQueueStore';
import { usePlaybackStore } from '../store/usePlaybackStore';
import { roomApi } from '../api/roomApi';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

export const SettingsScreen: React.FC<Props> = ({ route, navigation }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { roomCode } = route.params;
  const {
    currentRoom,
    updateRoomSettings,
    members,
    leaveRoom,
  } = useRoomStore();
  const { role } = useAuthStore();
  const { setCurrentPlaying, setQueue } = useQueueStore();
  const { resetPlayback } = usePlaybackStore();

  const [isQrModalVisible, setIsQrModalVisible] = useState(false);
  const [isMemberListVisible, setIsMemberListVisible] = useState(false);

  const [allowGuestReorder, setAllowGuestReorder] = useState(
    currentRoom?.settings?.allow_guest_reorder ??
      currentRoom?.settings?.allowGuestReorder ??
      false
  );
  const [allowExplicit, setAllowExplicit] = useState(
    currentRoom?.settings?.allow_explicit ?? currentRoom?.settings?.allowExplicit ?? true
  );
  const [allowGuestPlaybackControl, setAllowGuestPlaybackControl] = useState(
    currentRoom?.settings?.allow_guest_playback_control ??
      currentRoom?.settings?.allowGuestPlaybackControl ??
      false
  );
  const [isClosing, setIsClosing] = useState(false);

  const isHost = role === 'host';

  const handleToggleGuestPlayback = async (value: boolean) => {
    setAllowGuestPlaybackControl(value);
    updateRoomSettings({ allow_guest_playback_control: value, allowGuestPlaybackControl: value });
    try {
      await roomApi.updateSettings(roomCode, {
        allow_guest_reorder: allowGuestReorder,
        allow_explicit: allowExplicit,
        allow_guest_playback_control: value,
      });
    } catch (e) {
      console.warn('⚠️ [Update Settings Error]:', e);
    }
  };

  const handleToggleGuestReorder = async (value: boolean) => {
    setAllowGuestReorder(value);
    updateRoomSettings({ allow_guest_reorder: value, allowGuestReorder: value });
    try {
      await roomApi.updateSettings(roomCode, {
        allow_guest_reorder: value,
        allow_explicit: allowExplicit,
        allow_guest_playback_control: allowGuestPlaybackControl,
      });
    } catch (e) {
      console.warn('⚠️ [Update Settings Error]:', e);
    }
  };

  const handleToggleExplicit = async (value: boolean) => {
    setAllowExplicit(value);
    updateRoomSettings({ allow_explicit: value, allowExplicit: value });
    try {
      await roomApi.updateSettings(roomCode, {
        allow_guest_reorder: allowGuestReorder,
        allow_explicit: value,
        allow_guest_playback_control: allowGuestPlaybackControl,
      });
    } catch (e) {
      console.warn('⚠️ [Update Settings Error]:', e);
    }
  };

  const executeClose = async () => {
    setIsClosing(true);
    try {
      await roomApi.closeRoom(roomCode);
    } catch (e: any) {
      console.warn('⚠️ [Close Room Error]:', e);
    } finally {
      leaveRoom();
      resetPlayback();
      setCurrentPlaying(null);
      setQueue([]);
      setIsClosing(false);
      navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    }
  };

  const handleCloseRoom = () => {
    if (Platform.OS === 'web') {
      const confirmed =
        typeof window !== 'undefined'
          ? window.confirm('Are you sure you want to end this session? All guests will be disconnected.')
          : true;
      if (confirmed) {
        executeClose();
      }
      return;
    }

    Alert.alert(
      'Close Party Room?',
      'Are you sure you want to end this session? All guests will be disconnected.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Party',
          style: 'destructive',
          onPress: executeClose,
        },
      ]
    );
  };

  return (
    <Box flex={1} backgroundColor="mainBackground">
      <HeaderBar
        title="Room Settings"
        subtitle={`Code: ${roomCode}`}
        onBack={() => navigation.goBack()}
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 36, 40) },
        ]}
      >
        {/* Room Info */}
        <GlassCard padding="l" marginBottom="l">
          <Text variant="h3" marginBottom="m">
            Room Information
          </Text>
          <Box
            flexDirection="row"
            justifyContent="space-between"
            alignItems="center"
            paddingVertical="s"
            borderBottomWidth={1}
            borderBottomColor="surfaceBorder"
          >
            <Text variant="bodyMuted">Room Name</Text>
            <Text variant="bodyBold">{currentRoom?.name || 'QueueMic Room'}</Text>
          </Box>
          <Box
            flexDirection="row"
            justifyContent="space-between"
            alignItems="center"
            paddingVertical="s"
            borderBottomWidth={1}
            borderBottomColor="surfaceBorder"
          >
            <Text variant="bodyMuted">Room Code</Text>
            <Text variant="bodyBold" color="secondary" letterSpacing={2} fontFamily="monospace">
              {roomCode}
            </Text>
          </Box>
          <Box
            flexDirection="row"
            justifyContent="space-between"
            alignItems="center"
            paddingVertical="s"
          >
            <Text variant="bodyMuted">Your Role</Text>
            <Text variant="bodyBold" color={isHost ? 'accent' : 'secondary'}>
              {isHost ? 'Host 👑' : 'Guest'}
            </Text>
          </Box>
        </GlassCard>

        {/* Quick Actions */}
        <GlassCard padding="l" marginBottom="l">
          <Text variant="h3" marginBottom="m">
            Party Shortcuts
          </Text>
          <Box gap="s">
            <NeonButton
              title="📱 Show Room QR Code"
              variant="ghost"
              onPress={() => setIsQrModalVisible(true)}
            />
            <NeonButton
              title="👥 Manage Party Members"
              variant="ghost"
              onPress={() => setIsMemberListVisible(true)}
            />
          </Box>
        </GlassCard>

        {/* Host Rules & Toggles */}
        {isHost && (
          <GlassCard padding="l" marginBottom="l">
            <Text variant="h3" marginBottom="m">
              Queue & Playback Controls
            </Text>

            <Box
              flexDirection="row"
              justifyContent="space-between"
              alignItems="center"
              paddingVertical="m"
              borderBottomWidth={1}
              borderBottomColor="surfaceBorder"
            >
              <Box flex={1} marginRight="m">
                <Text variant="bodyBold">Allow Guests to Play / Pause & Skip</Text>
                <Text variant="caption" color="textMuted" marginTop="xxs">
                  Let connected party guests pause, resume, and skip songs from their phones.
                </Text>
              </Box>
              <Switch
                value={allowGuestPlaybackControl}
                onValueChange={handleToggleGuestPlayback}
                trackColor={{ false: '#334155', true: theme.colors.primary }}
              />
            </Box>

            <Box
              flexDirection="row"
              justifyContent="space-between"
              alignItems="center"
              paddingVertical="m"
              borderBottomWidth={1}
              borderBottomColor="surfaceBorder"
            >
              <Box flex={1} marginRight="m">
                <Text variant="bodyBold">Allow Guests to Reorder</Text>
                <Text variant="caption" color="textMuted" marginTop="xxs">
                  Let party members move their own songs up or down in queue.
                </Text>
              </Box>
              <Switch
                value={allowGuestReorder}
                onValueChange={handleToggleGuestReorder}
                trackColor={{ false: '#334155', true: theme.colors.primary }}
              />
            </Box>

            <Box
              flexDirection="row"
              justifyContent="space-between"
              alignItems="center"
              paddingVertical="m"
            >
              <Box flex={1} marginRight="m">
                <Text variant="bodyBold">Allow Explicit Song Titles</Text>
                <Text variant="caption" color="textMuted" marginTop="xxs">
                  Show unfiltered search results from catalog.
                </Text>
              </Box>
              <Switch
                value={allowExplicit}
                onValueChange={handleToggleExplicit}
                trackColor={{ false: '#334155', true: theme.colors.primary }}
              />
            </Box>
          </GlassCard>
        )}

        {/* Danger Zone */}
        {isHost && (
          <GlassCard highlight accentColor="danger" padding="l" marginBottom="xxl">
            <Text variant="h3" color="dangerLight" marginBottom="xxs">
              Danger Zone
            </Text>
            <Text variant="caption" color="textMuted" marginBottom="l">
              Ending the room immediately stops TV playback and disconnects all connected phones.
            </Text>
            <NeonButton
              title="End & Close Room 🛑"
              variant="danger"
              loading={isClosing}
              onPress={handleCloseRoom}
              size="md"
            />
          </GlassCard>
        )}
      </ScrollView>

      {/* Modals rendered directly within SettingsScreen */}
      <QRCodeModal
        visible={isQrModalVisible}
        roomCode={roomCode}
        roomName={currentRoom?.name || 'QueueMic Room'}
        onClose={() => setIsQrModalVisible(false)}
      />

      <MemberListSheet
        visible={isMemberListVisible}
        members={members}
        onClose={() => setIsMemberListVisible(false)}
        isCurrentUserHost={isHost}
      />
    </Box>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
  },
});
