import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, Switch, Alert, Platform, StyleSheet, TouchableOpacity, Animated, useWindowDimensions } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Box, Text, useTheme } from '../theme';
import { HeaderBar } from '../components/common/HeaderBar';
import { GlassCard } from '../components/common/GlassCard';
import { NeonButton } from '../components/common/NeonButton';
import { QRCodeModal } from '../components/room/QRCodeModal';
import { MemberListSheet } from '../components/room/MemberListSheet';
import { TransferHostModal } from '../components/room/TransferHostModal';
import { useRoomStore } from '../store/useRoomStore';
import { useAuthStore } from '../store/useAuthStore';
import { useQueueStore } from '../store/useQueueStore';
import { usePlaybackStore } from '../store/usePlaybackStore';
import { roomApi } from '../api/roomApi';
import { navigateToHome, applyOwnRole } from '../navigation/navigationRef';
import { RoomMember } from '../types';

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
  const [targetMemberForTransfer, setTargetMemberForTransfer] = useState<RoomMember | null>(null);

  // Read straight from the store, which every room sync hydrates from the server: a member who joined late
  // (or just became host) sees the real settings instead of defaults
  const allowGuestReorder = Boolean(
    currentRoom?.settings?.allow_guest_reorder ?? currentRoom?.settings?.allowGuestReorder ?? false
  );
  const allowGuestPlaybackControl = Boolean(
    currentRoom?.settings?.allow_guest_playback_control ??
      currentRoom?.settings?.allowGuestPlaybackControl ??
      false
  );
  const maxQueuePerUser: number | null =
    currentRoom?.settings?.max_queue_per_user ?? currentRoom?.settings?.maxQueuePerUser ?? null;
  const [isClosing, setIsClosing] = useState(false);

  // The navigator's own animation is off for this screen: it slides in from the right and slides back out on any
  // exit (header back, hardware back, or the room closing)
  const { width: windowWidth } = useWindowDimensions();
  const slide = useRef(new Animated.Value(0)).current;
  const isLeavingRef = useRef(false);

  useEffect(() => {
    Animated.timing(slide, { toValue: 1, duration: 260, useNativeDriver: true }).start();
  }, [slide]);

  useEffect(
    () =>
      navigation.addListener('beforeRemove', (e) => {
        if (isLeavingRef.current) return;
        e.preventDefault();
        isLeavingRef.current = true;
        Animated.timing(slide, { toValue: 0, duration: 260, useNativeDriver: true }).start(() =>
          navigation.dispatch(e.data.action)
        );
      }),
    [navigation, slide]
  );

  const isHost = role === 'host';

  useEffect(() => {
    roomApi
      .getRoomMembers(roomCode)
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          useRoomStore.getState().setMembers(res.data);
        }
      })
      .catch((err) => {
        console.warn('⚠️ [Settings Load Members Error]:', err);
      });
  }, [roomCode, isMemberListVisible]);

  const handleTransferHost = async () => {
    if (!targetMemberForTransfer) return;
    const target = targetMemberForTransfer;
    setTargetMemberForTransfer(null);
    setIsMemberListVisible(false);

    try {
      await roomApi.transferHost(roomCode, target.id);
      applyOwnRole(roomCode, 'guest');
    } catch (err: any) {
      console.warn('⚠️ [Transfer Host Error]:', err);
      const message =
        err?.message || 'Could not transfer host controls. Check your connection and try again.';
      if (Platform.OS === 'web') {
        window.alert(message);
      } else {
        Alert.alert('Host not transferred', message);
      }
    }
  };

  // Each control sends only its own setting, so it can never overwrite another one with a stale value
  const handleToggleGuestPlayback = async (value: boolean) => {
    updateRoomSettings({ allow_guest_playback_control: value, allowGuestPlaybackControl: value });
    try {
      await roomApi.updateSettings(roomCode, { allow_guest_playback_control: value });
    } catch (e) {
      console.warn('⚠️ [Update Settings Error]:', e);
    }
  };

  // No limit ⇄ 1…50, one step per tap (the server accepts 1–50 or null)
  const handleChangeQueueLimit = async (step: 1 | -1) => {
    const next =
      maxQueuePerUser === null
        ? step > 0 ? 1 : null
        : maxQueuePerUser + step < 1 ? null : Math.min(50, maxQueuePerUser + step);
    if (next === maxQueuePerUser) return;

    updateRoomSettings({ max_queue_per_user: next, maxQueuePerUser: next });
    try {
      await roomApi.updateSettings(roomCode, { max_queue_per_user: next });
    } catch (e) {
      console.warn('⚠️ [Update Settings Error]:', e);
    }
  };

  const handleToggleGuestReorder = async (value: boolean) => {
    updateRoomSettings({ allow_guest_reorder: value, allowGuestReorder: value });
    try {
      await roomApi.updateSettings(roomCode, { allow_guest_reorder: value });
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
      navigateToHome();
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
    <Animated.View
      style={[
        styles.root,
        {
          transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [windowWidth, 0] }) }],
        },
      ]}
    >
      <Box backgroundColor="mainBackground" style={styles.drawer}>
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
                <Text variant="bodyBold">Songs Each Guest Can Have Waiting</Text>
                <Text variant="caption" color="textMuted" marginTop="xxs">
                  Keeps the queue fair at busy parties. You, the host, are never limited.
                </Text>
              </Box>
              <Box flexDirection="row" alignItems="center" gap="xs">
                <TouchableOpacity
                  onPress={() => handleChangeQueueLimit(-1)}
                  disabled={maxQueuePerUser === null}
                  activeOpacity={0.75}
                  accessibilityLabel="Allow fewer waiting songs"
                >
                  <Box
                    width={34}
                    height={34}
                    borderRadius="l"
                    backgroundColor="surfaceElevated"
                    borderWidth={1}
                    borderColor="surfaceBorderLight"
                    alignItems="center"
                    justifyContent="center"
                    opacity={maxQueuePerUser === null ? 0.4 : 1}
                  >
                    <Text variant="bodyBold">−</Text>
                  </Box>
                </TouchableOpacity>
                <Box width={68} alignItems="center">
                  <Text variant="bodyBold" color={maxQueuePerUser === null ? 'textMuted' : 'secondary'}>
                    {maxQueuePerUser === null ? 'No limit' : maxQueuePerUser}
                  </Text>
                </Box>
                <TouchableOpacity
                  onPress={() => handleChangeQueueLimit(1)}
                  disabled={maxQueuePerUser === 50}
                  activeOpacity={0.75}
                  accessibilityLabel="Allow more waiting songs"
                >
                  <Box
                    width={34}
                    height={34}
                    borderRadius="l"
                    backgroundColor="surfaceElevated"
                    borderWidth={1}
                    borderColor="surfaceBorderLight"
                    alignItems="center"
                    justifyContent="center"
                    opacity={maxQueuePerUser === 50 ? 0.4 : 1}
                  >
                    <Text variant="bodyBold">+</Text>
                  </Box>
                </TouchableOpacity>
              </Box>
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
        onTransferHostClick={isHost ? (member) => setTargetMemberForTransfer(member) : undefined}
        isCurrentUserHost={isHost}
      />

      <TransferHostModal
        visible={!!targetMemberForTransfer}
        targetMember={targetMemberForTransfer}
        onConfirm={handleTransferHost}
        onCancel={() => setTargetMemberForTransfer(null)}
      />
      </Box>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  drawer: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
});
