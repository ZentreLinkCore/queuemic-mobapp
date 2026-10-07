import React from 'react';
import { Modal, StyleSheet } from 'react-native';
import { Mic } from 'lucide-react-native';
import { Box, Text, useTheme } from '../../theme';
import { GlassCard } from '../common/GlassCard';
import { NeonButton } from '../common/NeonButton';
import { AvatarBadge } from '../common/AvatarBadge';
import { useAuthStore } from '../../store/useAuthStore';
import { Song } from '../../types';

interface AddSingerModalProps {
  visible: boolean;
  song: Song | null;
  defaultSingerName: string;
  onConfirm: (singerName: string) => void;
  onCancel: () => void;
}

export const AddSingerModal: React.FC<AddSingerModalProps> = ({
  visible,
  song,
  defaultSingerName,
  onConfirm,
  onCancel,
}) => {
  const theme = useTheme();
  const { nickname: storedNickname, avatarColor } = useAuthStore();
  const displayName = (defaultSingerName || storedNickname || 'Singer').trim();

  if (!song) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent navigationBarTranslucent>
      <Box flex={1} style={styles.overlay} justifyContent="center" alignItems="center" padding="xl">
        <GlassCard highlight accentColor="primary" style={styles.card} padding="xl">
          <Box
            width={60}
            height={60}
            borderRadius="round"
            backgroundColor="primaryGlow"
            borderWidth={1}
            borderColor="primary"
            alignItems="center"
            justifyContent="center"
            marginBottom="s"
          >
            <Mic size={28} color={theme.colors.primary} strokeWidth={2.4} />
          </Box>
          <Text variant="h2" textAlign="center" marginBottom="xxs">
            Who's Singing?
          </Text>
          <Text variant="bodyBold" color="secondary" textAlign="center" numberOfLines={1}>
            {song.title}
          </Text>
          <Text variant="caption" color="textMuted" marginBottom="l">
            {song.artist}
          </Text>

          <Box
            width="100%"
            backgroundColor="surfaceHighlight"
            borderWidth={1}
            borderColor="surfaceBorder"
            borderRadius="l"
            padding="m"
            flexDirection="row"
            alignItems="center"
            gap="m"
            marginBottom="xl"
          >
            <AvatarBadge name={displayName} color={avatarColor || '#8B5CF6'} size={44} />
            <Box flex={1}>
              <Text variant="caption" color="textMuted">
                Queuing as
              </Text>
              <Text variant="bodyBold" color="text" numberOfLines={1}>
                {displayName}
              </Text>
            </Box>
          </Box>

          <Box flexDirection="row" width="100%" gap="m">
            <Box flex={1}>
              <NeonButton
                title="Cancel"
                variant="ghost"
                onPress={onCancel}
              />
            </Box>
            <Box flex={1}>
              <NeonButton
                title="Add to Queue"
                variant="primary"
                onPress={() => onConfirm(displayName)}
              />
            </Box>
          </Box>
        </GlassCard>
      </Box>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: 'rgba(5, 5, 10, 0.85)',
  },
  card: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
  },
});
