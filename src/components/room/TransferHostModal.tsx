import React from 'react';
import { View, Text, StyleSheet, Modal } from 'react-native';
import { colors } from '../../theme/colors';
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
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <GlassCard style={styles.card} highlight>
          <Text style={styles.crown}>👑</Text>
          <Text style={styles.title}>Transfer Host Controls?</Text>
          <Text style={styles.description}>
            Are you sure you want to transfer room playback and queue authority to{' '}
            <Text style={styles.targetName}>{targetMember.nickname}</Text>?
          </Text>
          <Text style={styles.warning}>
            You will become a regular guest and will no longer control TV video playback.
          </Text>

          <View style={styles.actions}>
            <NeonButton
              title="Cancel"
              variant="ghost"
              onPress={onCancel}
              style={styles.actionBtn}
            />
            <NeonButton
              title="Yes, Transfer"
              variant="primary"
              onPress={onConfirm}
              style={styles.actionBtn}
            />
          </View>
        </GlassCard>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 5, 10, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    padding: 24,
  },
  crown: {
    fontSize: 42,
    marginBottom: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 10,
  },
  description: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 12,
  },
  targetName: {
    color: colors.secondary,
    fontWeight: '800',
  },
  warning: {
    fontSize: 12,
    color: colors.warning,
    textAlign: 'center',
    marginBottom: 24,
  },
  actions: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
  },
});
