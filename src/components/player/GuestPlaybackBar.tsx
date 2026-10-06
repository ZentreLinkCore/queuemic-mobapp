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
    <View style={styles.container}>
      {/* Top Header: Live TV Stream Indicator & On Stage Singer */}
      <View style={styles.topRow}>
        <View style={styles.streamBadge}>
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
          <Text style={styles.statusLabel}>
            {isPlaying
              ? 'LIVE TV SYNC'
              : isBuffering
              ? 'SYNCING...'
              : 'PAUSED'}
          </Text>
        </View>

        {currentSong?.singerName ? (
          <View style={styles.singerBadge}>
            <Text style={styles.singerIcon}>🎤</Text>
            <Text style={styles.singerText} numberOfLines={1}>
              On Stage: <Text style={styles.singerHighlight}>{currentSong.singerName}</Text>
            </Text>
          </View>
        ) : (
          <Text style={styles.idleSingerText}>QueueMic Live</Text>
        )}
      </View>

      {/* Song Title */}
      <View style={styles.titleRow}>
        {currentSong ? (
          <Text style={styles.songTitle} numberOfLines={1}>
            {currentSong.song?.title || 'Karaoke Track'}
          </Text>
        ) : (
          <Text style={styles.idleText}>Waiting for the next song to start...</Text>
        )}
      </View>

      {/* Real-time Synchronized Scrubber */}
      <View style={styles.progressSection}>
        <Text style={styles.timeText}>{formatTime(currentTimeSeconds)}</Text>
        <View style={styles.progressBarTrack}>
          <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
          <View style={[styles.scrubberThumb, { left: `${Math.max(0, progressPercent - 1)}%` }]} />
        </View>
        <Text style={styles.timeText}>
          {durationSeconds > 0 ? formatTime(durationSeconds) : '--:--'}
        </Text>
      </View>

      {/* Bottom Action Row */}
      <View style={styles.bottomRow}>
        {/* Guest Controls (Active if allowed in Room Settings) */}
        {canControlPlayback && currentSong ? (
          <View style={styles.controlsRow}>
            {onPlayPause && (
              <TouchableOpacity
                onPress={onPlayPause}
                style={[styles.heroPlayBtn, isPlaying ? styles.heroPauseBtn : styles.heroPlayBtnActive]}
                activeOpacity={0.8}
              >
                <Text style={styles.heroPlayIcon}>{isPlaying ? '⏸' : '▶'}</Text>
                <Text style={styles.heroPlayText}>{isPlaying ? 'Pause' : 'Play'}</Text>
              </TouchableOpacity>
            )}

            {onSkip && (
              <TouchableOpacity
                onPress={onSkip}
                style={styles.skipPillBtn}
                activeOpacity={0.8}
              >
                <Text style={styles.skipPillIcon}>⏭</Text>
                <Text style={styles.skipPillText}>Next</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.statusTip}>
            <Text style={styles.statusTipText}>🎧 Audio & video synced with TV</Text>
          </View>
        )}

        {/* Fullscreen Button */}
        {onToggleFullscreen && (
          <TouchableOpacity
            onPress={onToggleFullscreen}
            style={styles.fullscreenBtn}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.fullscreenText}>
              {isFullscreen ? '⊡ Exit' : '⛶ Fullscreen'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'rgba(12, 12, 22, 0.96)',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  streamBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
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
  singerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  singerIcon: {
    fontSize: 11,
  },
  singerText: {
    fontSize: 11,
    color: colors.textMuted,
  },
  singerHighlight: {
    color: colors.accent,
    fontWeight: '800',
  },
  idleSingerText: {
    fontSize: 11,
    color: colors.textSubtle,
    fontWeight: '600',
  },
  titleRow: {
    marginBottom: 10,
  },
  songTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  idleText: {
    fontSize: 12,
    color: colors.textSubtle,
  },
  progressSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  timeText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    minWidth: 38,
  },
  progressBarTrack: {
    flex: 1,
    height: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 3,
    position: 'relative',
    justifyContent: 'center',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.secondary,
    borderRadius: 3,
  },
  scrubberThumb: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#FFFFFF',
    top: -2.5,
    marginLeft: -4,
    shadowColor: colors.secondary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 4,
    elevation: 4,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroPlayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 6,
    minWidth: 90,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 5,
  },
  heroPlayBtnActive: {
    backgroundColor: colors.secondary,
    shadowColor: colors.secondary,
  },
  heroPauseBtn: {
    backgroundColor: '#F59E0B',
    shadowColor: '#F59E0B',
  },
  heroPlayIcon: {
    fontSize: 14,
    color: '#0A0A0F',
    fontWeight: '900',
  },
  heroPlayText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0A0A0F',
    letterSpacing: 0.6,
  },
  skipPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(139, 92, 246, 0.18)',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(139, 92, 246, 0.35)',
    gap: 4,
  },
  skipPillIcon: {
    fontSize: 13,
    color: colors.primary,
  },
  skipPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primary,
  },
  statusTip: {
    flex: 1,
  },
  statusTipText: {
    fontSize: 11,
    color: colors.textSubtle,
    fontWeight: '600',
  },
  fullscreenBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  fullscreenText: {
    color: colors.secondary,
    fontSize: 11,
    fontWeight: '800',
  },
});
