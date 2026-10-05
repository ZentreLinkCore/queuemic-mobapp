import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { colors } from '../../theme/colors';
import { GlassCard } from '../common/GlassCard';
import { NeonButton } from '../common/NeonButton';

interface QRCodeModalProps {
  visible: boolean;
  roomCode: string;
  roomName: string;
  onClose: () => void;
}

export const QRCodeModal: React.FC<QRCodeModalProps> = ({
  visible,
  roomCode,
  roomName,
  onClose,
}) => {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <GlassCard style={styles.card} highlight>
          <Text style={styles.title}>Scan to Join Room</Text>
          <Text style={styles.roomName}>{roomName}</Text>

          {/* Simulated QR Code Graphic */}
          <View style={styles.qrContainer}>
            <View style={styles.qrPlaceholder}>
              <Text style={styles.qrIcon}>📱</Text>
              <Text style={styles.qrSubtext}>Point Camera Here</Text>
              <View style={styles.codeBadge}>
                <Text style={styles.codeText}>{roomCode}</Text>
              </View>
            </View>
          </View>

          <Text style={styles.instruction}>
            Ask friends to open Karaoke Party and scan this code or type:
          </Text>
          <Text style={styles.codeHighlight}>{roomCode}</Text>

          <NeonButton
            title="Done"
            variant="secondary"
            onPress={onClose}
            style={styles.closeBtn}
          />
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
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 4,
  },
  roomName: {
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: 20,
  },
  qrContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    width: 200,
    height: 200,
    marginBottom: 20,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  qrPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrIcon: {
    fontSize: 48,
    marginBottom: 8,
  },
  qrSubtext: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
    marginBottom: 10,
  },
  codeBadge: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  codeText: {
    color: '#38BDF8',
    fontWeight: '800',
    fontSize: 16,
    letterSpacing: 2,
  },
  instruction: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: 8,
    lineHeight: 18,
  },
  codeHighlight: {
    fontSize: 32,
    fontWeight: '900',
    color: colors.secondary,
    letterSpacing: 6,
    marginBottom: 24,
  },
  closeBtn: {
    width: '100%',
  },
});
