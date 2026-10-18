import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Play, Pause, SkipForward, RotateCcw, Maximize2, Minimize2 } from 'lucide-react-native';
import { colors } from '../../theme/colors';
import { KaraokeQueueItem, PlaybackState } from '../../types';
import { triggerHaptic, HapticStyle } from '../../utils/haptics';

import { SongDetailsModal } from './SongDetailsModal';
import { AnimatedEqualizer } from '../common/AnimatedEqualizer';

interface PlaybackControlsProps {
  currentSong?: KaraokeQueueItem | null;
  playbackState: PlaybackState;
  onPlayPause?: () => void;
  onSkip?: () => void;
  onRestart?: () => void;
  onSeek?: (seconds: number) => void;
  onToggleFullscreen?: () => void;
  isFullscreen?: boolean;
  currentTimeSeconds?: number;
  durationSeconds?: number;
  canControlPlayback?: boolean;
  isHost?: boolean;
}

const formatTime = (totalSecs: number = 0) => {
  if (isNaN(totalSecs) || totalSecs < 0) return '00:00';
  const mins = Math.floor(totalSecs / 60);
  const secs = Math.floor(totalSecs % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export const PlaybackControls: React.FC<PlaybackControlsProps> = ({
  currentSong,
  playbackState,
  onPlayPause,
  onSkip,
  onRestart,
  onSeek,
  onToggleFullscreen,
  isFullscreen = false,
  currentTimeSeconds = 0,
  durationSeconds = 0,
  canControlPlayback = true,
  isHost = false,
}) => {
  const [isDetailsVisible, setIsDetailsVisible] = React.useState(false);
  const isPlaying = playbackState === 'playing';
  const isBuffering = playbackState === 'buffering';
  const progressPercent =
    durationSeconds > 0
      ? Math.min(100, Math.max(0, (currentTimeSeconds / durationSeconds) * 100))
      : 0;
  const [trackWidth, setTrackWidth] = React.useState(1);

  const handleSkipPress = () => {
    triggerHaptic(HapticStyle.Medium);
    onSkip?.();
  };

  const handleTrackPress = (event: any) => {
    if (!onSeek || !canControlPlayback || durationSeconds <= 0 || trackWidth <= 0) return;
    const touchX = Math.max(0, Math.min(event.nativeEvent.locationX, trackWidth));
    const targetSeconds = Math.floor((touchX / trackWidth) * durationSeconds);
    onSeek(targetSeconds);
  };

  const rawSinger = currentSong?.singerName || (currentSong as any)?.singer_name;
  const singerName = rawSinger ? String(rawSinger) : null;
  const songTitle = currentSong?.song?.title || (currentSong ? 'Karaoke Track' : null);
  const songArtist = currentSong?.song?.artist;

  return (
    <View style={styles.container}>
      {/* Top Header: Live Status Indicator & On Stage Singer */}
      <View style={styles.topRow}>
        <View style={styles.streamBadge}>
          {isPlaying ? (
            <AnimatedEqualizer isPlaying={true} color="#10B981" />
          ) : (
            <View
              style={[
                styles.statusDot,
                isBuffering ? styles.statusDotBuffering : styles.statusDotPaused,
              ]}
            />
          )}
          <Text style={styles.statusLabel}>
            {isPlaying
              ? (isHost ? 'STAGE LIVE' : 'LIVE TV SYNC')
              : isBuffering
              ? (isHost ? 'TUNING...' : 'SYNCING...')
              : 'PAUSED'}
          </Text>
        </View>

        {singerName ? (
          <TouchableOpacity
            style={styles.singerBadge}
            activeOpacity={0.7}
            onPress={() => currentSong && setIsDetailsVisible(true)}
          >
            <Text style={styles.singerIcon}>🎤</Text>
            <Text style={styles.singerText} numberOfLines={1}>
              On Stage: <Text style={styles.singerHighlight}>{singerName}</Text>
            </Text>
          </TouchableOpacity>
        ) : (
          <Text style={styles.idleSingerText}>QueueMic Live</Text>
        )}
      </View>

      {/* Song Title & Artist Meta (Clickable to view full details) */}
      <TouchableOpacity
        style={styles.titleRow}
        activeOpacity={currentSong ? 0.7 : 1}
        onPress={() => currentSong && setIsDetailsVisible(true)}
      >
        {songTitle ? (
          <View style={styles.titleMetaContainer}>
            <Text style={styles.songTitle} numberOfLines={1}>
              {songTitle}
            </Text>
            {songArtist ? (
              <Text style={styles.songArtist} numberOfLines={1}>
                {songArtist}
              </Text>
            ) : null}
          </View>
        ) : (
          <Text style={styles.idleText}>Waiting for the next song to start...</Text>
        )}
      </TouchableOpacity>

      {/* Song Details Modal */}
      <SongDetailsModal
        visible={isDetailsVisible}
        songItem={currentSong || null}
        onClose={() => setIsDetailsVisible(false)}
        badgeLabel={isPlaying ? 'NOW PLAYING 🔴' : 'PAUSED ⏸'}
        badgeColor={isPlaying ? 'success' : 'accent'}
      />

      {/* Sleek Interactive Timeline / Scrubber */}
      <View style={styles.progressSection}>
        <Text style={styles.timeText}>{formatTime(currentTimeSeconds)}</Text>
        <TouchableOpacity
          style={styles.progressBarTouchable}
          activeOpacity={canControlPlayback && onSeek ? 0.9 : 1}
          onPress={handleTrackPress}
          onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
        >
          <View style={styles.progressBarTrack}>
            <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
            <View style={[styles.scrubberThumb, { left: `${Math.max(0, progressPercent - 1)}%` }]} />
          </View>
        </TouchableOpacity>
        <Text style={styles.timeText}>
          {durationSeconds > 0 ? formatTime(durationSeconds) : '--:--'}
        </Text>
      </View>

      {/* Bottom Action Row: Controls + Fullscreen Button */}
      <View style={styles.bottomRow}>
        {canControlPlayback ? (
          <View style={styles.controlsRow}>
            {/* Optional Restart Button */}
            {onRestart && (
              <TouchableOpacity onPress={onRestart} style={styles.pillBtn} activeOpacity={0.7}>
                <RotateCcw size={15} color="#E2E8F0" />
                <Text style={styles.pillBtnText}>Restart</Text>
              </TouchableOpacity>
            )}

            {/* Hero Play / Pause Button with Vector Icon & High Contrast */}
            {onPlayPause && (
              <TouchableOpacity
                onPress={onPlayPause}
                style={[
                  styles.heroPlayBtn,
                  isPlaying ? styles.heroPauseBtn : styles.heroPlayBtnActive,
                ]}
                activeOpacity={0.8}
              >
                {isPlaying ? (
                  <Pause size={17} color="#FFFFFF" fill="#FFFFFF" strokeWidth={2} />
                ) : (
                  <Play size={17} color="#FFFFFF" fill="#FFFFFF" strokeWidth={2} />
                )}
                <Text style={styles.heroBtnText}>
                  {isPlaying ? 'Pause' : 'Play'}
                </Text>
              </TouchableOpacity>
            )}

            {/* Next / Skip Button */}
            {onSkip && (
              <TouchableOpacity
                onPress={handleSkipPress}
                style={styles.skipPillBtn}
                activeOpacity={0.8}
              >
                <SkipForward size={15} color="#FFFFFF" fill="#FFFFFF" strokeWidth={2} />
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
            {isFullscreen ? (
              <Minimize2 size={14} color={colors.secondary} strokeWidth={2.5} />
            ) : (
              <Maximize2 size={14} color={colors.secondary} strokeWidth={2.5} />
            )}
            <Text style={styles.fullscreenText}>
              {isFullscreen ? 'Exit' : 'Fullscreen'}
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
    backgroundColor: '#F43F5E',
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
  titleMetaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  songTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  songArtist: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '600',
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
  progressBarTouchable: {
    flex: 1,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  progressBarTrack: {
    width: '100%',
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
    gap: 8,
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    gap: 5,
  },
  pillBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#E2E8F0',
  },
  heroPlayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: 12,
    gap: 7,
    minWidth: 98,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
    elevation: 6,
  },
  heroPlayBtnActive: {
    backgroundColor: '#10B981', // Solid Vibrant Emerald for Play
    shadowColor: '#10B981',
  },
  heroPauseBtn: {
    backgroundColor: '#F43F5E', // Solid Neon Rose / Crimson for Pause
    shadowColor: '#F43F5E',
  },
  heroBtnText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  skipPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#8B5CF6', // Cyber Violet
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 12,
    gap: 5,
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 4,
  },
  skipPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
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
    backgroundColor: 'rgba(6, 182, 212, 0.12)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.3)',
    gap: 5,
  },
  fullscreenText: {
    color: colors.secondary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});
