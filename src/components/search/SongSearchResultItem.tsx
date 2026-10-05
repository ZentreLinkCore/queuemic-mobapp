import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { colors } from '../../theme/colors';
import { GlassCard } from '../common/GlassCard';
import { Song } from '../../types';

interface SongSearchResultItemProps {
  song: Song;
  onAddQueue: (song: Song) => void;
  isQueued?: boolean;
}

export const SongSearchResultItem: React.FC<SongSearchResultItemProps> = ({
  song,
  onAddQueue,
  isQueued = false,
}) => {
  return (
    <GlassCard style={styles.card}>
      <View style={styles.row}>
        <Image
          source={{ uri: song.thumbnailUrl }}
          style={styles.thumbnail}
          resizeMode="cover"
        />

        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>
            {song.title}
          </Text>
          <Text style={styles.artist} numberOfLines={1}>
            {song.artist}
          </Text>
          <View style={styles.metaRow}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>HD KARAOKE</Text>
            </View>
            <Text style={styles.duration}>{song.durationFormatted}</Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.addBtn, isQueued && styles.addedBtn]}
          onPress={() => onAddQueue(song)}
          activeOpacity={0.8}
        >
          <Text style={[styles.addBtnText, isQueued && styles.addedBtnText]}>
            {isQueued ? '✓ In Queue' : '+ Queue'}
          </Text>
        </TouchableOpacity>
      </View>
    </GlassCard>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 12,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  thumbnail: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: colors.surfaceElevated,
    marginRight: 12,
  },
  info: {
    flex: 1,
    marginRight: 8,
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
  badge: {
    backgroundColor: 'rgba(139, 92, 246, 0.15)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgeText: {
    color: colors.primary,
    fontSize: 9,
    fontWeight: '800',
  },
  duration: {
    fontSize: 11,
    color: colors.textSubtle,
    fontFamily: 'monospace',
  },
  addBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  addedBtn: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    borderWidth: 1,
    borderColor: colors.success,
    shadowOpacity: 0,
    elevation: 0,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  addedBtnText: {
    color: colors.success,
  },
});
