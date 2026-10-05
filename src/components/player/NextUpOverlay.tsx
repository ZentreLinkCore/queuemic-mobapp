import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';
import { KaraokeQueueItem } from '../../types';

interface NextUpOverlayProps {
  nextItem: KaraokeQueueItem | null;
}

export const NextUpOverlay: React.FC<NextUpOverlayProps> = ({ nextItem }) => {
  if (!nextItem) {
    return (
      <View style={styles.container}>
        <Text style={styles.emptyText}>Next Up: Queue is clear ✨</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>UP NEXT</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>
          {nextItem.song.title}
        </Text>
        <Text style={styles.singer}>
          Singer: <Text style={styles.singerHighlight}>{nextItem.singerName}</Text>
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(28, 30, 45, 0.85)',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 12,
    marginTop: 10,
  },
  badge: {
    backgroundColor: colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 10,
  },
  badgeText: {
    color: '#000000',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  info: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
  },
  singer: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  singerHighlight: {
    color: colors.secondary,
    fontWeight: '700',
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 13,
    fontStyle: 'italic',
  },
});
