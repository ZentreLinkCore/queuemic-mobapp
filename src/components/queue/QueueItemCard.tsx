import React, { useState } from 'react';
import { Image, TouchableOpacity, StyleSheet, Platform, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Box, Text } from '../../theme';
import { GlassCard } from '../common/GlassCard';
import { KaraokeQueueItem } from '../../types';
import { SongDetailsModal } from '../player/SongDetailsModal';

interface QueueItemCardProps {
  item: KaraokeQueueItem;
  canReorder?: boolean;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onMoveTop?: () => void;
  onRemove?: () => void;
}

export const QueueItemCard: React.FC<QueueItemCardProps> = ({
  item,
  canReorder = false,
  canMoveUp = false,
  canMoveDown = false,
  onMoveUp,
  onMoveDown,
  onMoveTop,
  onRemove,
}) => {
  const [isDetailsVisible, setIsDetailsVisible] = useState(false);

  const triggerHaptic = (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(style).catch(() => {});
      } catch {}
    }
  };

  const handleMoveUp = () => {
    triggerHaptic();
    onMoveUp?.();
  };

  const handleMoveDown = () => {
    triggerHaptic();
    onMoveDown?.();
  };

  const handleMoveTop = () => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    onMoveTop?.();
  };

  const handleRemove = () => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    onRemove?.();
  };

  return (
    <>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => setIsDetailsVisible(true)}
      >
        <GlassCard padding="m" marginBottom="s">
          {/* Top Row: Song Info & Optional Host Remove */}
          <Box flexDirection="row" alignItems="center">
            {/* Position Badge */}
            <Box
              width={28}
              height={28}
              borderRadius="m"
              backgroundColor="primaryGlow"
              alignItems="center"
              justifyContent="center"
              marginRight="s"
              borderWidth={1}
              borderColor="primaryGlow"
            >
              <Text variant="captionBold" color="primaryLight" fontSize={12}>
                #{item.position}
              </Text>
            </Box>

            {/* Thumbnail */}
            <Image
              source={{ uri: item.song.thumbnailUrl }}
              style={styles.thumbnail}
              resizeMode="cover"
            />

            {/* Title and Artist (Full Width Space) */}
            <Box flex={1} paddingRight="xs">
              <Text variant="bodyBold" numberOfLines={1} fontSize={14}>
                {item.song.title}
              </Text>
              <Text variant="caption" color="textMuted" numberOfLines={1} marginTop="xxs">
                {item.song.artist}
              </Text>
            </Box>

            {/* Remove Button — host, or the guest who queued the song (Clean Top-Right Alignment) */}
            {onRemove && (
              <TouchableOpacity
                onPress={handleRemove}
                activeOpacity={0.7}
                style={styles.removeBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text color="dangerLight" fontSize={12} fontWeight="800">
                  ✕
                </Text>
              </TouchableOpacity>
            )}
          </Box>

          {/* Subtle Card Divider */}
          <View style={styles.cardDivider} />

          {/* Bottom Row: Singer & Duration (Left) | Reorder Action Buttons (Right) */}
          <Box flexDirection="row" justifyContent="space-between" alignItems="center">
            {/* Left: Singer Badge & Duration */}
            <Box flexDirection="row" alignItems="center" gap="xs" flex={1} marginRight="s">
              <Box
                backgroundColor="secondaryGlow"
                paddingHorizontal="xs"
                paddingVertical="xxs"
                borderRadius="s"
                maxWidth={140}
              >
                <Text variant="caption" color="secondary" fontWeight="700" fontSize={11} numberOfLines={1}>
                  🎤 {item.singerName}
                </Text>
              </Box>
              <Text variant="caption" color="textSubtle" fontFamily="monospace" fontSize={11}>
                ⏱ {item.song.durationFormatted}
              </Text>
            </Box>

            {/* Right: Direct Reorder Controls (Up / Down / Top) */}
            {canReorder && (
              <Box flexDirection="row" alignItems="center" gap="xs">
                {/* Move to Top (Play Next) */}
                {canMoveUp && onMoveTop && (
                  <TouchableOpacity
                    onPress={handleMoveTop}
                    activeOpacity={0.7}
                    style={styles.topBtn}
                    hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                  >
                    <Text color="secondary" fontSize={11} fontWeight="900">
                      ⚡ TOP
                    </Text>
                  </TouchableOpacity>
                )}

                {/* Move Up Button */}
                <TouchableOpacity
                  onPress={canMoveUp ? handleMoveUp : undefined}
                  activeOpacity={canMoveUp ? 0.7 : 1}
                  disabled={!canMoveUp}
                  style={[styles.arrowBtn, !canMoveUp && styles.btnDisabled]}
                  hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                >
                  <Text
                    color={canMoveUp ? 'primaryLight' : 'textMuted'}
                    fontSize={12}
                    fontWeight="900"
                  >
                    ▲
                  </Text>
                </TouchableOpacity>

                {/* Move Down Button */}
                <TouchableOpacity
                  onPress={canMoveDown ? handleMoveDown : undefined}
                  activeOpacity={canMoveDown ? 0.7 : 1}
                  disabled={!canMoveDown}
                  style={[styles.arrowBtn, !canMoveDown && styles.btnDisabled]}
                  hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                >
                  <Text
                    color={canMoveDown ? 'primaryLight' : 'textMuted'}
                    fontSize={12}
                    fontWeight="900"
                  >
                    ▼
                  </Text>
                </TouchableOpacity>
              </Box>
            )}
          </Box>
        </GlassCard>
      </TouchableOpacity>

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
    width: 42,
    height: 42,
    borderRadius: 8,
    backgroundColor: '#1E1F2E',
    marginRight: 10,
  },
  cardDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    marginVertical: 8,
  },
  removeBtn: {
    width: 26,
    height: 26,
    borderRadius: 6,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  topBtn: {
    height: 28,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: 'rgba(6, 182, 212, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: 'rgba(99, 102, 241, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(99, 102, 241, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnDisabled: {
    opacity: 0.2,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderColor: 'rgba(255, 255, 255, 0.05)',
  },
});
