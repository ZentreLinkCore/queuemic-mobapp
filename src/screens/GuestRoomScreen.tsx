import React, { useState, useEffect } from 'react';
import { FlatList, TouchableOpacity, StyleSheet } from 'react-native';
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
import { MemberListSheet } from '../components/room/MemberListSheet';
import { SongSearchModal } from '../components/search/SongSearchModal';
import { NeonButton } from '../components/common/NeonButton';
import { useRoomStore } from '../store/useRoomStore';
import { useAuthStore } from '../store/useAuthStore';
import { useQueueStore } from '../store/useQueueStore';
import { usePlaybackStore, getLivePlaybackPosition } from '../store/usePlaybackStore';
import { useKeepAwakeHost } from '../hooks/useKeepAwakeHost';
import { useEchoRoom } from '../hooks/useEchoRoom';
import { useAutoLandscapeFullscreen } from '../hooks/useAutoLandscapeFullscreen';
import { roomApi } from '../api/roomApi';
import { queueApi } from '../api/queueApi';
import { playbackApi } from '../api/playbackApi';
import { autoExitRoomSession } from '../navigation/navigationRef';
import { KaraokeQueueItem } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'GuestRoom'>;

export const GuestRoomScreen: React.FC<Props> = ({ route, navigation }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { roomCode } = route.params;
  const {
    currentRoom,
    members,
    setMembers,
    leaveRoom,
  } = useRoomStore();
  const { nickname: currentNickname, memberId } = useAuthStore();
  const { currentPlaying, queue, moveItem, removeFromQueue } = useQueueStore();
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
  } = usePlaybackStore();

  const [isMemberListVisible, setIsMemberListVisible] = useState(false);
  const [isSearchModalVisible, setIsSearchModalVisible] = useState(false);
  // Only the host's TV is heard by default; resets to muted every time the guest enters the room
  const [isListening, setIsListening] = useState(false);

  const canReorder = Boolean(
    currentRoom?.settings?.allow_guest_reorder ??
    currentRoom?.settings?.allowGuestReorder ??
    false
  );

  // The guest screen shows the video, so it stays awake only while a song is on stage
  useKeepAwakeHost(!!currentPlaying);
  useEchoRoom(roomCode);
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
        console.warn('⚠️ [Load Guest Members Error]:', err);
        if (
          err?.code === 'ROOM_NOT_FOUND' ||
          err?.code === 'INVALID_SESSION' ||
          err?.status === 404 ||
          err?.status === 403 ||
          err?.message?.includes('not found') ||
          err?.message?.includes('closed') ||
          err?.message?.includes('Invalid session')
        ) {
          autoExitRoomSession('Room session expired or room closed. Please rejoin.');
        }
      });
  }, [roomCode]);

  const nextSong = queue.length > 0 ? queue[0] : null;

  const canControlPlayback = Boolean(
    currentRoom?.settings?.allow_guest_playback_control ??
      currentRoom?.settings?.allowGuestPlaybackControl
  );

  const handlePlayPause = async () => {
    if (!canControlPlayback) return;
    const nextState = playbackState === 'playing' ? 'paused' : 'playing';
    const position = getLivePlaybackPosition();
    usePlaybackStore.getState().setState(nextState);
    try {
      await playbackApi.updatePlaybackState(roomCode, nextState, position, currentPlaying?.id);
    } catch (err) {
      console.warn('⚠️ [Guest Playback State Error]:', err);
    }
  };

  const handleSkip = async () => {
    if (!canControlPlayback) return;
    try {
      await playbackApi.skipSong(roomCode);
    } catch (err) {
      console.warn('⚠️ [Guest Skip Song Error]:', err);
    }
  };

  const handleMoveQueueItem = async (queueId: number, direction: 'up' | 'down' | 'top' | 'bottom') => {
    if (!canReorder) return;
    moveItem(queueId, direction);
    try {
      await queueApi.moveQueueItem(roomCode, queueId, { direction });
    } catch (err) {
      console.warn('⚠️ [Guest Move Queue Error]:', err);
    }
  };

  // Guests may remove only the songs they queued themselves (the server enforces the same rule)
  const handleRemoveItem = async (queueId: number) => {
    removeFromQueue(queueId);
    try {
      await queueApi.removeFromQueue(roomCode, queueId);
    } catch (err) {
      console.warn('⚠️ [Guest Remove Queue Error]:', err);
    }
  };

  const handleLeave = () => {
    roomApi.leaveRoom(roomCode).catch(() => {});
    leaveRoom();
    navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
  };

  return (
    <Box flex={1} backgroundColor="mainBackground">
      <StatusBar hidden={isFullscreen} />

      {!isFullscreen && (
        <HeaderBar
          title={currentRoom?.name || 'QueueMic Room'}
          subtitle={`Guest View • Room Code: ${roomCode}`}
          rightAction={
            <Box flexDirection="row" alignItems="center" gap="s">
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

              {/* Exit Room Button */}
              <TouchableOpacity
                onPress={handleLeave}
                activeOpacity={0.75}
                hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
              >
                <Box
                  height={38}
                  paddingHorizontal="m"
                  borderRadius="l"
                  backgroundColor="surfaceElevated"
                  borderWidth={1}
                  borderColor="dangerGlow"
                  flexDirection="row"
                  alignItems="center"
                  style={styles.headerBtnShadow}
                >
                  <Text color="dangerLight" fontSize={12} fontWeight="800">
                    🚪 Leave
                  </Text>
                </Box>
              </TouchableOpacity>
            </Box>
          }
        />
      )}

      {/* Embedded Edge-to-Edge YouTube Karaoke Video Player & Synchronized Playback Deck */}
      <Box
        style={!isFullscreen ? styles.playerWrapperNormal : StyleSheet.absoluteFill}
        backgroundColor="black"
      >
        <HostVideoPlayer
          currentSong={currentPlaying}
          playbackState={playbackState}
          isFullscreen={isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onPlayPause={canControlPlayback ? handlePlayPause : undefined}
          onSkip={canControlPlayback ? handleSkip : undefined}
          nextSong={nextSong}
          currentTimeSeconds={currentTimeSeconds}
          durationSeconds={durationSeconds}
          syncAnchor={syncAnchor}
          followHost
          muted={!isListening}
          onToggleMute={() => setIsListening((listening) => !listening)}
          onTimeUpdate={(c, d) => {
            setCurrentTime(c);
            setDuration(d);
          }}
        />

        {!isFullscreen && (
          <PlaybackControls
            currentSong={currentPlaying}
            playbackState={playbackState}
            onPlayPause={canControlPlayback ? handlePlayPause : undefined}
            onSkip={canControlPlayback ? handleSkip : undefined}
            onToggleFullscreen={toggleFullscreen}
            isFullscreen={false}
            currentTimeSeconds={currentTimeSeconds}
            durationSeconds={durationSeconds}
            canControlPlayback={canControlPlayback}
            isHost={false}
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
                marginTop="s"
                marginBottom="m"
              >
                <Box>
                  <Text variant="h3">Up Next in Queue</Text>
                  <Text variant="caption" color="textMuted" marginTop="xxs">
                    {canReorder ? 'Reorder songs or jump to Top' : `${queue.length} songs waiting`}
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
              canReorder={canReorder}
              canMoveUp={index > 0}
              canMoveDown={index < queue.length - 1}
              onMoveUp={() => handleMoveQueueItem(item.id, 'up')}
              onMoveDown={() => handleMoveQueueItem(item.id, 'down')}
              onMoveTop={() => handleMoveQueueItem(item.id, 'top')}
              onRemove={item.requestedByMemberId === memberId ? () => handleRemoveItem(item.id) : undefined}
            />
          )}
          ListEmptyComponent={
            <EmptyQueueState onSearchPress={() => setIsSearchModalVisible(true)} />
          }
        />
      </Box>

      <SongSearchModal
        visible={isSearchModalVisible}
        roomCode={roomCode}
        onClose={() => setIsSearchModalVisible(false)}
      />

      {/* Connected Members Bottom Sheet */}
      <MemberListSheet
        visible={isMemberListVisible}
        members={members}
        onClose={() => setIsMemberListVisible(false)}
        isCurrentUserHost={false}
      />
    </Box>
  );
};

const styles = StyleSheet.create({
  hidden: {
    display: 'none',
  },
  playerWrapperNormal: {
    paddingHorizontal: 0,
    paddingTop: 0,
  },
  queueContent: {
    padding: 16,
    paddingTop: 8,
    paddingBottom: 32,
  },
  headerBtnShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
    elevation: 3,
  },
});
