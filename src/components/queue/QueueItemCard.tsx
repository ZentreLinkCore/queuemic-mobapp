import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { colors } from '../../theme/colors';
import { GlassCard } from '../common/GlassCard';
import { KaraokeQueueItem } from '../../types';

interface QueueItemCardProps {
  item: KaraokeQueueItem;
  isHost?: boolean;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onRemove?: () => void;
}

export const QueueItemCard: React.FC<QueueItemCardProps> = ({
  item,
  isHost = false,
  canMoveUp = false,
  canMoveDown = false,
  onMoveUp,
  onMoveDown,
  onRemove,
}) => {
  return (
    <GlassCard style={styles.card}>
      <View style={styles.contentRow}>
        {/* Position Badge */}
        <View style={styles.positionBadge}>
          <Text style={styles.positionText}>#{item.position}</Text>
        </View>

        {/* Thumbnail */}
        <Image
          source={{ uri: item.song.thumbnailUrl }}
          style={styles.thumbnail}
          resizeMode="cover"
        />

        {/* Info */}
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>
            {item.song.title}
          </Text>
          <Text style={styles.artist} numberOfLines={1}>
            {item.song.artist}
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.singerTag}>
              <Text style={styles.singerName}>🎤 {item.singerName}</Text>
            </View>
            <Text style={styles.duration}>{item.song.durationFormatted}</Text>
          </View>
        </View>

        {/* Host Controls */}
        {isHost && (
          <View style={styles.actions}>
            {canMoveUp && onMoveUp && (
              <TouchableOpacity onPress={onMoveUp} style={styles.reorderBtn}>
                <Text style={styles.arrowIcon}>▲</Text>
              </TouchableOpacity>
            )}
            {canMoveDown && onMoveDown && (
              <TouchableOpacity onPress={onMoveDown} style={styles.reorderBtn}>
                <Text style={styles.arrowIcon}>▼</Text>
              </TouchableOpacity>
            )}
            {onRemove && (
              <TouchableOpacity onPress={onRemove} style={styles.removeBtn}>
                <Text style={styles.removeText}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </GlassCard>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 12,
    marginBottom: 10,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  positionBadge: {
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  positionText: {
    color: colors.primary,
    fontWeight: '800',
    fontSize: 14,
  },
  thumbnail: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: colors.surfaceElevated,
    marginRight: 12,
  },
  info: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  artist: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 8,
  },
  singerTag: {
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  singerName: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.secondary,
  },
  duration: {
    fontSize: 11,
    color: colors.textSubtle,
    fontFamily: 'monospace',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
    gap: 4,
  },
  reorderBtn: {
    padding: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 6,
  },
  arrowIcon: {
    color: colors.textMuted,
    fontSize: 10,
  },
  removeBtn: {
    padding: 6,
    marginLeft: 2,
  },
  removeText: {
    color: colors.error,
    fontSize: 14,
    fontWeight: '700',
  },
});
