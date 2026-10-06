import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as ScreenOrientation from 'expo-screen-orientation';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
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
import { queueApi } from '../api/queueApi';
import { playbackApi } from '../api/playbackApi';
import { roomApi } from '../api/roomApi';
import { autoExitRoomSession } from '../navigation/navigationRef';
import { RoomMember } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'HostPlayer'>;

// How often the host re-reports its position while playing (guests also correct drift locally in between)
const HEARTBEAT_INTERVAL_MS = 4000;

export const HostPlayerScreen: React.FC<Props> = ({ route, navigation }) => {
  const { roomCode } = route.params;
  const {
    currentRoom,
    members,
    setMembers,
    isQrModalVisible,
    setQrModalVisible,
    isMemberListVisible,
    setMemberListVisible,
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
    togglePlayPause,
    toggleFullscreen,
    setState: setPlaybackState,
  } = usePlaybackStore();

  const [targetMemberForTransfer, setTargetMemberForTransfer] = useState<RoomMember | null>(null);
  const [seekTarget, setSeekTarget] = useState<number | null>(null);
  const [isSearchModalVisible, setIsSearchModalVisible] = useState(false);

  // Keep TV/Host screen awake during playback
  useKeepAwakeHost(true);
  useEchoRoom(roomCode, true);

  // Reset playback timestamp when current playing song changes or is empty
  useEffect(() => {
    resetPlayback();
  }, [currentPlaying?.id]);

  // Allow phone to naturally rotate based on device orientation sensor
  useEffect(() => {
    ScreenOrientation.unlockAsync().catch(() => {});
    return () => {
      ScreenOrientation.unlockAsync().catch(() => {});
    };
  }, []);

  // Queue, now-playing and the resume position are loaded by useEchoRoom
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

  // Host playback heartbeat: first report as soon as the video is actually running (guests hold at the
  // song start until then), then every HEARTBEAT_INTERVAL_MS while playing
  useEffect(() => {
    if (playbackState !== 'playing' || !currentPlaying) return;
    const queueItemId = currentPlaying.id;
    let lastSentAt = 0;

    const interval = setInterval(() => {
      if (usePlaybackStore.getState().currentTimeSeconds <= 0) return;
      if (Date.now() - lastSentAt < HEARTBEAT_INTERVAL_MS) return;
      lastSentAt = Date.now();
      playbackApi.updatePlaybackState(roomCode, 'playing', getLivePlaybackPosition(), queueItemId).catch(() => {});
    }, 500);

    return () => clearInterval(interval);
  }, [playbackState, currentPlaying?.id, roomCode]);

  const nextSong = queue.length > 0 ? queue[0] : null;

  const handleTransferHost = () => {
    if (targetMemberForTransfer) {
      setTargetMemberForTransfer(null);
      setMemberListVisible(false);
      // Transfer to guest room view
      navigation.replace('GuestRoom', { roomCode });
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
    playbackApi.updatePlaybackState(roomCode, playbackState, seconds, currentPlaying?.id).catch((err) => {
      console.warn('⚠️ [Update Seek Error]:', err);
    });
  };

  const handleSkip = async () => {
    skipSong();
    try {
      await playbackApi.skipSong(roomCode);
    } catch (err) {
      console.warn('⚠️ [Skip Song API Error]:', err);
    }
  };

  const handleMoveItem = async (queueId: number, direction: 'up' | 'down') => {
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
    <View style={styles.container}>
      <StatusBar hidden={isFullscreen} />
      {!isFullscreen && (
        <HeaderBar
          title={currentRoom?.name || 'QueueMic Host'}
          subtitle={`Host TV Control • Code: ${roomCode}`}
          rightAction={
            <View style={styles.headerActions}>
              <TouchableOpacity
                onPress={() => setQrModalVisible(true)}
                style={styles.qrBadge}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
              >
                <Text style={styles.qrText}>QR 📱</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setMemberListVisible(true)}
                style={styles.membersBadge}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
              >
                <Text style={styles.membersText}>👥 {members.length}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => navigation.navigate('Settings', { roomCode })}
                style={styles.settingsBtn}
                activeOpacity={0.7}
                hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
              >
                <Text style={styles.settingsIcon}>⚙️</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      {/* Embedded Edge-to-Edge Video Lyrics Player & Controls Deck */}
      <View style={!isFullscreen ? styles.playerWrapperNormal : StyleSheet.absoluteFill}>
        <HostVideoPlayer
          currentSong={currentPlaying}
          playbackState={playbackState}
          isFullscreen={isFullscreen}
          onSongEnd={handleSkip}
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
      </View>

      {/* Queue List (Retained in memory with zero remount latency) */}
      <View style={isFullscreen ? styles.hidden : styles.flex1}>
        <FlatList
          data={queue}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.content}
          ListHeaderComponent={
            <View>
              {/* Up Next Banner */}
              <NextUpOverlay nextItem={nextSong} />

              <View style={styles.queueHeaderRow}>
                <View>
                  <Text style={styles.queueTitle}>Host Queue Management</Text>
                  <Text style={styles.queueSubtitle}>Move up/down or remove items</Text>
                </View>
                <NeonButton
                  title="+ Add Song"
                  size="sm"
                  onPress={() => setIsSearchModalVisible(true)}
                />
              </View>
            </View>
          }
          renderItem={({ item, index }) => (
            <QueueItemCard
              item={item}
              isHost={true}
              canMoveUp={index > 0}
              canMoveDown={index < queue.length - 1}
              onMoveUp={() => handleMoveItem(item.id, 'up')}
              onMoveDown={() => handleMoveItem(item.id, 'down')}
              onRemove={() => handleRemoveItem(item.id)}
            />
          )}
          ListEmptyComponent={
            <EmptyQueueState
              onSearchPress={() => setIsSearchModalVisible(true)}
            />
          }
        />
      </View>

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
        onClose={() => setQrModalVisible(false)}
      />

      <MemberListSheet
        visible={isMemberListVisible}
        members={members}
        onClose={() => setMemberListVisible(false)}
        onTransferHostClick={(member) => setTargetMemberForTransfer(member)}
        isCurrentUserHost={true}
      />

      <TransferHostModal
        visible={!!targetMemberForTransfer}
        targetMember={targetMemberForTransfer}
        onConfirm={handleTransferHost}
        onCancel={() => setTargetMemberForTransfer(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex1: {
    flex: 1,
  },
  hidden: {
    display: 'none',
  },
  playerWrapperNormal: {
    paddingHorizontal: 0,
    paddingTop: 0,
    backgroundColor: '#000000',
  },
  content: {
    padding: 16,
    paddingTop: 8,
    paddingBottom: 40,
  },
  fullscreenContent: {
    padding: 0,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qrBadge: {
    backgroundColor: 'rgba(6, 182, 212, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.secondary,
  },
  qrText: {
    color: colors.secondary,
    fontWeight: '800',
    fontSize: 12,
  },
  membersBadge: {
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  membersText: {
    color: colors.primary,
    fontWeight: '800',
    fontSize: 12,
  },
  settingsBtn: {
    padding: 6,
  },
  settingsIcon: {
    fontSize: 18,
  },
  queueHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 12,
  },
  queueTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  queueSubtitle: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
});
