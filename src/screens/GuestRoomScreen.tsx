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
import { QueueItemCard } from '../components/queue/QueueItemCard';
import { EmptyQueueState } from '../components/queue/EmptyQueueState';
import { MemberListSheet } from '../components/room/MemberListSheet';
import { NeonButton } from '../components/common/NeonButton';
import { useRoomStore } from '../store/useRoomStore';
import { useQueueStore } from '../store/useQueueStore';
import { usePlaybackStore } from '../store/usePlaybackStore';
import { useKeepAwakeHost } from '../hooks/useKeepAwakeHost';
import { useEchoRoom } from '../hooks/useEchoRoom';
import { queueApi } from '../api/queueApi';

type Props = NativeStackScreenProps<RootStackParamList, 'GuestRoom'>;

export const GuestRoomScreen: React.FC<Props> = ({ route, navigation }) => {
  const { roomCode } = route.params;
  const { currentRoom, members, isMemberListVisible, setMemberListVisible, leaveRoom } =
    useRoomStore();
  const { currentPlaying, queue, setQueue, setCurrentPlaying, skipSong } = useQueueStore();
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

  const [seekTarget, setSeekTarget] = useState<number | null>(null);

  useKeepAwakeHost(true);
  useEchoRoom(roomCode);

  // Reset playback timestamp when current playing song changes
  useEffect(() => {
    resetPlayback();
  }, [currentPlaying?.id]);

  // Enable device rotation for fullscreen video experience
  useEffect(() => {
    ScreenOrientation.unlockAsync().catch(() => {});
    return () => {
      ScreenOrientation.unlockAsync().catch(() => {});
    };
  }, []);

  // Fetch initial queue and current song on room entry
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
      .catch((err) => console.warn('⚠️ [Load Guest Queue Error]:', err));
  }, [roomCode]);

  const nextSong = queue.length > 0 ? queue[0] : null;

  const handleSeek = (seconds: number) => {
    setCurrentTime(seconds);
    setSeekTarget(seconds);
  };

  const handleLeave = () => {
    leaveRoom();
    navigation.replace('Home');
  };

  return (
    <View style={styles.container}>
      <StatusBar hidden={isFullscreen} />

      {!isFullscreen && (
        <HeaderBar
          title={currentRoom?.name || 'Karaoke Party'}
          subtitle={`Guest View • Room Code: ${roomCode}`}
          rightAction={
            <View style={styles.headerActions}>
              <TouchableOpacity
                onPress={() => setMemberListVisible(true)}
                style={styles.membersBadge}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
              >
                <Text style={styles.membersText}>👥 {members.length}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleLeave}
                style={styles.leaveBtn}
                activeOpacity={0.7}
                hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
              >
                <Text style={styles.leaveText}>Exit</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      {/* Embedded YouTube Karaoke Video Player */}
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

      {/* Queue List */}
      <View style={isFullscreen ? styles.hidden : styles.flex1}>
        <FlatList
          data={queue}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.content}
          ListHeaderComponent={
            <View>
              {/* Playback Control HUD for Guest */}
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

              <View style={styles.queueHeaderRow}>
                <View>
                  <Text style={styles.queueTitle}>Up Next in Queue</Text>
                  <Text style={styles.queueSubtitle}>{queue.length} songs waiting</Text>
                </View>

                <NeonButton
                  title="+ Add Song"
                  size="sm"
                  onPress={() => navigation.navigate('SongSearch', { roomCode })}
                />
              </View>
            </View>
          }
          renderItem={({ item }) => (
            <QueueItemCard item={item} isHost={false} />
          )}
          ListEmptyComponent={
            <EmptyQueueState
              onSearchPress={() => navigation.navigate('SongSearch', { roomCode })}
            />
          }
        />
      </View>

      {/* Connected Members Bottom Sheet */}
      <MemberListSheet
        visible={isMemberListVisible}
        members={members}
        onClose={() => setMemberListVisible(false)}
        isCurrentUserHost={false}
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
    paddingBottom: 28,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  membersBadge: {
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borderHighlight,
  },
  membersText: {
    color: colors.primary,
    fontWeight: '800',
    fontSize: 12,
  },
  leaveBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  leaveText: {
    color: colors.error,
    fontWeight: '700',
    fontSize: 13,
  },
  queueHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 14,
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
