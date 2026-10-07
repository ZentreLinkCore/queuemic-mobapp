import React from 'react';
import { Modal, StyleSheet } from 'react-native';
import { Box, Text } from '../../theme';
import { GlassCard } from '../common/GlassCard';
import { NeonButton } from '../common/NeonButton';
import { RoomMember } from '../../types';

interface TransferHostModalProps {
  visible: boolean;
  targetMember: RoomMember | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export const TransferHostModal: React.FC<TransferHostModalProps> = ({
  visible,
  targetMember,
  onConfirm,
  onCancel,
}) => {
  if (!targetMember) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent navigationBarTranslucent>
      <Box flex={1} style={styles.overlay} justifyContent="center" alignItems="center" padding="xl">
        <GlassCard highlight accentColor="accent" style={styles.card} padding="xl">
          <Box
            width={60}
            height={60}
            borderRadius="round"
            backgroundColor="surfaceElevated"
            borderWidth={1}
            borderColor="accentGlow"
            alignItems="center"
            justifyContent="center"
            marginBottom="m"
          >
            <Text fontSize={32}>👑</Text>
          </Box>
          <Text variant="h2" textAlign="center" marginBottom="s">
            Transfer Host Controls?
          </Text>
          <Text variant="bodyMuted" textAlign="center" marginBottom="s">
            Are you sure you want to transfer room playback and queue authority to{' '}
            <Text color="secondary" fontWeight="800">
              {targetMember.nickname}
            </Text>
            ?
          </Text>
          <Text variant="caption" color="warning" textAlign="center" marginBottom="xl">
            You will become a regular guest and will no longer control TV video playback.
          </Text>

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
                title="Yes, Transfer"
                variant="primary"
                onPress={onConfirm}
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
