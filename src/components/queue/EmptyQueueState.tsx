import React from 'react';
import { StyleSheet, Platform } from 'react-native';
import { Box, Text } from '../../theme';

interface EmptyQueueStateProps {
  onSearchPress?: () => void;
}

export const EmptyQueueState: React.FC<EmptyQueueStateProps> = () => {
  return (
    <Box
      alignItems="center"
      justifyContent="center"
      paddingVertical="huge"
      paddingHorizontal="xl"
      backgroundColor="glass"
      borderRadius="xxl"
      borderWidth={1}
      borderColor="surfaceBorder"
      borderStyle="dashed"
      marginVertical="l"
    >
      <Box
        width={76}
        height={76}
        borderRadius="round"
        backgroundColor="surfaceElevated"
        borderWidth={1.5}
        borderColor="primaryGlow"
        alignItems="center"
        justifyContent="center"
        marginBottom="m"
        style={styles.iconCircle}
      >
        <Text style={styles.emojiText}>🎙️</Text>
      </Box>

      <Text variant="h3" marginBottom="xs" textAlign="center">
        The Stage is Empty!
      </Text>
      <Text
        variant="bodyMuted"
        textAlign="center"
        paddingHorizontal="m"
      >
        Be the first to queue your favorite song. Search from millions of karaoke hits.
      </Text>
    </Box>
  );
};

const styles = StyleSheet.create({
  iconCircle: {
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 6,
    overflow: 'visible',
  },
  emojiText: {
    fontSize: 36,
    lineHeight: Platform.select({ ios: 46, android: 48, default: 46 }),
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
    overflow: 'visible',
  },
});
