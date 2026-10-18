import React, { useState, useEffect, useCallback } from 'react';
import { View, FlatList, TouchableOpacity, StyleSheet, Alert, Platform, useWindowDimensions, BackHandler, DeviceEventEmitter, NativeModules } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { QrCode, Users, Settings } from 'lucide-react-native';
import { Box, Text, useTheme } from '../theme';
import { HeaderBar } from '../components/common/HeaderBar';
import { ConnectionBanner } from '../components/common/ConnectionBanner';
import { HostVideoPlayer } from '../components/player/HostVideoPlayer';
import { PlaybackControls } from '../components/player/PlaybackControls';
import { NextUpOverlay } from '../components/player/NextUpOverlay';
import { QueueItemCard } from '../components/queue/QueueItemCard';
import { EmptyQueueState } from '../components/queue/EmptyQueueState';
import { QRCodeModal } from '../components/room/QRCodeModal';
import { MemberListSheet } from '../components/room/MemberListSheet';
import { TransferHostModal } from '../components/room/TransferHostModal';
import { SongSearchModal } from '../components/search/SongSearchModal';
import { NeonButton } from '../components/common/NeonButton';
import { useRoomStore } from '../store/useRoomStore';
import { useAuthStore } from '../store/useAuthStore';
import { useQueueStore } from '../store/useQueueStore';
import { usePlaybackStore, getLivePlaybackPosition } from '../store/usePlaybackStore';
import { useKeepAwakeHost } from '../hooks/useKeepAwakeHost';
import { useEchoRoom } from '../hooks/useEchoRoom';
import { useAutoLandscapeFullscreen } from '../hooks/useAutoLandscapeFullscreen';
import { queueApi } from '../api/queueApi';
import { playbackApi } from '../api/playbackApi';
import { roomApi } from '../api/roomApi';
import { autoExitRoomSession, applyOwnRole } from '../navigation/navigationRef';
import { RoomMember, KaraokeQueueItem } from '../types';
import { backgroundPlayback } from '../services/backgroundPlayback';

type Props = NativeStackScreenProps<RootStackParamList, 'HostPlayer'>;

// Guests extrapolate between reports, so a slow beat is enough; every broadcast is billed per Pusher subscriber
const HEARTBEAT_INTERVAL_MS = 30000;

export const HostPlayerScreen: React.FC<Props> = ({ route, navigation }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { roomCode } = route.params;
  const {
    currentRoom,
    members,
    setMembers,
    setLastRoom,
  } = useRoomStore();

  const { currentPlaying, queue, moveItem, removeFromQueue, skipSong } = useQueueStore();
  const {
    state: playbackState,
    isFullscreen,
    currentTimeSeconds,
    durationSeconds,
    syncAnchor,
    setCurrentTime,
    setDuration,
    resetPlayback,
    toggleFullscreen,
    setState: setPlaybackState,
  } = usePlaybackStore();

  const [isQrModalVisible, setIsQrModalVisible] = useState(false);
  const [isMemberListVisible, setIsMemberListVisible] = useState(false);
  const [targetMemberForTransfer, setTargetMemberForTransfer] = useState<RoomMember | null>(null);
  const [seekTarget, setSeekTarget] = useState<number | null>(null);
  const [isSearchModalVisible, setIsSearchModalVisible] = useState(false);
  const [isInPip, setIsInPip] = useState(false);

  // Keep lastRoom updated in persistent storage
  useEffect(() => {
    if (roomCode) {
      setLastRoom({
        code: roomCode.toUpperCase(),
        name: currentRoom?.name || 'QueueMic Host',
        nickname: useAuthStore.getState().nickname || 'Host',
      });
    }
  }, [roomCode, currentRoom?.name, setLastRoom]);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('onPictureInPictureModeChanged', (inPip: boolean) => {
      console.log('📺 [PiP Mode Changed]:', inPip);
      setIsInPip(inPip);
    });
    return () => sub.remove();
  }, []);

  const dimensions = useWindowDimensions();
  const isPipMode = isInPip || (dimensions.width > dimensions.height && dimensions.height < 320 && !isFullscreen);

  useKeepAwakeHost(true);
  useEchoRoom(roomCode, true);
  useAutoLandscapeFullscreen();

  // Foreground service + notification while a song is on stage, playing or paused
  useEffect(() => {
    if (currentPlaying && (playbackState === 'playing' || playbackState === 'paused')) {
      backgroundPlayback.startBackgroundService({
        songTitle: currentPlaying.song?.title || 'Karaoke Track',
        singerName: currentPlaying.singerName || 'Singer',
        roomCode,
        isPlaying: playbackState === 'playing',
      });
    } else {
      backgroundPlayback.stopBackgroundService();
    }
  }, [currentPlaying?.id, playbackState, roomCode]);

  useEffect(() => () => backgroundPlayback.stopBackgroundService(true), []);

  // Android PiP only while in the party room and music is actively playing on stage;
  // if paused, stopped, no song in queue, or outside room, PiP will not activate.
  useEffect(() => {
    const isPlaying = Boolean(currentPlaying && playbackState === 'playing');
    const pip = NativeModules.QueueMicPip as {
      setPipConfig?: (enabled: boolean, isPlaying: boolean, canControl: boolean) => void;
      setPipEnabled?: (enabled: boolean) => void;
    } | undefined;
    if (pip?.setPipConfig) {
      pip.setPipConfig(isPlaying, playbackState === 'playing', true);
    } else {
      pip?.setPipEnabled?.(isPlaying);
    }
    return () => {
      if (pip?.setPipConfig) {
        pip.setPipConfig(false, false, false);
      } else {
        pip?.setPipEnabled?.(false);
      }
    };
  }, [playbackState, currentPlaying?.id]);

  useEffect(() => {
    resetPlayback();
  }, [currentPlaying?.id]);

  useEffect(() => {
    ScreenOrientation.unlockAsync().catch(() => {});
    return () => {
      ScreenOrientation.unlockAsync().catch(() => {});
    };
  }, []);

  // Protect host stage against accidental system back button presses. Only while focused: the player stays
  // mounted under Settings, and a global listener there would swallow Back before React Navigation sees it
  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'android') return;
    const onBackPress = () => {
      Alert.alert(
        'Exit Party Room?',
        'Do you want to end this room, or minimize the app to keep karaoke playing in the background?',
        [
          { text: 'Keep Playing', style: 'cancel' },
          {
            text: 'End Party',
            style: 'destructive',
            onPress: () => {
              roomApi.closeRoom(roomCode).catch(() => {});
              autoExitRoomSession();
            },
          },
        ]
      );
      return true;
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => backHandler.remove();
  }, [roomCode]));

  useEffect(() => {
    roomApi
      .getRoomMembers(roomCode)
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setMembers(res.data);
        }
      })
      .catch((err) => {
        console.warn('⚠️ [Load Host Members Error]:', err);
        if (
          err?.code === 'ROOM_NOT_FOUND' ||
          err?.status === 404 ||
          err?.message?.includes('not found') ||
          err?.message?.includes('closed')
        ) {
          autoExitRoomSession('This party room no longer exists or has ended.');
        }
      });
  }, [roomCode]);

  useEffect(() => {
    if (playbackState !== 'playing' || !currentPlaying) return;
    const queueItemId = currentPlaying.id;
    let lastSentAt = 0;

    const interval = setInterval(() => {
      if (usePlaybackStore.getState().currentTimeSeconds <= 0) return;
      if (Date.now() - lastSentAt < HEARTBEAT_INTERVAL_MS) return;
      lastSentAt = Date.now();
      playbackApi
        .updatePlaybackState(roomCode, 'playing', getLivePlaybackPosition(), queueItemId)
        .catch(() => {});
    }, 500);

    return () => clearInterval(interval);
  }, [playbackState, currentPlaying?.id, roomCode]);

  const nextSong = queue.length > 0 ? queue[0] : null;

  // TV / tablet / landscape: video on the left, Next Up + queue in a sidebar on the right (portrait phones stay stacked)
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isTablet = windowWidth >= 768;
  const showQueueSidebar = (isTablet || windowWidth > windowHeight) && !isFullscreen;

  const handleTransferHost = async () => {
    if (!targetMemberForTransfer) return;
    const target = targetMemberForTransfer;
    setTargetMemberForTransfer(null);
    setIsMemberListVisible(false);

    try {
      await roomApi.transferHost(roomCode, target.id);
      // This device is a guest now; the host.transferred broadcast (or its next re-sync) moves the new host's device
      applyOwnRole(roomCode, 'guest');
    } catch (err: any) {
      console.warn('⚠️ [Transfer Host Error]:', err);
      const message = err?.message || 'Could not transfer host controls. Check your connection and try again.';
      if (Platform.OS === 'web') {
        window.alert(message);
      } else {
        Alert.alert('Host not transferred', message);
      }
    }
  };

  const handlePlayPause = async () => {
    const nextState = playbackState === 'playing' ? 'paused' : 'playing';
    const position = getLivePlaybackPosition();
    setPlaybackState(nextState);
    try {
      await playbackApi.updatePlaybackState(roomCode, nextState, position, currentPlaying?.id);
    } catch (err) {
      console.warn('⚠️ [Update Playback State Error]:', err);
    }
  };

  const handleSeek = (seconds: number) => {
    setCurrentTime(seconds);
    setSeekTarget(seconds);
    playbackApi
      .updatePlaybackState(roomCode, playbackState, seconds, currentPlaying?.id)
      .catch((err) => {
        console.warn('⚠️ [Update Seek Error]:', err);
      });
  };

  const handleSkip = async () => {
    // Next always starts playing, even if the video was paused: the new player is built with this state
    setPlaybackState('playing');
    skipSong();
    try {
      await playbackApi.skipSong(roomCode);
    } catch (err) {
      console.warn('⚠️ [Skip Song API Error]:', err);
    }
  };

  // A song that plays to the end is completed, not skipped: advance with /next
  // Notification buttons, headset unplugged, phone calls: the native service reports, the existing handlers act.
  // Refs keep the one subscription calling the latest handlers instead of a stale render's
  const handlersRef = React.useRef({ handlePlayPause, handleSkip });
  useEffect(() => {
    handlersRef.current = { handlePlayPause, handleSkip };
  });
  const pausedBySystemRef = React.useRef(false);
  useEffect(() => {
    const sub = backgroundPlayback.subscribe((event) => {
      const state = usePlaybackStore.getState().state;
      if (event === 'toggle') {
        handlersRef.current.handlePlayPause();
      } else if (event === 'skip') {
        handlersRef.current.handleSkip();
      } else if (event === 'noisy' || event === 'call_started') {
        if (state !== 'playing') return;
        pausedBySystemRef.current = event === 'call_started';
        handlersRef.current.handlePlayPause();
      } else if (event === 'call_ended' && pausedBySystemRef.current) {
        pausedBySystemRef.current = false;
        if (state === 'paused') handlersRef.current.handlePlayPause();
      }
    });
    return () => sub.remove();
  }, []);

  const handleSongEnd = async () => {
    setPlaybackState('playing');
    skipSong();
    try {
      await playbackApi.nextSong(roomCode);
    } catch (err) {
      console.warn('⚠️ [Next Song API Error]:', err);
    }
  };

  const handleMoveQueueItem = async (queueId: number, direction: 'up' | 'down' | 'top' | 'bottom') => {
    moveItem(queueId, direction);
    try {
      await queueApi.moveQueueItem(roomCode, queueId, { direction });
    } catch (err) {
      console.warn('⚠️ [Move Queue API Error]:', err);
    }
  };

  const handleRemoveItem = async (queueId: number) => {
    removeFromQueue(queueId);
    try {
      await queueApi.removeFromQueue(roomCode, queueId);
    } catch (err) {
      console.warn('⚠️ [Remove Queue API Error]:', err);
    }
  };

  return (
    <Box flex={1} backgroundColor="mainBackground">
      <StatusBar hidden={isFullscreen || isPipMode} />
      {!isFullscreen && !isPipMode && (
        <>
          <HeaderBar
            title={currentRoom?.name || 'QueueMic Host'}
            subtitle="Host TV •"
            roomCode={roomCode}
            showTvBadge={true}
            tvBadgeColor="purple"
            rightAction={
              <View style={styles.headerRightActions}>
                {/* QR Code Action Button */}
                <TouchableOpacity
                  onPress={() => setIsQrModalVisible(true)}
                  activeOpacity={0.75}
                  hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                  style={[styles.headerActionBtn, styles.headerQrBtn]}
                >
                  <QrCode size={14} color="#06B6D4" strokeWidth={2.2} />
                  <Text style={styles.headerQrText}>QR</Text>
                </TouchableOpacity>

                {/* Members Count Button */}
                <TouchableOpacity
                  onPress={() => setIsMemberListVisible(true)}
                  activeOpacity={0.75}
                  hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                  style={[styles.headerActionBtn, styles.headerMembersBtn]}
                >
                  <Users size={14} color="#A78BFA" strokeWidth={2.2} />
                  <Text style={styles.headerMembersText}>{members.length}</Text>
                </TouchableOpacity>

                {/* Settings Button */}
                <TouchableOpacity
                  onPress={() => navigation.navigate('Settings', { roomCode })}
                  activeOpacity={0.75}
                  hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                  style={[styles.headerActionBtn, styles.headerSettingsBtn]}
                >
                  <Settings size={15} color="#94A3B8" strokeWidth={2} />
                </TouchableOpacity>
              </View>
            }
          />
        <ConnectionBanner />
      </>
    )}

      {/* Portrait: video above the queue. Landscape: video left, queue sidebar right */}
      <Box flex={1} flexDirection={showQueueSidebar && !isPipMode ? 'row' : 'column'}>
        {/* Embedded Edge-to-Edge Video Lyrics Player & Controls Deck */}
        <Box
          style={[
            (!isFullscreen && !isPipMode) ? styles.playerWrapperNormal : StyleSheet.absoluteFill,
            showQueueSidebar && !isPipMode && styles.playerColumnLandscape,
          ]}
          backgroundColor="black"
        >
          <HostVideoPlayer
            currentSong={currentPlaying}
            playbackState={playbackState}
            isFullscreen={isFullscreen || isPipMode}
            isPictureInPicture={isPipMode}
            onSongEnd={handleSongEnd}
            onPlaybackStateChange={setPlaybackState}
            onToggleFullscreen={toggleFullscreen}
            onPlayPause={handlePlayPause}
            onSkip={handleSkip}
            onSeek={handleSeek}
            seekTarget={seekTarget}
            nextSong={nextSong}
            currentTimeSeconds={currentTimeSeconds}
            durationSeconds={durationSeconds}
            syncAnchor={syncAnchor}
            onTimeUpdate={(c, d) => {
              setCurrentTime(c);
              setDuration(d);
            }}
          />

          {!isFullscreen && !isPipMode && (
            <PlaybackControls
              currentSong={currentPlaying}
              playbackState={playbackState}
              onPlayPause={handlePlayPause}
              onSkip={handleSkip}
              onSeek={handleSeek}
              onToggleFullscreen={toggleFullscreen}
              isFullscreen={false}
              currentTimeSeconds={currentTimeSeconds}
              durationSeconds={durationSeconds}
              isHost={true}
            />
          )}
        </Box>

        {/* Queue List with Modern Reorder Buttons */}
        <Box flex={1} style={(isFullscreen || isPipMode) ? styles.hidden : undefined}>
          <FlatList
            data={queue}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={[
              styles.queueContent,
              { paddingBottom: Math.max(insets.bottom + 36, 48) },
            ]}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={
              <Box>
                <NextUpOverlay nextItem={nextSong} />

                <Box
                  flexDirection="row"
                  justifyContent="space-between"
                  alignItems="center"
                  marginTop="l"
                  marginBottom="m"
                >
                  <Box>
                    <Text variant="h3">Host Queue Manager</Text>
                    <Text variant="caption" color="textMuted" marginTop="xxs">
                      Reorder, skip, or remove songs in queue
                    </Text>
                  </Box>
                  <NeonButton
                    title="+ Add Song"
                    size="sm"
                    variant="primary"
                    onPress={() => setIsSearchModalVisible(true)}
                  />
                </Box>
              </Box>
            }
            renderItem={({ item, index }) => (
              <QueueItemCard
                item={item}
                canReorder={true}
                canMoveUp={index > 0}
                canMoveDown={index < queue.length - 1}
                onMoveUp={() => handleMoveQueueItem(item.id, 'up')}
                onMoveDown={() => handleMoveQueueItem(item.id, 'down')}
                onMoveTop={() => handleMoveQueueItem(item.id, 'top')}
                onRemove={() => handleRemoveItem(item.id)}
              />
            )}
            ListEmptyComponent={
              <EmptyQueueState onSearchPress={() => setIsSearchModalVisible(true)} />
            }
          />
        </Box>
      </Box>

      {/* Modals */}
      <SongSearchModal
        visible={isSearchModalVisible && !isPipMode}
        roomCode={roomCode}
        onClose={() => setIsSearchModalVisible(false)}
      />

      <QRCodeModal
        visible={isQrModalVisible && !isPipMode}
        roomCode={roomCode}
        roomName={currentRoom?.name || 'QueueMic Room'}
        onClose={() => setIsQrModalVisible(false)}
      />

      <MemberListSheet
        visible={isMemberListVisible && !isPipMode}
        members={members}
        onClose={() => setIsMemberListVisible(false)}
        onTransferHostClick={(member) => setTargetMemberForTransfer(member)}
        isCurrentUserHost={true}
      />

      <TransferHostModal
        visible={!!targetMemberForTransfer && !isPipMode}
        targetMember={targetMemberForTransfer}
        onConfirm={handleTransferHost}
        onCancel={() => setTargetMemberForTransfer(null)}
      />
    </Box>
  );
};

const styles = StyleSheet.create({
  hidden: {
    display: 'none',
  },
  playerColumnLandscape: {
    width: '65%',
    alignSelf: 'flex-start',
  },
  playerWrapperNormal: {
    paddingHorizontal: 0,
    paddingTop: 0,
  },
  queueContent: {
    padding: 16,
    paddingTop: 8,
    paddingBottom: 40,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerActionBtn: {
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerQrBtn: {
    paddingHorizontal: 9,
    borderColor: 'rgba(6, 182, 212, 0.35)',
    gap: 4,
  },
  headerQrText: {
    color: '#06B6D4',
    fontSize: 12,
    fontWeight: '800',
  },
  headerMembersBtn: {
    paddingHorizontal: 9,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    gap: 4,
  },
  headerMembersText: {
    color: '#A78BFA',
    fontSize: 12,
    fontWeight: '800',
  },
  headerSettingsBtn: {
    width: 34,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerBtnShadow: {
    shadowOpacity: 0,
    elevation: 0,
  },
});
