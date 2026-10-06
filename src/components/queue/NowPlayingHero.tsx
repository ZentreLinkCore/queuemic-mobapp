import React from 'react';
import { Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Box, Text, useTheme } from '../../theme';
import { GlassCard } from '../common/GlassCard';
import { KaraokeQueueItem } from '../../types';

interface NowPlayingHeroProps {
  item: KaraokeQueueItem | null;
  onPressPlayer?: () => void;
  isHost?: boolean;
}

export const NowPlayingHero: React.FC<NowPlayingHeroProps> = ({
  item,
  onPressPlayer,
  isHost = false,
}) => {
  const theme = useTheme();

  if (!item) {
    return (
      <GlassCard marginBottom="l">
        <Box alignItems="center" justifyContent="center" paddingVertical="l">
          <Box
            width={48}
            height={48}
            borderRadius="full"
            backgroundColor="surfaceElevated"
            alignItems="center"
            justifyContent="center"
            marginBottom="s"
          >
            <Text fontSize={22}>🎵</Text>
          </Box>
          <Text variant="bodyBold" color="text">
            No Song Playing
          </Text>
          <Text variant="caption" color="textMuted" marginTop="xxs">
            Search and add songs to start the party!
          </Text>
        </Box>
      </GlassCard>
    );
  }

  return (
    <TouchableOpacity
      activeOpacity={onPressPlayer ? 0.85 : 1}
      onPress={onPressPlayer}
      disabled={!onPressPlayer}
    >
      <GlassCard highlight accentColor="success" marginBottom="l">
        {/* Header Badges */}
        <Box
          flexDirection="row"
          justifyContent="space-between"
          alignItems="center"
          marginBottom="m"
        >
          <Box
            flexDirection="row"
            alignItems="center"
            backgroundColor="successGlow"
            borderWidth={1}
            borderColor="success"
            paddingHorizontal="s"
            paddingVertical="xxs"
            borderRadius="m"
          >
            <Box
              width={8}
              height={8}
              borderRadius="full"
              backgroundColor="success"
              marginRight="xs"
            />
            <Text variant="badge" color="success">
              NOW PLAYING
            </Text>
          </Box>

          {isHost && (
            <Box
              backgroundColor="primaryGlow"
              paddingHorizontal="s"
              paddingVertical="xxs"
              borderRadius="m"
              borderWidth={1}
              borderColor="primary"
            >
              <Text variant="captionBold" color="primaryLight">
                📺 TV Mode Active
              </Text>
            </Box>
          )}
        </Box>

        {/* Main Song Info */}
        <Box flexDirection="row" alignItems="center" marginBottom="m">
          <Image
            source={{ uri: item.song.thumbnailUrl }}
            style={styles.thumbnail}
            resizeMode="cover"
          />
          <Box flex={1} marginLeft="m">
            <Text variant="h3" numberOfLines={2} letterSpacing={-0.2}>
              {item.song.title}
            </Text>
            <Text variant="bodyMuted" numberOfLines={1} marginTop="xxs" marginBottom="s">
              {item.song.artist}
            </Text>

            <Box
              flexDirection="row"
              alignItems="center"
              backgroundColor="secondaryGlow"
              paddingHorizontal="s"
              paddingVertical="xxs"
              borderRadius="s"
              alignSelf="flex-start"
              borderWidth={1}
              borderColor="secondary"
            >
              <Text fontSize={11} marginRight="xs">
                🎤
              </Text>
              <Text variant="caption" color="textMuted" marginRight="xs">
                Singer:
              </Text>
              <Text variant="captionBold" color="secondary" numberOfLines={1}>
                {item.singerName}
              </Text>
            </Box>
          </Box>
        </Box>

        {/* Glowing Progress Track */}
        <Box
          height={4}
          backgroundColor="surfaceElevated"
          borderRadius="full"
          overflow="hidden"
          marginBottom="xs"
        >
          <Box
            width="45%"
            height="100%"
            backgroundColor="primary"
            borderRadius="full"
          />
        </Box>

        {/* Footer Meta */}
        <Box flexDirection="row" justifyContent="space-between" alignItems="center">
          <Text variant="caption" color="textSubtle" fontFamily="monospace">
            01:15
          </Text>
          <Text variant="caption" color="textSubtle" fontFamily="monospace">
            {item.song.durationFormatted}
          </Text>
        </Box>
      </GlassCard>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  thumbnail: {
    width: 72,
    height: 72,
    borderRadius: 14,
    backgroundColor: '#1E1F2E',
  },
});
