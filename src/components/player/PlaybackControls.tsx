import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors } from '../../theme/colors';
import { GlassCard } from '../common/GlassCard';
import { PlaybackState } from '../../types';

interface PlaybackControlsProps {
  playbackState: PlaybackState;
  onPlayPause: () => void;
  onSkip: () => void;
  onRestart?: () => void;
  onSeek?: (seconds: number) => void;
  onToggleFullscreen?: () => void;
  isFullscreen?: boolean;
  currentTimeSeconds?: number;
  durationSeconds?: number;
}

const formatTime = (totalSecs: number = 0) => {
  if (isNaN(totalSecs) || totalSecs < 0) return '00:00';
  const mins = Math.floor(totalSecs / 60);
  const secs = Math.floor(totalSecs % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export const PlaybackControls: React.FC<PlaybackControlsProps> = ({
  playbackState,
  onPlayPause,
  onSkip,
  onRestart,
  onSeek,
  onToggleFullscreen,
  isFullscreen = false,
  currentTimeSeconds = 0,
  durationSeconds = 0,
}) => {
  const isPlaying = playbackState === 'playing';
  const progressPercent = durationSeconds > 0 ? Math.min(100, Math.max(0, (currentTimeSeconds / durationSeconds) * 100)) : 0;
  const [trackWidth, setTrackWidth] = React.useState(1);

  const handleTrackPress = (event: any) => {
    if (durationSeconds <= 0 || trackWidth <= 0) return;
    const touchX = Math.max(0, Math.min(event.nativeEvent.locationX, trackWidth));
    const targetSeconds = Math.floor((touchX / trackWidth) * durationSeconds);
    onSeek?.(targetSeconds);
  };

  return (
    <GlassCard style={styles.container}>
      {/* Real-time Playback Progress Bar */}
      <View style={styles.progressSection}>
        <Text style={styles.timeText}>{formatTime(currentTimeSeconds)}</Text>
        <TouchableOpacity
          style={styles.progressBarTouchable}
          activeOpacity={0.9}
          onPress={handleTrackPress}
          onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
        >
          <View style={styles.progressBarTrack}>
            <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
          </View>
        </TouchableOpacity>
        <Text style={styles.timeText}>{durationSeconds > 0 ? formatTime(durationSeconds) : '--:--'}</Text>
      </View>

      <View style={styles.row}>
        {/* Restart Button */}
        {onRestart && (
          <TouchableOpacity onPress={onRestart} style={styles.sideBtn} activeOpacity={0.7}>
            <Text style={styles.sideBtnIcon}>⏮</Text>
            <Text style={styles.sideBtnText}>Restart</Text>
          </TouchableOpacity>
        )}

        {/* Play / Pause Main CTA */}
        <TouchableOpacity
          onPress={onPlayPause}
          style={[styles.playBtn, isPlaying ? styles.pauseBtnActive : styles.playBtnActive]}
          activeOpacity={0.8}
        >
          <Text style={styles.playIcon}>{isPlaying ? '⏸' : '▶'}</Text>
        </TouchableOpacity>

        {/* Skip Button */}
        <TouchableOpacity onPress={onSkip} style={styles.sideBtn} activeOpacity={0.7}>
          <Text style={styles.sideBtnIcon}>⏭</Text>
          <Text style={styles.sideBtnText}>Next Song</Text>
        </TouchableOpacity>

        {/* Fullscreen Toggle */}
        {onToggleFullscreen && (
          <TouchableOpacity
            onPress={onToggleFullscreen}
            style={styles.fullscreenBtn}
            activeOpacity={0.7}
          >
            <Text style={styles.fullscreenIcon}>{isFullscreen ? '⊡' : '⛶'}</Text>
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
  progressSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  timeText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  progressBarTouchable: {
    flex: 1,
    paddingVertical: 6,
    justifyContent: 'center',
  },
  progressBarTrack: {
    width: '100%',
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: colors.secondary,
    borderRadius: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  playBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  playBtnActive: {
    backgroundColor: colors.success,
    shadowColor: colors.success,
  },
  pauseBtnActive: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
  },
  playIcon: {
    fontSize: 26,
    color: '#FFFFFF',
  },
  sideBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
  },
  sideBtnIcon: {
    fontSize: 22,
    color: colors.text,
  },
  sideBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    marginTop: 4,
  },
  fullscreenBtn: {
    padding: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 10,
  },
  fullscreenIcon: {
    fontSize: 18,
    color: colors.secondary,
  },
});
