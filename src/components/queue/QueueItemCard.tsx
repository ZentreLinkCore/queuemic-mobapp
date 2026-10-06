import React, { useState } from 'react';
import { Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Box, Text } from '../../theme';
import { GlassCard } from '../common/GlassCard';
import { KaraokeQueueItem } from '../../types';
import { SongDetailsModal } from '../player/SongDetailsModal';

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
  const [isDetailsVisible, setIsDetailsVisible] = useState(false);

  return (
    <>
      <GlassCard padding="m" marginBottom="s">
        <Box flexDirection="row" alignItems="center">
          {/* Tappable Song Info */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setIsDetailsVisible(true)}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
          >
            {/* Position Number */}
            <Box
              width={32}
              height={32}
              borderRadius="m"
              backgroundColor="primaryGlow"
              alignItems="center"
              justifyContent="center"
              marginRight="s"
              borderWidth={1}
              borderColor="primaryGlow"
            >
              <Text variant="captionBold" color="primaryLight">
                #{item.position}
              </Text>
            </Box>

            {/* Thumbnail */}
            <Image
              source={{ uri: item.song.thumbnailUrl }}
              style={styles.thumbnail}
              resizeMode="cover"
            />

            {/* Info */}
            <Box flex={1}>
              <Text variant="bodyBold" numberOfLines={1}>
                {item.song.title}
              </Text>
              <Text variant="caption" color="textMuted" numberOfLines={1} marginTop="xxs">
                {item.song.artist}
              </Text>

              <Box flexDirection="row" alignItems="center" marginTop="xs" gap="s">
                <Box
                  backgroundColor="secondaryGlow"
                  paddingHorizontal="xs"
                  paddingVertical="xxs"
                  borderRadius="s"
                  flexDirection="row"
                  alignItems="center"
                >
                  <Text variant="caption" color="secondary" fontWeight="700">
                    🎤 {item.singerName}
                  </Text>
                </Box>
                <Text variant="caption" color="textSubtle" fontFamily="monospace">
                  {item.song.durationFormatted}
                </Text>
              </Box>
            </Box>
          </TouchableOpacity>

        {/* Host Reorder/Remove Controls */}
        {isHost && (
          <Box flexDirection="row" alignItems="center" marginLeft="s" gap="xs">
            {canMoveUp && onMoveUp && (
              <TouchableOpacity onPress={onMoveUp} style={styles.actionBtn}>
                <Text color="textMuted" fontSize={11} fontWeight="800">
                  ▲
                </Text>
              </TouchableOpacity>
            )}
            {canMoveDown && onMoveDown && (
              <TouchableOpacity onPress={onMoveDown} style={styles.actionBtn}>
                <Text color="textMuted" fontSize={11} fontWeight="800">
                  ▼
                </Text>
              </TouchableOpacity>
            )}
            {onRemove && (
              <TouchableOpacity onPress={onRemove} style={styles.removeBtn}>
                <Text color="dangerLight" fontSize={13} fontWeight="800">
                  ✕
                </Text>
              </TouchableOpacity>
            )}
          </Box>
        )}
      </Box>
    </GlassCard>

    <SongDetailsModal
      visible={isDetailsVisible}
      songItem={item}
      onClose={() => setIsDetailsVisible(false)}
      badgeLabel={`QUEUE #${item.position}`}
      badgeColor="primary"
    />
  </>
);
};

const styles = StyleSheet.create({
  thumbnail: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: '#1E1F2E',
    marginRight: 10,
  },
  actionBtn: {
    padding: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 8,
  },
  removeBtn: {
    padding: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderRadius: 8,
  },
});
