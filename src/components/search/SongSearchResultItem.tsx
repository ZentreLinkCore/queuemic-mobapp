import React from 'react';
import { Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Box, Text } from '../../theme';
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
    <GlassCard padding="m" marginBottom="s">
      <Box flexDirection="row" alignItems="center">
        <Image
          source={{ uri: song.thumbnailUrl }}
          style={styles.thumbnail}
          resizeMode="cover"
        />

        <Box flex={1} marginRight="s">
          <Text variant="bodyBold" numberOfLines={1}>
            {song.title}
          </Text>
          <Text variant="caption" color="textMuted" numberOfLines={1} marginTop="xxs">
            {song.artist}
          </Text>
          <Box flexDirection="row" alignItems="center" marginTop="xs" gap="s">
            <Box
              backgroundColor="surfaceHighlight"
              paddingHorizontal="xs"
              paddingVertical="xxs"
              borderRadius="xs"
            >
              <Text variant="badge" color="primaryLight" fontSize={9}>
                KARAOKE
              </Text>
            </Box>
            <Text variant="caption" color="textSubtle" fontFamily="monospace">
              {song.durationFormatted}
            </Text>
          </Box>
        </Box>

        <TouchableOpacity
          onPress={() => onAddQueue(song)}
          activeOpacity={0.8}
        >
          <Box
            backgroundColor={isQueued ? 'surfaceElevated' : 'primary'}
            borderWidth={isQueued ? 1 : 0}
            borderColor="success"
            paddingHorizontal="m"
            paddingVertical="s"
            borderRadius="l"
            style={!isQueued ? styles.addBtnShadow : undefined}
          >
            <Text
              variant="captionBold"
              color={isQueued ? 'success' : 'white'}
            >
              {isQueued ? '✓ Queued' : '+ Queue'}
            </Text>
          </Box>
        </TouchableOpacity>
      </Box>
    </GlassCard>
  );
};

const styles = StyleSheet.create({
  thumbnail: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: '#1E1F2E',
    marginRight: 12,
  },
  addBtnShadow: {
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
  },
});
