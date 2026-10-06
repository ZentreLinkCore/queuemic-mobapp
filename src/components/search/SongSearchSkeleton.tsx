import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet } from 'react-native';
import { Box, useTheme } from '../../theme';
import { GlassCard } from '../common/GlassCard';

export const SongSearchSkeleton: React.FC = () => {
  const theme = useTheme();
  const opacityAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacityAnim, {
          toValue: 0.8,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0.3,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );

    animation.start();
    return () => animation.stop();
  }, [opacityAnim]);

  const items = [1, 2, 3, 4, 5, 6];

  return (
    <Box gap="s">
      {items.map((key) => (
        <GlassCard key={key} padding="m" marginBottom="xs">
          <Box flexDirection="row" alignItems="center">
            {/* Thumbnail Skeleton */}
            <Animated.View
              style={[
                styles.thumbnail,
                {
                  backgroundColor: 'rgba(255, 255, 255, 0.12)',
                  opacity: opacityAnim,
                },
              ]}
            />

            {/* Title & Meta Skeletons */}
            <Box flex={1} marginLeft="s" gap="xs">
              <Animated.View
                style={[
                  styles.titleLine,
                  {
                    backgroundColor: 'rgba(255, 255, 255, 0.15)',
                    opacity: opacityAnim,
                    width: key % 2 === 0 ? '80%' : '65%',
                  },
                ]}
              />
              <Animated.View
                style={[
                  styles.subtitleLine,
                  {
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                    opacity: opacityAnim,
                    width: key % 2 === 0 ? '50%' : '40%',
                  },
                ]}
              />
              <Animated.View
                style={[
                  styles.pillLine,
                  {
                    backgroundColor: 'rgba(6, 182, 212, 0.15)',
                    opacity: opacityAnim,
                  },
                ]}
              />
            </Box>

            {/* Button Skeleton */}
            <Animated.View
              style={[
                styles.btnSkeleton,
                {
                  backgroundColor: 'rgba(139, 92, 246, 0.2)',
                  opacity: opacityAnim,
                },
              ]}
            />
          </Box>
        </GlassCard>
      ))}
    </Box>
  );
};

const styles = StyleSheet.create({
  thumbnail: {
    width: 56,
    height: 56,
    borderRadius: 12,
  },
  titleLine: {
    height: 14,
    borderRadius: 6,
  },
  subtitleLine: {
    height: 11,
    borderRadius: 5,
    marginTop: 2,
  },
  pillLine: {
    height: 12,
    width: 48,
    borderRadius: 4,
    marginTop: 4,
  },
  btnSkeleton: {
    width: 68,
    height: 34,
    borderRadius: 10,
    marginLeft: 8,
  },
});
