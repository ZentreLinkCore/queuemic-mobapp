import React from 'react';
import { Box, Text } from '../../theme';
import { KaraokeQueueItem } from '../../types';

interface NextUpOverlayProps {
  nextItem: KaraokeQueueItem | null;
}

export const NextUpOverlay: React.FC<NextUpOverlayProps> = ({ nextItem }) => {
  if (!nextItem) {
    return (
      <Box
        flexDirection="row"
        alignItems="center"
        backgroundColor="glass"
        borderWidth={1}
        borderColor="surfaceBorder"
        borderRadius="l"
        padding="m"
        marginTop="s"
      >
        <Text variant="caption" color="textMuted" fontStyle="italic">
          Next Up: Queue is clear ✨
        </Text>
      </Box>
    );
  }

  return (
    <Box
      flexDirection="row"
      alignItems="center"
      backgroundColor="surfaceElevated"
      borderWidth={1}
      borderColor="accentGlow"
      borderRadius="l"
      padding="m"
      marginTop="s"
    >
      <Box
        backgroundColor="accent"
        paddingHorizontal="s"
        paddingVertical="xxs"
        borderRadius="s"
        marginRight="m"
      >
        <Text variant="badge" color="textInverse">
          UP NEXT
        </Text>
      </Box>
      <Box flex={1}>
        <Text variant="bodyBold" numberOfLines={1}>
          {nextItem.song.title}
        </Text>
        <Text variant="caption" color="textMuted" marginTop="xxs">
          Singer:{' '}
          <Text color="secondary" fontWeight="700">
            {nextItem.singerName}
          </Text>
        </Text>
      </Box>
    </Box>
  );
};
