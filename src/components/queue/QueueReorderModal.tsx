import React from 'react';
import { Modal, Image, TouchableOpacity, StyleSheet, ScrollView, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Box, Text, useTheme } from '../../theme';
import { GlassCard } from '../common/GlassCard';
import { NeonButton } from '../common/NeonButton';
import { KaraokeQueueItem, MoveQueuePayload } from '../../types';

interface QueueReorderModalProps {
  visible: boolean;
  item: KaraokeQueueItem | null;
  queueLength: number;
  onClose: () => void;
  onMove: (queueId: number, payload: MoveQueuePayload) => void;
  onRemove?: (queueId: number) => void;
  canRemove?: boolean;
}

export const QueueReorderModal: React.FC<QueueReorderModalProps> = ({
  visible,
  item,
  queueLength,
  onClose,
  onMove,
  onRemove,
  canRemove = false,
}) => {
  const theme = useTheme();

  if (!item) return null;

  const handleAction = (payload: MoveQueuePayload) => {
    try {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      }
    } catch {}
    onMove(item.id, payload);
    onClose();
  };

  const handleRemove = () => {
    try {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
      }
    } catch {}
    if (onRemove) {
      onRemove(item.id);
    }
    onClose();
  };

  const currentPos = item.position;
  const isFirst = currentPos <= 1;
  const isLast = currentPos >= queueLength;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <Box flex={1} style={styles.overlay} justifyContent="center" alignItems="center" padding="l">
        <GlassCard highlight accentColor="primary" style={styles.card} padding="l">
          {/* Header */}
          <Box flexDirection="row" justifyContent="space-between" alignItems="center" marginBottom="m">
            <Box
              backgroundColor="primaryGlow"
              paddingHorizontal="m"
              paddingVertical="xxs"
              borderRadius="m"
              borderWidth={1}
              borderColor="primary"
            >
              <Text variant="captionBold" color="primaryLight">
                ⚡️ REORDER QUEUE
              </Text>
            </Box>

            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </Box>

          {/* Song Preview Card */}
          <Box
            flexDirection="row"
            alignItems="center"
            backgroundColor="surfaceElevated"
            padding="m"
            borderRadius="l"
            marginBottom="l"
            borderWidth={1}
            borderColor="surfaceBorder"
          >
            <Image
              source={{ uri: item.song.thumbnailUrl }}
              style={styles.thumbnail}
              resizeMode="cover"
            />
            <Box flex={1}>
              <Text variant="bodyBold" numberOfLines={1}>
                {item.song.title}
              </Text>
              <Text variant="caption" color="textMuted" numberOfLines={1} marginTop="xxs">
                {item.song.artist}
              </Text>
              <Box flexDirection="row" alignItems="center" marginTop="xs" gap="s">
                <Text variant="captionBold" color="secondary">
                  🎤 {item.singerName}
                </Text>
                <Text variant="caption" color="textSubtle">
                  • Current: #{currentPos} of {queueLength}
                </Text>
              </Box>
            </Box>
          </Box>

          {/* Position Quick-Slot Picker (if > 2 songs) */}
          {queueLength > 1 && (
            <Box marginBottom="l">
              <Text variant="captionBold" color="textMuted" marginBottom="xs">
                Move directly to position:
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.slotsRow}
              >
                {Array.from({ length: queueLength }, (_, i) => i + 1).map((pos) => {
                  const isCurrent = pos === currentPos;
                  return (
                    <TouchableOpacity
                      key={pos}
                      disabled={isCurrent}
                      onPress={() => handleAction({ target_position: pos })}
                      style={[
                        styles.slotBtn,
                        isCurrent && styles.slotBtnActive,
                        { borderColor: isCurrent ? theme.colors.primary : 'rgba(255, 255, 255, 0.12)' },
                      ]}
                      activeOpacity={0.7}
                    >
                      <Text
                        fontSize={13}
                        fontWeight="800"
                        color={isCurrent ? 'primaryLight' : 'text'}
                      >
                        #{pos}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </Box>
          )}

          {/* Quick Direction Actions */}
          <Box gap="s" marginBottom="m">
            {!isFirst && (
              <NeonButton
                title="⚡️ Move to Top (Play Next)"
                variant="primary"
                size="md"
                onPress={() => handleAction({ direction: 'top' })}
              />
            )}

            {!isFirst && (
              <NeonButton
                title="⬆️ Move Up 1 Position"
                variant="ghost"
                size="md"
                onPress={() => handleAction({ direction: 'up' })}
              />
            )}

            {!isLast && (
              <NeonButton
                title="⬇️ Move Down 1 Position"
                variant="ghost"
                size="md"
                onPress={() => handleAction({ direction: 'down' })}
              />
            )}

            {!isLast && (
              <NeonButton
                title="⬇️ Move to Bottom (Last)"
                variant="ghost"
                size="md"
                onPress={() => handleAction({ direction: 'bottom' })}
              />
            )}

            {canRemove && onRemove && (
              <NeonButton
                title="🗑 Remove from Queue"
                variant="danger"
                size="md"
                onPress={handleRemove}
              />
            )}
          </Box>
        </GlassCard>
      </Box>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: 'rgba(5, 5, 10, 0.85)',
  },
  card: {
    width: '100%',
    maxWidth: 400,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '800',
  },
  thumbnail: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#1E1F2E',
    marginRight: 12,
  },
  slotsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  slotBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 46,
  },
  slotBtnActive: {
    backgroundColor: 'rgba(139, 92, 246, 0.25)',
  },
});
