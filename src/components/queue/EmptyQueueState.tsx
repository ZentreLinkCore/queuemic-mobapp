import React from 'react';
import { Box, Text } from '../../theme';
import { NeonButton } from '../common/NeonButton';

interface EmptyQueueStateProps {
  onSearchPress: () => void;
}

export const EmptyQueueState: React.FC<EmptyQueueStateProps> = ({ onSearchPress }) => {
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
        width={72}
        height={72}
        borderRadius="full"
        backgroundColor="surfaceElevated"
        borderWidth={1}
        borderColor="primaryGlow"
        alignItems="center"
        justifyContent="center"
        marginBottom="m"
      >
        <Text fontSize={36}>🎙️</Text>
      </Box>

      <Text variant="h3" marginBottom="xs" textAlign="center">
        The Stage is Empty!
      </Text>
      <Text
        variant="bodyMuted"
        textAlign="center"
        marginBottom="l"
        paddingHorizontal="m"
      >
        Be the first to queue your favorite song. Search from millions of karaoke hits.
      </Text>

      <NeonButton
        title="⚡️ Search & Add Song"
        onPress={onSearchPress}
        variant="primary"
        size="md"
      />
    </Box>
  );
};
