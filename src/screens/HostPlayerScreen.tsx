import React, { useState, useEffect } from 'react';
import { FlatList, TouchableOpacity, StyleSheet, Alert, Platform, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { Box, Text, useTheme } from '../theme';
import { HeaderBar } from '../components/common/HeaderBar';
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

  useKeepAwakeHost(true);
  useEchoRoom(roomCode, true);
  useAutoLandscapeFullscreen();

  useEffect(() => {
    resetPlayback();
  }, [currentPlaying?.id]);

  useEffect(() => {
    ScreenOrientation.unlockAsync().catch(() => {});
    return () => {
      ScreenOrientation.unlockAsync().catch(() => {});
    };
  }, []);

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

  // TV / landscape: video on the left, Next Up + queue in a sidebar on the right (portrait stays stacked)
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const showQueueSidebar = windowWidth > windowHeight && !isFullscreen;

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
      <StatusBar hidden={isFullscreen} />
      {!isFullscreen && (
        <HeaderBar
          title={currentRoom?.name || 'QueueMic Host'}
          subtitle={`Host TV Control • Code: ${roomCode}`}
          rightAction={
            <Box flexDirection="row" alignItems="center" gap="s">
              {/* QR Code Trigger Pill */}
              <TouchableOpacity
                onPress={() => setIsQrModalVisible(true)}
                activeOpacity={0.75}
                hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
              >
                <Box
                  height={38}
                  paddingHorizontal="m"
                  borderRadius="l"
                  backgroundColor="surfaceElevated"
                  borderWidth={1.5}
                  borderColor="secondary"
                  flexDirection="row"
                  alignItems="center"
                  gap="xs"
                  style={styles.headerBtnShadow}
                >
                  <Text color="secondary" fontSize={14} fontWeight="900">
                    📱 QR
                  </Text>
                </Box>
              </TouchableOpacity>

              {/* Members Count Pill */}
              <TouchableOpacity
                onPress={() => setIsMemberListVisible(true)}
                activeOpacity={0.75}
                hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
              >
                <Box
                  height={38}
                  paddingHorizontal="m"
                  borderRadius="l"
                  backgroundColor="surfaceElevated"
                  borderWidth={1}
                  borderColor="primaryGlow"
                  flexDirection="row"
                  alignItems="center"
                  gap="xs"
                  style={styles.headerBtnShadow}
                >
                  <Text color="primaryLight" fontSize={12} fontWeight="800">
                    👥 {members.length}
                  </Text>
                </Box>
              </TouchableOpacity>

              {/* Settings Icon Button */}
              <TouchableOpacity
                onPress={() => navigation.navigate('Settings', { roomCode })}
                activeOpacity={0.75}
                hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
              >
                <Box
                  width={38}
                  height={38}
                  borderRadius="l"
                  backgroundColor="surfaceElevated"
                  borderWidth={1}
                  borderColor="surfaceBorderLight"
                  alignItems="center"
                  justifyContent="center"
                  style={styles.headerBtnShadow}
                >
                  <Text fontSize={16}>⚙️</Text>
                </Box>
              </TouchableOpacity>
            </Box>
          }
        />
      )}

      {/* Portrait: video above the queue. Landscape: video left, queue sidebar right */}
      <Box flex={1} flexDirection={showQueueSidebar ? 'row' : 'column'}>
        {/* Embedded Edge-to-Edge Video Lyrics Player & Controls Deck */}
        <Box
          style={[
            !isFullscreen ? styles.playerWrapperNormal : StyleSheet.absoluteFill,
            showQueueSidebar && styles.playerColumnLandscape,
          ]}
          backgroundColor="black"
        >
          <HostVideoPlayer
            currentSong={currentPlaying}
            playbackState={playbackState}
            isFullscreen={isFullscreen}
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

          {!isFullscreen && (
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
        <Box flex={1} style={isFullscreen ? styles.hidden : undefined}>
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
        visible={isSearchModalVisible}
        roomCode={roomCode}
        onClose={() => setIsSearchModalVisible(false)}
      />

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
        onTransferHostClick={(member) => setTargetMemberForTransfer(member)}
        isCurrentUserHost={true}
      />

      <TransferHostModal
        visible={!!targetMemberForTransfer}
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
  headerBtnShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
    elevation: 3,
  },
});
