import React, { useMemo, useState, useEffect } from 'react';
import { Modal, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import QRCode from 'qrcode';
import Svg, { Rect, Path } from 'react-native-svg';
import { QrCode as QrIcon, Copy, Check, X } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';
import { Box, Text, useTheme } from '../../theme';
import { GlassCard } from '../common/GlassCard';
import { NeonButton } from '../common/NeonButton';

export interface QRCodeModalProps {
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
  const theme = useTheme();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (copied) {
      const timer = setTimeout(() => setCopied(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [copied]);

  const webBaseUrl = process.env.EXPO_PUBLIC_WEB_URL || 'https://queuemic.com';
  const joinUrl = useMemo(() => {
    if (!roomCode) return '';
    return `${webBaseUrl}/join?code=${roomCode.trim().toUpperCase()}`;
  }, [roomCode, webBaseUrl]);

  // Pure JavaScript QR Code calculation (zero Canvas/DOM/Buffer dependency, 100% native mobile compatible)
  const qrSvgData = useMemo(() => {
    if (!joinUrl) return null;
    try {
      const qr = QRCode.create(joinUrl, {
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
  }, [joinUrl]);

  const handleCopyLink = async () => {
    if (!joinUrl) return;
    try {
      await Clipboard.setStringAsync(joinUrl);
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      setCopied(true);
    } catch (err) {
      console.warn('Failed to copy invite link:', err);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <Box
        flex={1}
        style={styles.overlay}
        justifyContent="center"
        alignItems="center"
        padding="xl"
      >
        <GlassCard highlight accentColor="secondary" style={styles.card} padding="l">
          {/* Close X Button in top corner */}
          <TouchableOpacity
            onPress={onClose}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={styles.closeBtn}
            activeOpacity={0.7}
          >
            <X size={20} color={theme.colors.textMuted} />
          </TouchableOpacity>

          <Box flexDirection="row" alignItems="center" justifyContent="center" gap="xs" marginBottom="xxs">
            <QrIcon size={20} color="#06B6D4" />
            <Text variant="h3" textAlign="center">
              Scan to Join Room
            </Text>
          </Box>
          <Text variant="caption" color="textMuted" textAlign="center" marginBottom="m" numberOfLines={1}>
            {roomName}
          </Text>

          {/* Real Vector Scannable QR Code */}
          <Box
            backgroundColor="white"
            borderRadius="xl"
            padding="m"
            alignItems="center"
            justifyContent="center"
            width={210}
            height={210}
            marginBottom="m"
            style={styles.qrShadow}
          >
            {qrSvgData ? (
              <Svg
                width={180}
                height={180}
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
                <Text fontSize={40} marginBottom="s">
                  📱
                </Text>
                <Text variant="caption" color="textSubtle">
                  Generating QR Code...
                </Text>
              </Box>
            )}
          </Box>

          <Text variant="caption" color="textMuted" textAlign="center" marginBottom="xs">
            Or enter Room Code manually:
          </Text>
          <Box
            backgroundColor="surfaceElevated"
            borderWidth={1}
            borderColor="surfaceBorderLight"
            borderRadius="m"
            paddingHorizontal="l"
            paddingVertical="xs"
            marginBottom="m"
          >
            <Text
              style={{
                fontSize: 26,
                fontWeight: '900',
                color: '#FFFFFF',
                fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
                letterSpacing: 4,
                textAlign: 'center',
              }}
            >
              {roomCode.toUpperCase()}
            </Text>
          </Box>

          {/* Copy Direct Invite Link Button */}
          <TouchableOpacity
            onPress={handleCopyLink}
            activeOpacity={0.8}
            style={styles.copyBtn}
          >
            {copied ? (
              <Box flexDirection="row" alignItems="center" justifyContent="center" gap="xs">
                <Check size={16} color="#A7F3D0" strokeWidth={2.5} />
                <Text style={styles.copyBtnText}>Link Copied!</Text>
              </Box>
            ) : (
              <Box flexDirection="row" alignItems="center" justifyContent="center" gap="xs">
                <Copy size={16} color="#FFFFFF" strokeWidth={2} />
                <Text style={styles.copyBtnText}>Copy Direct Invite Link</Text>
              </Box>
            )}
          </TouchableOpacity>

          {/* Done Button */}
          <NeonButton
            title="Done"
            variant="ghost"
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
    maxWidth: 340,
    alignItems: 'center',
    position: 'relative',
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    padding: 6,
    zIndex: 10,
  },
  qrShadow: {
    shadowColor: '#06B6D4',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 8,
  },
  copyBtn: {
    width: '100%',
    backgroundColor: '#06B6D4',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    shadowColor: '#06B6D4',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  copyBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  fullWidth: {
    width: '100%',
  },
});
