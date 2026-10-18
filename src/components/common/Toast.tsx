import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check } from 'lucide-react-native';
import { Box, Text } from '../../theme';
import { triggerHaptic, HapticStyle } from '../../utils/haptics';

const TOAST_DURATION_MS = 3000;

export interface ToastProps {
  message: string;
  onDone: () => void;
}

/**
 * Pinned floating confirmation notification (spec FR-08, AC-15).
 * Positioned safely above device bottom navigation buttons.
 */
export const Toast: React.FC<ToastProps> = ({ message, onDone }) => {
  const insets = useSafeAreaInsets();
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const translateY = useRef(new Animated.Value(60)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    triggerHaptic(HapticStyle.Light);

    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        damping: 20,
        stiffness: 250,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 40,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        onDoneRef.current();
      });
    }, TOAST_DURATION_MS);

    return () => clearTimeout(timer);
  }, [message, translateY, opacity]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.container,
        {
          bottom: Math.max(insets.bottom + 28, 44),
          transform: [{ translateY }],
          opacity,
        },
      ]}
      testID="floating-toast"
    >
      <Box
        flexDirection="row"
        alignItems="center"
        gap="xs"
        paddingVertical="s"
        paddingHorizontal="m"
        backgroundColor="surfaceElevated"
        borderRadius="l"
        borderWidth={1}
        borderColor="success"
        style={styles.toastBox}
      >
        <Check size={16} color="#10B981" />
        <Text color="successLight" fontSize={13} fontWeight="700" numberOfLines={1}>
          {message}
        </Text>
      </Box>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 999,
  },
  toastBox: {
    backgroundColor: 'rgba(21, 23, 36, 0.96)',
    borderColor: 'rgba(16, 185, 129, 0.4)',
    borderWidth: 1,
  },
});
