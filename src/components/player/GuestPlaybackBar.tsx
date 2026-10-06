import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors } from '../../theme/colors';
import { GlassCard } from '../common/GlassCard';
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
  onToggleFullscreen,
  isFullscreen = false,
  canControlPlayback = false,
  onPlayPause,
  onSkip,
}) => {
  const isPlaying = playbackState === 'playing';
  const isBuffering = playbackState === 'buffering';
  const progressPercent =
    durationSeconds > 0
      ? Math.min(100, Math.max(0, (currentTimeSeconds / durationSeconds) * 100))
      : 0;

  return (
    <GlassCard style={styles.container} highlight={isPlaying}>
      {/* Top Header: Stream Status & Song Title */}
      <View style={styles.topRow}>
        <View
          style={[
            styles.statusDot,
            isPlaying
              ? styles.statusDotLive
              : isBuffering
              ? styles.statusDotBuffering
              : styles.statusDotPaused,
          ]}
        />
        <View style={styles.titleContainer}>
          <Text style={styles.statusLabel}>
            {isPlaying
              ? 'LIVE TV STREAM'
              : isBuffering
              ? 'SYNCING STREAM...'
              : 'PAUSED BY HOST'}
          </Text>
          {currentSong ? (
            <Text style={styles.songTitle} numberOfLines={1}>
              {currentSong.song?.title || 'Karaoke Track'}
            </Text>
          ) : (
            <Text style={styles.idleText}>Waiting for next song to start...</Text>
          )}
        </View>
      </View>

      {/* Progress Bar Section */}
      <View style={styles.progressSection}>
        <Text style={styles.timeText}>{formatTime(currentTimeSeconds)}</Text>
        <View style={styles.progressBarTrack}>
          <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
        </View>
        <Text style={styles.timeText}>
          {durationSeconds > 0 ? formatTime(durationSeconds) : '--:--'}
        </Text>
      </View>

      {/* Guest Playback Controls (Active if allowed in Room Settings) */}
      {canControlPlayback && currentSong && (
        <View style={styles.controlsRow}>
          {onPlayPause && (
            <TouchableOpacity
              onPress={onPlayPause}
              style={[styles.ctrlBtn, isPlaying ? styles.pauseBtn : styles.playBtn]}
              activeOpacity={0.8}
            >
              <Text style={styles.ctrlIcon}>{isPlaying ? '⏸' : '▶'}</Text>
              <Text style={styles.ctrlText}>{isPlaying ? 'Pause' : 'Play'}</Text>
            </TouchableOpacity>
          )}

          {onSkip && (
            <TouchableOpacity
              onPress={onSkip}
              style={[styles.ctrlBtn, styles.skipBtn]}
              activeOpacity={0.8}
            >
              <Text style={styles.ctrlIcon}>⏭</Text>
              <Text style={styles.ctrlText}>Next Song</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Bottom Info Row: On Stage Singer (Left) + Fullscreen Button (Right) */}
      <View style={styles.bottomRow}>
        <View style={styles.singerInfo}>
          <Text style={styles.singerIcon}>🎤</Text>
          <Text style={styles.singerText} numberOfLines={1}>
            {currentSong?.singerName ? (
              <>
                On Stage: <Text style={styles.singerHighlight}>{currentSong.singerName}</Text>
              </>
            ) : (
              'Karaoke Party Live'
            )}
          </Text>
        </View>

        {onToggleFullscreen && (
          <TouchableOpacity
            onPress={onToggleFullscreen}
            style={styles.fullscreenBtn}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.fullscreenText}>
              {isFullscreen ? '⊡ Exit Fullscreen' : '⛶ Fullscreen'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </GlassCard>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 14,
    marginVertical: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 10,
  },
  titleContainer: {
    flex: 1,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statusDotLive: {
    backgroundColor: colors.success,
    shadowColor: colors.success,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 6,
    elevation: 4,
  },
  statusDotBuffering: {
    backgroundColor: colors.accent,
  },
  statusDotPaused: {
    backgroundColor: colors.warning,
  },
  statusLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: colors.textMuted,
    letterSpacing: 0.8,
  },
  songTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
    marginTop: 2,
  },
  idleText: {
    fontSize: 12,
    color: colors.textSubtle,
    marginTop: 2,
  },
  progressSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 4,
  },
  timeText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    minWidth: 36,
  },
  progressBarTrack: {
    flex: 1,
    height: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.secondary,
    borderRadius: 3,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginTop: 8,
    marginBottom: 4,
  },
  ctrlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
    gap: 6,
    minWidth: 105,
    borderWidth: 1,
  },
  playBtn: {
    backgroundColor: 'rgba(6, 182, 212, 0.2)',
    borderColor: colors.secondary,
  },
  pauseBtn: {
    backgroundColor: 'rgba(234, 179, 8, 0.2)',
    borderColor: colors.warning,
  },
  skipBtn: {
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    borderColor: colors.primary,
  },
  ctrlIcon: {
    fontSize: 14,
    color: '#FFFFFF',
  },
  ctrlText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  singerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
    gap: 6,
  },
  singerIcon: {
    fontSize: 12,
  },
  singerText: {
    fontSize: 12,
    color: colors.textMuted,
  },
  singerHighlight: {
    color: colors.accent,
    fontWeight: '800',
  },
  fullscreenBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  fullscreenText: {
    color: colors.secondary,
    fontSize: 11,
    fontWeight: '700',
  },
});
