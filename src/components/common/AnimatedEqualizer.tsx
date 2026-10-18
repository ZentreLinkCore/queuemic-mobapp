import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet } from 'react-native';

export interface AnimatedEqualizerProps {
  isPlaying?: boolean;
  color?: string;
  size?: 'sm' | 'md';
}

/**
 * Animated Equalizer Waveform matching webapp's stage live indicator.
 * Displays 3 bouncing vertical bars when song playback is active.
 */
export const AnimatedEqualizer: React.FC<AnimatedEqualizerProps> = ({
  isPlaying = true,
  color = '#10B981',
  size = 'sm',
}) => {
  const isMd = size === 'md';

  const s1 = useRef(new Animated.Value(0.25)).current;
  const s2 = useRef(new Animated.Value(0.75)).current;
  const s3 = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    if (!isPlaying) {
      Animated.parallel([
        Animated.timing(s1, { toValue: 0.25, duration: 150, useNativeDriver: true }),
        Animated.timing(s2, { toValue: 0.25, duration: 150, useNativeDriver: true }),
        Animated.timing(s3, { toValue: 0.25, duration: 150, useNativeDriver: true }),
      ]).start();
      return;
    }

    const anim1 = Animated.loop(
      Animated.sequence([
        Animated.timing(s1, { toValue: 1.0, duration: 380, useNativeDriver: true }),
        Animated.timing(s1, { toValue: 0.25, duration: 380, useNativeDriver: true }),
      ])
    );

    const anim2 = Animated.loop(
      Animated.sequence([
        Animated.timing(s2, { toValue: 0.25, duration: 460, useNativeDriver: true }),
        Animated.timing(s2, { toValue: 0.85, duration: 460, useNativeDriver: true }),
      ])
    );

    const anim3 = Animated.loop(
      Animated.sequence([
        Animated.timing(s3, { toValue: 0.95, duration: 400, useNativeDriver: true }),
        Animated.timing(s3, { toValue: 0.25, duration: 400, useNativeDriver: true }),
      ])
    );

    anim1.start();
    anim2.start();
    anim3.start();

    return () => {
      anim1.stop();
      anim2.stop();
      anim3.stop();
    };
  }, [isPlaying, s1, s2, s3]);

  return (
    <View style={[styles.container, isMd && styles.containerMd]}>
      <Animated.View
        style={[
          styles.bar,
          isMd && styles.barMd,
          { backgroundColor: color, transform: [{ scaleY: s1 }] },
        ]}
      />
      <Animated.View
        style={[
          styles.bar,
          isMd && styles.barMd,
          { backgroundColor: color, transform: [{ scaleY: s2 }] },
        ]}
      />
      <Animated.View
        style={[
          styles.bar,
          isMd && styles.barMd,
          { backgroundColor: color, transform: [{ scaleY: s3 }] },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 14,
    gap: 2,
    marginRight: 4,
    paddingBottom: 1,
  },
  containerMd: {
    height: 18,
    gap: 2.5,
    marginRight: 6,
  },
  bar: {
    width: 2.5,
    height: 13,
    borderRadius: 2,
    transformOrigin: 'bottom',
  },
  barMd: {
    width: 3,
    height: 16,
    borderRadius: 2.5,
    transformOrigin: 'bottom',
  },
});
