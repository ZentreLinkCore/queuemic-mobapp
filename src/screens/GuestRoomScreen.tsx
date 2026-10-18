import React, { useState, useEffect, useRef } from 'react';
import {
  FlatList,
  TouchableOpacity,
  StyleSheet,
  View,
  useWindowDimensions,
  NativeModules,
  DeviceEventEmitter,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { Tv, Activity, QrCode, Users, LogOut } from 'lucide-react-native';
import { Box, Text, useTheme } from '../theme';
import { HeaderBar } from '../components/common/HeaderBar';
import { ConnectionBanner } from '../components/common/ConnectionBanner';
import { HostVideoPlayer } from '../components/player/HostVideoPlayer';
import { PlaybackControls } from '../components/player/PlaybackControls';
import { GuestPlaybackBar } from '../components/player/GuestPlaybackBar';
import { NextUpOverlay } from '../components/player/NextUpOverlay';
import { QueueItemCard } from '../components/queue/QueueItemCard';
import { EmptyQueueState } from '../components/queue/EmptyQueueState';
import { MemberListSheet } from '../components/room/MemberListSheet';
import { QRCodeModal } from '../components/room/QRCodeModal';
import { SongSearchModal } from '../components/search/SongSearchModal';
import { NeonButton } from '../components/common/NeonButton';
import { useRoomStore } from '../store/useRoomStore';
import { useAuthStore } from '../store/useAuthStore';
import { useQueueStore } from '../store/useQueueStore';
import { usePlaybackStore, getLivePlaybackPosition } from '../store/usePlaybackStore';
import { useKeepAwakeHost } from '../hooks/useKeepAwakeHost';
import { useEchoRoom } from '../hooks/useEchoRoom';
import { useAutoLandscapeFullscreen } from '../hooks/useAutoLandscapeFullscreen';
import { backgroundPlayback } from '../services/backgroundPlayback';
import { roomApi } from '../api/roomApi';
import { queueApi } from '../api/queueApi';
import { playbackApi } from '../api/playbackApi';
import { autoExitRoomSession } from '../navigation/navigationRef';

type Props = NativeStackScreenProps<RootStackParamList, 'GuestRoom'>;

export const GuestRoomScreen: React.FC<Props> = ({ route, navigation }) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isTablet = windowWidth >= 768;
  const { roomCode } = route.params;
  const {
    currentRoom,
    members,
    setMembers,
    leaveRoom,
    setLastRoom,
  } = useRoomStore();
  const { memberId } = useAuthStore();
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

  const showQueueSidebar = (isTablet || windowWidth > windowHeight) && !isFullscreen;
  const [viewMode, setViewMode] = useState<'video' | 'progress'>('video');
  const [isMemberListVisible, setIsMemberListVisible] = useState(false);
  const [isQRCodeModalVisible, setIsQRCodeModalVisible] = useState(false);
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

  const [isInPip, setIsInPip] = useState(false);
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('onPictureInPictureModeChanged', (inPip: boolean) => {
      setIsInPip(inPip);
    });
    return () => sub.remove();
  }, []);

  const isPipMode = isInPip || (windowWidth > windowHeight && windowHeight < 320 && !isFullscreen);

  // Android PiP for guest when music is actively playing and on the video stage
  // Pause/Next actions in PiP will only be shown if host allowed guest playback control (canControlPlayback)
  useEffect(() => {
    const isPlaying = Boolean(currentPlaying && playbackState === 'playing');
    const pip = NativeModules.QueueMicPip as {
      setPipConfig?: (enabled: boolean, isPlaying: boolean, canControl: boolean) => void;
      setPipEnabled?: (enabled: boolean) => void;
    } | undefined;
    const shouldEnable = viewMode === 'video' && isPlaying;
    if (pip?.setPipConfig) {
      pip.setPipConfig(shouldEnable, playbackState === 'playing', canControlPlayback);
    } else {
      pip?.setPipEnabled?.(shouldEnable);
    }
    return () => {
      if (pip?.setPipConfig) {
        pip.setPipConfig(false, false, false);
      } else {
        pip?.setPipEnabled?.(false);
      }
    };
  }, [viewMode, playbackState, currentPlaying?.id, canControlPlayback]);

  const handlersRef = useRef({ handlePlayPause, handleSkip });
  useEffect(() => {
    handlersRef.current = { handlePlayPause, handleSkip };
  });

  useEffect(() => {
    const sub = backgroundPlayback.subscribe((event) => {
      if (!canControlPlayback) return;
      if (event === 'toggle') {
        handlersRef.current.handlePlayPause();
      } else if (event === 'skip') {
        handlersRef.current.handleSkip();
      }
    });
    return () => sub.remove();
  }, [canControlPlayback]);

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

  // Keep lastRoom updated in persistent storage so guest can rejoin after exiting
  useEffect(() => {
    if (roomCode) {
      setLastRoom({
        code: roomCode.toUpperCase(),
        name: currentRoom?.name || `QueueMic ${roomCode.toUpperCase()}`,
        nickname: useAuthStore.getState().nickname || 'Singer',
      });
    }
  }, [roomCode, currentRoom?.name, setLastRoom]);

  const handleLeave = () => {
    if (roomCode) {
      setLastRoom({
        code: roomCode.toUpperCase(),
        name: currentRoom?.name || `QueueMic ${roomCode.toUpperCase()}`,
        nickname: useAuthStore.getState().nickname || 'Singer',
      });
    }
    roomApi.leaveRoom(roomCode).catch(() => {});
    leaveRoom();
    navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
  };

  return (
    <Box flex={1} backgroundColor="mainBackground">
      <StatusBar hidden={isFullscreen} />

      {!isFullscreen && !isPipMode && (
        <>
          <HeaderBar
            title={currentRoom?.name || 'QueueMic Room'}
            subtitle="Guest View •"
            roomCode={roomCode}
            showTvBadge={true}
            tvBadgeColor="cyan"
            rightAction={
              <View style={styles.headerRightActions}>
                {/* QR Code Action Button */}
                <TouchableOpacity
                  onPress={() => setIsQRCodeModalVisible(true)}
                  activeOpacity={0.75}
                  hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                  style={[styles.headerActionBtn, styles.headerQrBtn]}
                >
                  <QrCode size={14} color="#06B6D4" strokeWidth={2.2} />
                  <Text style={styles.headerQrText}>QR</Text>
                </TouchableOpacity>

                {/* Members Count Pill */}
                <TouchableOpacity
                  onPress={() => setIsMemberListVisible(true)}
                  activeOpacity={0.75}
                  hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                  style={[styles.headerActionBtn, styles.headerMembersBtn]}
                >
                  <Users size={14} color="#A78BFA" strokeWidth={2.2} />
                  <Text style={styles.headerMembersText}>{members.length}</Text>
                </TouchableOpacity>

                {/* Exit Room Button */}
                <TouchableOpacity
                  onPress={handleLeave}
                  activeOpacity={0.75}
                  hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                  style={[styles.headerActionBtn, styles.headerLeaveBtn]}
                >
                  <LogOut size={15} color="#F87171" strokeWidth={2.2} />
                </TouchableOpacity>
              </View>
            }
          />

          {/* Real-time Connection Health Banner */}
          <ConnectionBanner />

          {/* Dual-View Switcher: Video Stage vs Live Progress */}
          <Box
            flexDirection="row"
            alignItems="center"
            justifyContent="center"
            paddingVertical="s"
            paddingHorizontal="m"
            backgroundColor="mainBackground"
            borderBottomWidth={1}
            borderBottomColor="surfaceBorder"
          >
            <Box
              flexDirection="row"
              backgroundColor="surfaceElevated"
              borderRadius="l"
              padding="xxs"
              borderWidth={1}
              borderColor="surfaceBorderLight"
            >
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setViewMode('video')}
                style={[
                  styles.tabBtn,
                  viewMode === 'video' && styles.tabBtnActive,
                ]}
              >
                <Tv
                  size={14}
                  color={viewMode === 'video' ? '#0A0A14' : theme.colors.textMuted}
                  strokeWidth={2.4}
                />
                <Text
                  style={[
                    styles.tabText,
                    viewMode === 'video' && styles.tabTextActive,
                  ]}
                >
                  Video Stage
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setViewMode('progress')}
                style={[
                  styles.tabBtn,
                  viewMode === 'progress' && styles.tabBtnActive,
                ]}
              >
                <Activity
                  size={14}
                  color={viewMode === 'progress' ? '#0A0A14' : theme.colors.textMuted}
                  strokeWidth={2.4}
                />
                <Text
                  style={[
                    styles.tabText,
                    viewMode === 'progress' && styles.tabTextActive,
                  ]}
                >
                  Live Progress
                </Text>
              </TouchableOpacity>
            </Box>
          </Box>
        </>
      )}

      {/* Responsive Multi-Pane Container (side-by-side on tablets / landscape, stacked on portrait phones) */}
      <Box flex={1} flexDirection={showQueueSidebar ? 'row' : 'column'}>
        {/* Left Column / Stage Pane */}
        <Box
          style={[
            showQueueSidebar && {
              width: isTablet && windowWidth <= windowHeight ? '52%' : '60%',
              alignSelf: 'flex-start',
            },
          ]}
        >
          {/* Embedded YouTube Karaoke Video Player Container:
              Kept mounted in DOM/native tree at all times to prevent YouTube player destruction on tab switch */}
          <Box
            style={
              viewMode === 'progress' && !isFullscreen && !isPipMode
                ? styles.playerHidden
                : !isFullscreen && !isPipMode
                ? styles.playerWrapperNormal
                : StyleSheet.absoluteFill
            }
            backgroundColor="black"
          >
            <HostVideoPlayer
              currentSong={currentPlaying}
              playbackState={playbackState}
              isFullscreen={isFullscreen || isPipMode}
              isPictureInPicture={isPipMode}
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

            {!isFullscreen && !isPipMode && (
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

          {/* Live Progress View Mode: Renders GuestPlaybackBar matching web */}
          {viewMode === 'progress' && !isFullscreen && !isPipMode && (
            <GuestPlaybackBar
              currentSong={currentPlaying}
              playbackState={playbackState}
              currentTimeSeconds={currentTimeSeconds}
              durationSeconds={durationSeconds}
              canControlPlayback={canControlPlayback}
              onPlayPause={canControlPlayback ? handlePlayPause : undefined}
              onSkip={canControlPlayback ? handleSkip : undefined}
              onToggleFullscreen={toggleFullscreen}
              isFullscreen={isFullscreen}
            />
          )}
        </Box>

        {/* Right Column / Queue Pane */}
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
      </Box>

      <SongSearchModal
        visible={isSearchModalVisible && !isPipMode}
        roomCode={roomCode}
        onClose={() => setIsSearchModalVisible(false)}
      />

      {/* QR Code Scannable Modal */}
      <QRCodeModal
        visible={isQRCodeModalVisible && !isPipMode}
        roomCode={roomCode}
        roomName={currentRoom?.name || 'QueueMic Room'}
        onClose={() => setIsQRCodeModalVisible(false)}
      />

      {/* Connected Members Bottom Sheet */}
      <MemberListSheet
        visible={isMemberListVisible && !isPipMode}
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
  playerHidden: {
    height: 0,
    opacity: 0,
    overflow: 'hidden',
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
  headerLeaveBtn: {
    width: 34,
    borderColor: 'rgba(239, 68, 68, 0.35)',
  },
  headerBtnShadow: {
    shadowOpacity: 0,
    elevation: 0,
  },
  tabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 10,
  },
  tabBtnActive: {
    backgroundColor: '#06B6D4',
    shadowOpacity: 0,
    elevation: 0,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
  },
  tabTextActive: {
    color: '#0A0A14',
    fontWeight: '800',
  },
});
