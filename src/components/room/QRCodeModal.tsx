import React, { useMemo } from 'react';
import { Modal, StyleSheet } from 'react-native';
import QRCode from 'qrcode';
import Svg, { Rect, Path } from 'react-native-svg';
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
  // Pure JavaScript QR Code calculation (zero Canvas/DOM/Buffer dependency, 100% native mobile compatible)
  const qrSvgData = useMemo(() => {
    if (!roomCode) return null;
    try {
      const qr = QRCode.create(roomCode.trim().toUpperCase(), {
        errorCorrectionLevel: 'M',
      });
      const numCells = qr.modules.size;
      const data = qr.modules.data;
      let path = '';
      for (let row = 0; row < numCells; row++) {
        for (let col = 0; col < numCells; col++) {
          if (data[row * numCells + col]) {
            path += `M${col},${row}h1v1h-1z `;
          }
        }
      }
      return { path, numCells };
    } catch (err) {
      console.warn('QR Code generation error:', err);
      return null;
    }
  }, [roomCode]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Box flex={1} style={styles.overlay} justifyContent="center" alignItems="center" padding="xl">
        <GlassCard highlight accentColor="secondary" style={styles.card} padding="xl">
          <Text variant="h2" textAlign="center" marginBottom="xxs">
            Scan to Join Room
          </Text>
          <Text variant="caption" color="textMuted" textAlign="center" marginBottom="l">
            {roomName}
          </Text>

          {/* Real Vector Scannable QR Code */}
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
            {qrSvgData ? (
              <Svg
                width={190}
                height={190}
                viewBox={`-2 -2 ${qrSvgData.numCells + 4} ${qrSvgData.numCells + 4}`}
              >
                <Rect
                  x="-2"
                  y="-2"
                  width={qrSvgData.numCells + 4}
                  height={qrSvgData.numCells + 4}
                  fill="#FFFFFF"
                />
                <Path d={qrSvgData.path} fill="#0A0A14" />
              </Svg>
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
  fullWidth: {
    width: '100%',
  },
});
