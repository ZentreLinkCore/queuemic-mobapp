import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as ScreenOrientation from 'expo-screen-orientation';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/types';
import { colors } from '../theme/colors';
import { HeaderBar } from '../components/common/HeaderBar';
import { HostVideoPlayer } from '../components/player/HostVideoPlayer';
import { GuestPlaybackBar } from '../components/player/GuestPlaybackBar';
import { QueueItemCard } from '../components/queue/QueueItemCard';
import { EmptyQueueState } from '../components/queue/EmptyQueueState';
import { MemberListSheet } from '../components/room/MemberListSheet';
import { SongSearchModal } from '../components/search/SongSearchModal';
import { GlassCard } from '../components/common/GlassCard';
import { NeonButton } from '../components/common/NeonButton';
import { useRoomStore } from '../store/useRoomStore';
import { useQueueStore } from '../store/useQueueStore';
import { usePlaybackStore, getLivePlaybackPosition } from '../store/usePlaybackStore';
import { useKeepAwakeHost } from '../hooks/useKeepAwakeHost';
import { useEchoRoom } from '../hooks/useEchoRoom';
import { roomApi } from '../api/roomApi';
import { playbackApi } from '../api/playbackApi';
import { autoExitRoomSession } from '../navigation/navigationRef';

type Props = NativeStackScreenProps<RootStackParamList, 'GuestRoom'>;

export const GuestRoomScreen: React.FC<Props> = ({ route, navigation }) => {
  const { roomCode } = route.params;
  const { currentRoom, members, setMembers, isMemberListVisible, setMemberListVisible, leaveRoom } =
    useRoomStore();
  const { currentPlaying, queue } = useQueueStore();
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

  // Search opens as a modal, not a pushed screen: a pushed screen takes this screen's WebView out of
  // the window and iOS/Android pause its video until the guest comes back
  const [isSearchModalVisible, setIsSearchModalVisible] = useState(false);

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

  // Queue, now-playing and the host's position are loaded by useEchoRoom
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
          err?.status === 404 ||
          err?.message?.includes('not found') ||
          err?.message?.includes('closed')
        ) {
          autoExitRoomSession('This party room no longer exists or has ended.');
        }
      });
  }, [roomCode]);

  const nextSong = queue.length > 0 ? queue[0] : null;
  const isPlaying = playbackState === 'playing';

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

  const handleLeave = () => {
    // Free the seat on the server so others' member lists drop this guest; rejoining reuses it
    roomApi.leaveRoom(roomCode).catch(() => {});
    leaveRoom();
    navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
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

      {/* Embedded YouTube Karaoke Video Player (Host Controlled Stream) */}
      <View style={!isFullscreen ? styles.playerWrapperNormal : StyleSheet.absoluteFill}>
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
              {/* Synchronized Guest Playback Progress Bar */}
              <GuestPlaybackBar
                currentSong={currentPlaying}
                playbackState={playbackState}
                currentTimeSeconds={currentTimeSeconds}
                durationSeconds={durationSeconds}
                onToggleFullscreen={toggleFullscreen}
                isFullscreen={isFullscreen}
                canControlPlayback={canControlPlayback}
                onPlayPause={canControlPlayback ? handlePlayPause : undefined}
                onSkip={canControlPlayback ? handleSkip : undefined}
              />

              <View style={styles.queueHeaderRow}>
                <View>
                  <Text style={styles.queueTitle}>Up Next in Queue</Text>
                  <Text style={styles.queueSubtitle}>{queue.length} songs waiting</Text>
                </View>

                <NeonButton
                  title="+ Add Song"
                  size="sm"
                  onPress={() => setIsSearchModalVisible(true)}
                />
              </View>
            </View>
          }
          renderItem={({ item }) => (
            <QueueItemCard item={item} isHost={false} />
          )}
          ListEmptyComponent={
            <EmptyQueueState
              onSearchPress={() => setIsSearchModalVisible(true)}
            />
          }
        />
      </View>

      <SongSearchModal
        visible={isSearchModalVisible}
        roomCode={roomCode}
        onClose={() => setIsSearchModalVisible(false)}
      />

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
