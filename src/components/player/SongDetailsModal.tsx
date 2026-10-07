import React from 'react';
import { Modal, Image, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Box, Text, useTheme } from '../../theme';
import { GlassCard } from '../common/GlassCard';
import { NeonButton } from '../common/NeonButton';
import { KaraokeQueueItem } from '../../types';

interface SongDetailsModalProps {
  visible: boolean;
  songItem: KaraokeQueueItem | null;
  onClose: () => void;
  badgeLabel?: string;
  badgeColor?: 'primary' | 'secondary' | 'accent' | 'success' | 'danger';
}

export const SongDetailsModal: React.FC<SongDetailsModalProps> = ({
  visible,
  songItem,
  onClose,
  badgeLabel = 'NOW PLAYING',
  badgeColor = 'accent',
}) => {
  const theme = useTheme();

  if (!songItem) return null;

  const song = songItem.song;
  const title = song?.title || (songItem as any)?.title || 'Karaoke Song';
  const artist = song?.artist || (songItem as any)?.artist || 'YouTube Karaoke';
  const singer = songItem.singerName || (songItem as any)?.singer_name || 'Singer';
  const duration = song?.durationFormatted || (song as any)?.duration_formatted || (song?.durationSeconds ? `${Math.floor(song.durationSeconds / 60)}:${String(song.durationSeconds % 60).padStart(2, '0')}` : null);
  const thumbnail = song?.thumbnailUrl || (song as any)?.thumbnail_url || (song?.externalVideoId ? `https://img.youtube.com/vi/${song.externalVideoId}/hqdefault.jpg` : null);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Box flex={1} style={styles.overlay} justifyContent="center" alignItems="center" padding="l">
        <GlassCard highlight accentColor={badgeColor} style={styles.card} padding="l">
          {/* Header Row */}
          <Box flexDirection="row" justifyContent="space-between" alignItems="center" marginBottom="m">
            <Box
              backgroundColor={badgeColor}
              paddingHorizontal="m"
              paddingVertical="xxs"
              borderRadius="m"
            >
              <Text fontSize={11} fontWeight="900" color="black" letterSpacing={0.8}>
                {badgeLabel}
              </Text>
            </Box>

            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </Box>

          <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll}>
            {/* Song Thumbnail */}
            {thumbnail ? (
              <Box
                width="100%"
                height={160}
                borderRadius="l"
                overflow="hidden"
                marginBottom="m"
                backgroundColor="black"
                borderWidth={1}
                borderColor="surfaceBorderLight"
              >
                <Image source={{ uri: thumbnail }} style={styles.thumbnail} resizeMode="cover" />
              </Box>
            ) : null}

            {/* Full Song Title */}
            <Text variant="h2" color="text" marginBottom="xs" lineHeight={24}>
              {title}
            </Text>

            {/* Artist / Channel */}
            <Text variant="bodyBold" color="textMuted" marginBottom="l">
              {artist}
            </Text>

            {/* Meta Details Card */}
            <Box
              backgroundColor="surfaceElevated"
              borderWidth={1}
              borderColor="surfaceBorder"
              borderRadius="m"
              padding="m"
              gap="s"
              marginBottom="l"
            >
              {/* Singer Row */}
              <Box flexDirection="row" justifyContent="space-between" alignItems="center">
                <Text variant="bodyMuted" fontSize={13}>
                  Singer on Stage
                </Text>
                <Box flexDirection="row" alignItems="center" gap="xs">
                  <Text fontSize={14}>🎤</Text>
                  <Text variant="bodyBold" color="secondary" fontSize={14}>
                    {singer}
                  </Text>
                </Box>
              </Box>

              {/* Duration Row */}
              {duration && (
                <Box
                  flexDirection="row"
                  justifyContent="space-between"
                  alignItems="center"
                  borderTopWidth={1}
                  borderTopColor="surfaceBorder"
                  paddingTop="s"
                >
                  <Text variant="bodyMuted" fontSize={13}>
                    Duration
                  </Text>
                  <Text variant="bodyBold" color="text" fontSize={13} fontFamily="monospace">
                    ⏱ {duration}
                  </Text>
                </Box>
              )}

              {/* Source Provider */}
              <Box
                flexDirection="row"
                justifyContent="space-between"
                alignItems="center"
                borderTopWidth={1}
                borderTopColor="surfaceBorder"
                paddingTop="s"
              >
                <Text variant="bodyMuted" fontSize={13}>
                  Source
                </Text>
                <Text variant="captionBold" color="primaryLight">
                  ▶ YouTube Karaoke
                </Text>
              </Box>
            </Box>
          </ScrollView>

          {/* Close Button */}
          <NeonButton
            title="Close"
            variant="secondary"
            onPress={onClose}
            size="md"
            style={styles.fullWidth}
          />
        </GlassCard>
      </Box>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: 'rgba(5, 5, 10, 0.88)',
  },
  card: {
    width: '100%',
    maxWidth: 380,
    maxHeight: '85%',
  },
  scroll: {
    width: '100%',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '800',
  },
  fullWidth: {
    width: '100%',
    marginTop: 8,
  },
});
