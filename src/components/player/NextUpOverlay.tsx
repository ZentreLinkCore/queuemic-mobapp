import React, { useState } from 'react';
import { TouchableOpacity } from 'react-native';
import { Box, Text } from '../../theme';
import { KaraokeQueueItem } from '../../types';
import { SongDetailsModal } from './SongDetailsModal';

interface NextUpOverlayProps {
  nextItem: KaraokeQueueItem | null;
}

export const NextUpOverlay: React.FC<NextUpOverlayProps> = ({ nextItem }) => {
  const [isDetailsVisible, setIsDetailsVisible] = useState(false);

  if (!nextItem) {
    return null;
  }

  const songTitle = nextItem.song?.title || (nextItem as any)?.title || 'Karaoke Track';
  const singer = nextItem.singerName || (nextItem as any)?.singer_name || 'Singer';

  return (
    <>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => setIsDetailsVisible(true)}
      >
        <Box
          flexDirection="row"
          alignItems="center"
          backgroundColor="surfaceElevated"
          borderWidth={1}
          borderColor="surfaceBorderLight"
          borderRadius="l"
          paddingHorizontal="m"
          paddingVertical="m"
          marginTop="xs"
          marginBottom="s"
          style={{
            shadowColor: '#000000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.25,
            shadowRadius: 4,
          }}
        >
          {/* Amber Up Next Pill Badge */}
          <Box
            backgroundColor="accent"
            paddingHorizontal="m"
            paddingVertical="xs"
            borderRadius="m"
            marginRight="m"
            alignItems="center"
            justifyContent="center"
          >
            <Text
              fontSize={11}
              fontWeight="900"
              color="black"
              letterSpacing={0.5}
            >
              UP NEXT
            </Text>
          </Box>

          {/* Song Title and Singer */}
          <Box flex={1}>
            <Text
              fontSize={13}
              fontWeight="800"
              color="text"
              numberOfLines={1}
              style={{ textTransform: 'uppercase' }}
            >
              {songTitle}
            </Text>
            <Text fontSize={12} color="textMuted" marginTop="xxs">
              Singer:{' '}
              <Text color="secondary" fontWeight="800">
                {singer}
              </Text>
            </Text>
          </Box>
        </Box>
      </TouchableOpacity>

      <SongDetailsModal
        visible={isDetailsVisible}
        songItem={nextItem}
        onClose={() => setIsDetailsVisible(false)}
        badgeLabel="UP NEXT ⚡️"
        badgeColor="accent"
      />
    </>
  );
};
