import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { colors } from '../../theme/colors';
import { GlassCard } from '../common/GlassCard';
import { KaraokeQueueItem } from '../../types';

interface NowPlayingHeroProps {
  item: KaraokeQueueItem | null;
  onPressPlayer?: () => void;
  isHost?: boolean;
}

export const NowPlayingHero: React.FC<NowPlayingHeroProps> = ({
  item,
  onPressPlayer,
  isHost = false,
}) => {
  if (!item) {
    return (
      <GlassCard style={styles.card}>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>🎵</Text>
          <Text style={styles.emptyTitle}>No Song Playing</Text>
          <Text style={styles.emptySubtitle}>Search and add songs to start the party!</Text>
        </View>
      </GlassCard>
    );
  }

  return (
    <TouchableOpacity
      activeOpacity={onPressPlayer ? 0.85 : 1}
      onPress={onPressPlayer}
      disabled={!onPressPlayer}
    >
      <GlassCard style={styles.card} highlight>
        <View style={styles.badgeRow}>
          <View style={styles.liveBadge}>
            <View style={styles.pulsingDot} />
            <Text style={styles.liveText}>NOW PLAYING</Text>
          </View>
          {isHost && (
            <View style={styles.hostIndicator}>
              <Text style={styles.hostIndicatorText}>TV Output Active 📺</Text>
            </View>
          )}
        </View>

        <View style={styles.mainRow}>
          <Image
            source={{ uri: item.song.thumbnailUrl }}
            style={styles.thumbnail}
            resizeMode="cover"
          />
          <View style={styles.details}>
            <Text style={styles.songTitle} numberOfLines={2}>
              {item.song.title}
            </Text>
            <Text style={styles.artist} numberOfLines={1}>
              {item.song.artist}
            </Text>

            <View style={styles.singerBadge}>
              <Text style={styles.micIcon}>🎤</Text>
              <Text style={styles.singerLabel}>Singer:</Text>
              <Text style={styles.singerName} numberOfLines={1}>
                {item.singerName}
              </Text>
            </View>
          </View>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressTrack}>
          <View style={styles.progressBar} />
        </View>

        <View style={styles.footerRow}>
          <Text style={styles.timeText}>01:15</Text>
          <Text style={styles.timeText}>{item.song.durationFormatted}</Text>
        </View>
      </GlassCard>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 18,
    marginBottom: 16,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  pulsingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.success,
    marginRight: 6,
  },
  liveText: {
    color: colors.success,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  hostIndicator: {
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  hostIndicatorText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  thumbnail: {
    width: 72,
    height: 72,
    borderRadius: 14,
    backgroundColor: colors.surfaceElevated,
  },
  details: {
    flex: 1,
    marginLeft: 14,
  },
  songTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.2,
  },
  artist: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
    marginBottom: 6,
  },
  singerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  micIcon: {
    fontSize: 11,
    marginRight: 4,
  },
  singerLabel: {
    fontSize: 11,
    color: colors.textMuted,
    marginRight: 4,
  },
  singerName: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.secondary,
  },
  progressTrack: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressBar: {
    width: '35%',
    height: '100%',
    backgroundColor: colors.primary,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  timeText: {
    fontSize: 11,
    color: colors.textSubtle,
    fontFamily: 'monospace',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  emptyIcon: {
    fontSize: 36,
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  emptySubtitle: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 4,
  },
});
