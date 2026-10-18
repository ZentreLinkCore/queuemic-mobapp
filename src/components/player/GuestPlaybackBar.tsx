import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Radio, Mic, Music, Play, Pause, SkipForward } from 'lucide-react-native';
import { AnimatedEqualizer } from '../common/AnimatedEqualizer';
import { KaraokeQueueItem, PlaybackState } from '../../types';

interface GuestPlaybackBarProps {
  currentSong: KaraokeQueueItem | null;
  playbackState: PlaybackState;
  currentTimeSeconds: number;
  durationSeconds: number;
  onToggleFullscreen?: () => void;
  isFullscreen?: boolean;
  canControlPlayback?: boolean;
  onPlayPause?: () => void;
  onSkip?: () => void;
}

const formatTime = (totalSecs: number = 0) => {
  if (isNaN(totalSecs) || totalSecs < 0) return '00:00';
  const mins = Math.floor(totalSecs / 60);
  const secs = Math.floor(totalSecs % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export const GuestPlaybackBar: React.FC<GuestPlaybackBarProps> = ({
  currentSong,
  playbackState,
  currentTimeSeconds = 0,
  durationSeconds = 0,
  canControlPlayback = false,
  onPlayPause,
  onSkip,
}) => {
  const isPlaying = playbackState === 'playing';
  const isBuffering = playbackState === 'buffering';
  const song = currentSong?.song;
  const totalDuration = durationSeconds > 0 ? durationSeconds : song?.durationSeconds || 0;
  const progressPercent =
    totalDuration > 0
      ? Math.min(100, Math.max(0, (currentTimeSeconds / totalDuration) * 100))
      : 0;

  if (!currentSong) {
    return (
      <View style={styles.wrapper}>
        <View style={styles.card}>
          <View style={styles.idleRow}>
            <View style={styles.idleDot} />
            <Text style={styles.idleText}>Stage is waiting for next song...</Text>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      <View style={styles.card}>
        {/* Top Header Row: Live TV Sync Indicator & Singer Badge */}
        <View style={styles.topRow}>
          <View style={styles.streamBadge}>
            {isPlaying ? (
              <AnimatedEqualizer isPlaying={true} color="#10B981" size="sm" />
            ) : (
              <View
                style={[
                  styles.statusDot,
                  isBuffering ? styles.statusDotBuffering : styles.statusDotPaused,
                ]}
              />
            )}
            <Radio
              size={14}
              color={isPlaying ? '#10B981' : isBuffering ? '#F59E0B' : '#94A3B8'}
              strokeWidth={2.4}
            />
            <Text
              style={[
                styles.statusLabel,
                { color: isPlaying ? '#10B981' : isBuffering ? '#F59E0B' : '#94A3B8' },
              ]}
            >
              {isPlaying ? 'LIVE TV SYNC' : isBuffering ? 'SYNCING...' : 'PAUSED'}
            </Text>
          </View>

          {currentSong?.singerName && (
            <View style={styles.singerPill}>
              <Mic size={12} color="#C084FC" strokeWidth={2.4} />
              <Text style={styles.singerName} numberOfLines={1}>
                {currentSong.singerName}
              </Text>
            </View>
          )}
        </View>

        {/* Middle Row: Album Art Thumbnail & Song Title / Artist */}
        <View style={styles.songRow}>
          {song?.thumbnailUrl ? (
            <Image
              source={{ uri: song.thumbnailUrl }}
              style={styles.thumbnail}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.thumbnailPlaceholder}>
              <Music size={22} color="#94A3B8" />
            </View>
          )}

          <View style={styles.songInfo}>
            <Text style={styles.songTitle} numberOfLines={1}>
              {song?.title || 'Unknown Title'}
            </Text>
            <Text style={styles.artistName} numberOfLines={1}>
              {song?.artist || 'YouTube'}
            </Text>
          </View>
        </View>

        {/* Synchronized Gradient Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={styles.progressBarTrack}>
            <LinearGradient
              colors={['#8B5CF6', '#EC4899', '#06B6D4']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.progressBarFill, { width: `${progressPercent}%` }]}
            />
          </View>
          <View style={styles.timeRow}>
            <Text style={styles.timeText}>{formatTime(currentTimeSeconds)}</Text>
            <Text style={styles.timeText}>{formatTime(totalDuration)}</Text>
          </View>
        </View>

        {/* Optional Guest Controls (if allowed by room host) */}
        {canControlPlayback && (
          <View style={styles.guestControlsRow}>
            {onPlayPause && (
              <TouchableOpacity
                onPress={onPlayPause}
                style={styles.guestControlBtn}
                activeOpacity={0.8}
              >
                {isPlaying ? (
                  <Pause size={13} color="#FFFFFF" strokeWidth={2.4} />
                ) : (
                  <Play size={13} color="#FFFFFF" strokeWidth={2.4} />
                )}
                <Text style={styles.guestControlText}>
                  {isPlaying ? 'Pause' : 'Play'}
                </Text>
              </TouchableOpacity>
            )}

            {onSkip && (
              <TouchableOpacity
                onPress={onSkip}
                style={styles.guestControlBtn}
                activeOpacity={0.8}
              >
                <SkipForward size={13} color="#FFFFFF" strokeWidth={2.4} />
                <Text style={styles.guestControlText}>Skip</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
  },
  card: {
    backgroundColor: '#111222',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  streamBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusDotBuffering: {
    backgroundColor: '#F59E0B',
  },
  statusDotPaused: {
    backgroundColor: '#94A3B8',
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  singerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
    backgroundColor: 'rgba(139, 92, 246, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.32)',
  },
  singerName: {
    fontSize: 12,
    fontWeight: '800',
    color: '#C084FC',
  },
  songRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 14,
    marginBottom: 16,
  },
  thumbnail: {
    width: 52,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  thumbnailPlaceholder: {
    width: 52,
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  songInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  songTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  artistName: {
    fontSize: 13,
    fontWeight: '500',
    color: '#94A3B8',
    marginTop: 3,
  },
  progressContainer: {
    width: '100%',
  },
  progressBarTrack: {
    width: '100%',
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  timeText: {
    color: '#94A3B8',
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontWeight: '600',
  },
  idleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
  },
  idleDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#64748B',
  },
  idleText: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '600',
  },
  guestControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingTop: 12,
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  guestControlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  guestControlText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
