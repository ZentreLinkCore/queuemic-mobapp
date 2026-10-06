import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, Image } from 'react-native';
import QRCode from 'qrcode';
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
  const [qrUri, setQrUri] = useState<string | null>(null);

  useEffect(() => {
    if (visible && roomCode) {
      QRCode.toDataURL(roomCode, {
        width: 300,
        margin: 2,
        color: {
          dark: '#0A0A14',
          light: '#FFFFFF',
        },
      })
        .then(setQrUri)
        .catch((err) => console.warn('QR Code generation error:', err));
    }
  }, [visible, roomCode]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <GlassCard style={styles.card} highlight>
          <Text style={styles.title}>Scan to Join Room</Text>
          <Text style={styles.roomName}>{roomName}</Text>

          {/* Real High-Resolution Scannable QR Code */}
          <View style={styles.qrContainer}>
            {qrUri ? (
              <Image source={{ uri: qrUri }} style={styles.qrImage} resizeMode="contain" />
            ) : (
              <View style={styles.qrPlaceholder}>
                <Text style={styles.qrIcon}>📱</Text>
                <Text style={styles.qrSubtext}>Generating QR Code...</Text>
              </View>
            )}
          </View>

          <Text style={styles.instruction}>
            Point phone camera at this QR code or enter code:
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
    marginBottom: 16,
  },
  qrContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    width: 220,
    height: 220,
    marginBottom: 18,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  qrImage: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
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
  },
  instruction: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: 6,
    lineHeight: 18,
  },
  codeHighlight: {
    fontSize: 32,
    fontWeight: '900',
    color: colors.secondary,
    letterSpacing: 6,
    marginBottom: 20,
    fontFamily: 'monospace',
  },
  closeBtn: {
    width: '100%',
  },
});
