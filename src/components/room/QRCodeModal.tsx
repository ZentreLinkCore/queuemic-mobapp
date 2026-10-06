import React, { useState, useEffect } from 'react';
import { Modal, Image, StyleSheet } from 'react-native';
import QRCode from 'qrcode';
import { Box, Text } from '../../theme';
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
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Box flex={1} style={styles.overlay} justifyContent="center" alignItems="center" padding="xl">
        <GlassCard highlight accentColor="secondary" style={styles.card} padding="xl">
          <Text variant="h2" textAlign="center" marginBottom="xxs">
            Scan to Join Room
          </Text>
          <Text variant="caption" color="textMuted" textAlign="center" marginBottom="l">
            {roomName}
          </Text>

          {/* Real High-Resolution Scannable QR Code */}
          <Box
            backgroundColor="white"
            borderRadius="xl"
            padding="m"
            alignItems="center"
            justifyContent="center"
            width={220}
            height={220}
            marginBottom="l"
            style={styles.qrShadow}
          >
            {qrUri ? (
              <Image source={{ uri: qrUri }} style={styles.qrImage} resizeMode="contain" />
            ) : (
              <Box alignItems="center" justifyContent="center">
                <Text fontSize={48} marginBottom="s">
                  📱
                </Text>
                <Text variant="caption" color="textSubtle">
                  Generating QR Code...
                </Text>
              </Box>
            )}
          </Box>

          <Text variant="caption" color="textMuted" textAlign="center" marginBottom="xs">
            Point phone camera at this QR code or enter code:
          </Text>
          <Text variant="code" fontSize={30} textAlign="center" marginBottom="l">
            {roomCode}
          </Text>

          <NeonButton
            title="Done"
            variant="secondary"
            onPress={onClose}
            style={styles.fullWidth}
          />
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
  qrShadow: {
    shadowColor: '#06B6D4',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 8,
  },
  qrImage: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  fullWidth: {
    width: '100%',
  },
});
