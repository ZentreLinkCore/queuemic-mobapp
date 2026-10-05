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
import { usePlaybackStore } from '../store/usePlaybackStore';
import { useKeepAwakeHost } from '../hooks/useKeepAwakeHost';
import { useEchoRoom } from '../hooks/useEchoRoom';
import { queueApi } from '../api/queueApi';
import { playbackApi } from '../api/playbackApi';
import { RoomMember } from '../types';

type Props = NativeStackScreenProps<RootStackParamList, 'HostPlayer'>;

export const HostPlayerScreen: React.FC<Props> = ({ route, navigation }) => {
  const { roomCode } = route.params;
  const {
    currentRoom,
    members,
    isQrModalVisible,
    setQrModalVisible,
    isMemberListVisible,
    setMemberListVisible,
  } = useRoomStore();

  const { currentPlaying, queue, setQueue, setCurrentPlaying, moveItem, removeFromQueue, skipSong } = useQueueStore();
  const {
    state: playbackState,
    isFullscreen,
    currentTimeSeconds,
    durationSeconds,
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
  useEchoRoom(roomCode);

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

  useEffect(() => {
    queueApi
      .getQueue(roomCode)
      .then((res) => {
        if (res.success && res.data) {
          if (!currentPlaying && res.data.length > 0) {
            setCurrentPlaying(res.data[0]);
            setQueue(res.data.slice(1));
          } else {
            setQueue(res.data);
          }
        }
      })
      .catch((err) => console.warn('⚠️ [Load Queue Error]:', err));
  }, [roomCode]);

  const nextSong = queue.length > 0 ? queue[0] : null;

  const handleTransferHost = () => {
    if (targetMemberForTransfer) {
      setTargetMemberForTransfer(null);
      setMemberListVisible(false);
      // Transfer to guest room view
      navigation.replace('GuestRoom', { roomCode });
    }
  };

  const handleSeek = (seconds: number) => {
    setCurrentTime(seconds);
    setSeekTarget(seconds);
  };

  return (
    <View style={styles.container}>
      <StatusBar hidden={isFullscreen} />
      {!isFullscreen && (
        <HeaderBar
          title={currentRoom?.name || 'Party Room (Host Mode)'}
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

      {/* Embedded Video Lyrics Output (Preserved seamlessly without resetting on Fullscreen toggle) */}
      <View style={!isFullscreen ? styles.playerWrapperNormal : StyleSheet.absoluteFill}>
        <HostVideoPlayer
          currentSong={currentPlaying}
          playbackState={playbackState}
          isFullscreen={isFullscreen}
          onSongEnd={skipSong}
          onPlaybackStateChange={setPlaybackState}
          onToggleFullscreen={toggleFullscreen}
          onPlayPause={togglePlayPause}
          onSkip={skipSong}
          onSeek={handleSeek}
          seekTarget={seekTarget}
          nextSong={nextSong}
          currentTimeSeconds={currentTimeSeconds}
          durationSeconds={durationSeconds}
          onTimeUpdate={(c, d) => {
            setCurrentTime(c);
            setDuration(d);
          }}
        />
      </View>

      {/* Queue List (Retained in memory with zero remount latency) */}
      <View style={isFullscreen ? styles.hidden : styles.flex1}>
        <FlatList
          data={queue}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.content}
          ListHeaderComponent={
            <View>
              {/* Playback Control HUD */}
              <PlaybackControls
                playbackState={playbackState}
                onPlayPause={togglePlayPause}
                onSkip={skipSong}
                onSeek={handleSeek}
                onToggleFullscreen={toggleFullscreen}
                isFullscreen={false}
                currentTimeSeconds={currentTimeSeconds}
                durationSeconds={durationSeconds}
              />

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
              onMoveUp={() => moveItem(item.id, 'up')}
              onMoveDown={() => moveItem(item.id, 'down')}
              onRemove={() => removeFromQueue(item.id)}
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
        roomName={currentRoom?.name || 'Karaoke Party'}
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
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  content: {
    padding: 16,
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
