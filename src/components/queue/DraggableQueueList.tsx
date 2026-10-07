import React, { useState, useRef } from 'react';
import {
  View,
  ScrollView,
  Animated,
  PanResponder,
  StyleSheet,
  Platform,
  TouchableOpacity,
  Image,
  StyleProp,
  ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { KaraokeQueueItem } from '../../types';
import { Box, Text } from '../../theme';
import { GlassCard } from '../common/GlassCard';
import { SongDetailsModal } from '../player/SongDetailsModal';

interface DraggableQueueListProps {
  items: KaraokeQueueItem[];
  canReorder: boolean;
  isHost?: boolean;
  onReorder: (item: KaraokeQueueItem, fromIndex: number, toIndex: number) => void;
  onRemove?: (itemId: number) => void;
  ListHeaderComponent?: React.ReactNode;
  ListEmptyComponent?: React.ReactNode;
  contentContainerStyle?: StyleProp<ViewStyle>;
}

const ITEM_HEIGHT = 80;

export const DraggableQueueList: React.FC<DraggableQueueListProps> = ({
  items,
  canReorder,
  isHost = false,
  onReorder,
  onRemove,
  ListHeaderComponent,
  ListEmptyComponent,
  contentContainerStyle,
}) => {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [targetIndex, setTargetIndex] = useState<number | null>(null);
  const [selectedDetailsItem, setSelectedDetailsItem] = useState<KaraokeQueueItem | null>(null);

  const dragIndexRef = useRef<number | null>(null);
  dragIndexRef.current = dragIndex;

  const targetIndexRef = useRef<number | null>(null);
  targetIndexRef.current = targetIndex;

  const itemsRef = useRef<KaraokeQueueItem[]>(items);
  itemsRef.current = items;

  const panY = useRef(new Animated.Value(0)).current;

  const triggerHaptic = (style: Haptics.ImpactFeedbackStyle) => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.impactAsync(style).catch(() => {});
      } catch {}
    }
  };

  const triggerSuccessHaptic = () => {
    if (Platform.OS !== 'web') {
      try {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      } catch {}
    }
  };

  const startDrag = (index: number) => {
    if (!canReorder || items.length <= 1) return;
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    setDragIndex(index);
    setTargetIndex(index);
    panY.setValue(0);
  };

  const onDragMove = (fromIndex: number, dy: number) => {
    if (dragIndexRef.current === null) return;
    panY.setValue(dy);

    const delta = Math.round(dy / ITEM_HEIGHT);
    const newTarget = Math.max(0, Math.min(itemsRef.current.length - 1, fromIndex + delta));

    if (newTarget !== targetIndexRef.current) {
      setTargetIndex(newTarget);
      triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const onDragRelease = (fromIndex: number) => {
    const toIndex = targetIndexRef.current;
    const item = itemsRef.current[fromIndex];

    setDragIndex(null);
    setTargetIndex(null);
    panY.setValue(0);

    if (toIndex !== null && toIndex !== undefined && fromIndex !== toIndex && item) {
      triggerSuccessHaptic();
      onReorder(item, fromIndex, toIndex);
    }
  };

  if (items.length === 0) {
    return (
      <ScrollView
        contentContainerStyle={contentContainerStyle}
        showsVerticalScrollIndicator={false}
      >
        {ListHeaderComponent}
        {ListEmptyComponent}
      </ScrollView>
    );
  }

  return (
    <>
      <ScrollView
        scrollEnabled={dragIndex === null}
        contentContainerStyle={contentContainerStyle}
        showsVerticalScrollIndicator={false}
      >
        {ListHeaderComponent}

        <View style={styles.listWrapper}>
          {items.map((item, index) => {
            const isDragging = dragIndex === index;
            const isTarget = targetIndex === index && dragIndex !== null && dragIndex !== index;

            return (
              <QueueRowItem
                key={item.id}
                item={item}
                index={index}
                isDragging={isDragging}
                isTarget={isTarget}
                canReorder={canReorder && items.length > 1}
                panY={panY}
                onDragStart={() => startDrag(index)}
                onDragMove={(dy) => onDragMove(index, dy)}
                onDragRelease={() => onDragRelease(index)}
                onPress={() => setSelectedDetailsItem(item)}
                onRemove={onRemove ? () => onRemove(item.id) : undefined}
              />
            );
          })}
        </View>
      </ScrollView>

      <SongDetailsModal
        visible={!!selectedDetailsItem}
        songItem={selectedDetailsItem}
        onClose={() => setSelectedDetailsItem(null)}
        badgeLabel={selectedDetailsItem ? `QUEUE #${selectedDetailsItem.position}` : 'QUEUE'}
        badgeColor="primary"
      />
    </>
  );
};

interface QueueRowItemProps {
  item: KaraokeQueueItem;
  index: number;
  isDragging: boolean;
  isTarget: boolean;
  canReorder: boolean;
  panY: Animated.Value;
  onDragStart: () => void;
  onDragMove: (dy: number) => void;
  onDragRelease: () => void;
  onPress: () => void;
  onRemove?: () => void;
}

const QueueRowItem: React.FC<QueueRowItemProps> = ({
  item,
  index,
  isDragging,
  isTarget,
  canReorder,
  panY,
  onDragStart,
  onDragMove,
  onDragRelease,
  onPress,
  onRemove,
}) => {
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => canReorder,
      onStartShouldSetPanResponderCapture: () => canReorder,
      onMoveShouldSetPanResponder: () => canReorder,
      onMoveShouldSetPanResponderCapture: () => canReorder,
      onPanResponderGrant: () => {
        onDragStart();
      },
      onPanResponderMove: (_, gestureState) => {
        onDragMove(gestureState.dy);
      },
      onPanResponderRelease: () => {
        onDragRelease();
      },
      onPanResponderTerminate: () => {
        onDragRelease();
      },
    })
  ).current;

  return (
    <View style={styles.rowContainer}>
      {/* Target drop indicator line like Spotify Jam */}
      {isTarget && <View style={styles.dropIndicator} />}

      <Animated.View
        style={[
          styles.cardWrapper,
          isDragging && {
            transform: [{ translateY: panY }, { scale: 1.03 }],
            zIndex: 9999,
            elevation: 20,
          },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onPress}
          onLongPress={canReorder ? onDragStart : undefined}
          delayLongPress={200}
          disabled={isDragging}
        >
          <GlassCard
            padding="m"
            marginBottom="s"
            style={isDragging ? styles.draggingCard : styles.cardNormal}
          >
            <Box flexDirection="row" alignItems="center">
              {/* Position Number (Hold / Touch to drag) */}
              <View
                {...(canReorder ? panResponder.panHandlers : {})}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Box
                  width={34}
                  height={34}
                  borderRadius="m"
                  backgroundColor={isDragging ? 'primary' : 'primaryGlow'}
                  alignItems="center"
                  justifyContent="center"
                  marginRight="s"
                  borderWidth={1}
                  borderColor={isDragging ? 'primaryLight' : 'primaryGlow'}
                >
                  <Text
                    variant="captionBold"
                    color={isDragging ? 'mainBackground' : 'primaryLight'}
                    fontWeight="900"
                  >
                    #{item.position}
                  </Text>
                </Box>
              </View>

              {/* Thumbnail */}
              <Image
                source={{ uri: item.song.thumbnailUrl }}
                style={styles.thumbnail}
                resizeMode="cover"
              />

              {/* Title & Artist & Singer */}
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

              {/* Actions */}
              <Box flexDirection="row" alignItems="center" marginLeft="s" gap="xs">
                {/* Remove button (Host only) */}
                {onRemove && !isDragging && (
                  <TouchableOpacity
                    onPress={onRemove}
                    style={styles.removeBtn}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Text color="dangerLight" fontSize={13} fontWeight="800">
                      ✕
                    </Text>
                  </TouchableOpacity>
                )}

                {/* Spotify Jam Style Grab Handle */}
                {canReorder && (
                  <View
                    {...panResponder.panHandlers}
                    style={[styles.grabHandle, isDragging && styles.grabHandleActive]}
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  >
                    <View style={styles.handleBar} />
                    <View style={styles.handleBar} />
                    <View style={styles.handleBar} />
                  </View>
                )}
              </Box>
            </Box>
          </GlassCard>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  listWrapper: {
    position: 'relative',
  },
  rowContainer: {
    position: 'relative',
  },
  cardWrapper: {
    position: 'relative',
  },
  cardNormal: {
    minHeight: 74,
  },
  draggingCard: {
    minHeight: 74,
    borderColor: '#38BDF8',
    borderWidth: 1.5,
    backgroundColor: '#1E2038',
    shadowColor: '#38BDF8',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 14,
  },
  dropIndicator: {
    height: 3,
    backgroundColor: '#38BDF8',
    borderRadius: 2,
    marginVertical: 4,
    marginHorizontal: 8,
    shadowColor: '#38BDF8',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 6,
  },
  thumbnail: {
    width: 46,
    height: 46,
    borderRadius: 10,
    backgroundColor: '#1E1F2E',
    marginRight: 10,
  },
  removeBtn: {
    padding: 7,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderRadius: 8,
    marginRight: 2,
  },
  grabHandle: {
    width: 32,
    height: 34,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    gap: 3,
  },
  grabHandleActive: {
    backgroundColor: '#38BDF8',
    borderColor: '#38BDF8',
  },
  handleBar: {
    width: 14,
    height: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: 1,
  },
});
