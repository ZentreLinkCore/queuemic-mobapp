import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import jsQR from 'jsqr';
import { colors } from '../../theme/colors';
import { GlassCard } from '../common/GlassCard';
import { NeonButton } from '../common/NeonButton';

interface QRScannerModalProps {
  visible: boolean;
  onCodeScanned: (code: string) => void;
  onClose: () => void;
}

export const QRScannerModal: React.FC<QRScannerModalProps> = ({
  visible,
  onCodeScanned,
  onClose,
}) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [flashActive, setFlashActive] = useState(false);
  const [webError, setWebError] = useState<string | null>(null);

  // Web camera stream refs
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Scanning laser animation
  const laserAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setScanned(false);
      setWebError(null);

      // Start laser scan animation loop
      Animated.loop(
        Animated.sequence([
          Animated.timing(laserAnim, {
            toValue: 1,
            duration: 2000,
            useNativeDriver: true,
          }),
          Animated.timing(laserAnim, {
            toValue: 0,
            duration: 2000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, [visible, laserAnim]);

  // Parse raw text, URL, or JSON payload to extract the 6-character room code
  const extractRoomCode = (rawData: string): string | null => {
    if (!rawData) return null;
    const trimmed = rawData.trim();

    // 1. JSON payload { code: "ABCDEF" }
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed?.code && typeof parsed.code === 'string') {
        return parsed.code.trim().toUpperCase();
      }
    } catch {}

    // 2. URL parameter e.g. https://.../join?code=ABCDEF or /rooms/ABCDEF
    if (trimmed.includes('http://') || trimmed.includes('https://')) {
      const urlMatch = trimmed.match(/[?&]code=([A-Za-z0-9]{4,8})/i) || trimmed.match(/\/rooms\/([A-Za-z0-9]{4,8})/i);
      if (urlMatch && urlMatch[1]) {
        return urlMatch[1].toUpperCase();
      }
    }

    // 3. Raw 4 to 8 alphanumeric code (e.g. K7P9X2)
    const codeMatch = trimmed.match(/^[A-Za-z0-9]{4,8}$/);
    if (codeMatch) {
      return trimmed.toUpperCase();
    }

    return null;
  };

  const handleValidCode = (extractedCode: string) => {
    if (scanned) return;
    setScanned(true);

    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }

    onCodeScanned(extractedCode);
    onClose();
  };

  // --- Web Camera & jsQR Implementation ---
  useEffect(() => {
    if (Platform.OS !== 'web' || !visible) return;

    let isActive = true;

    const startWebCamera = async () => {
      try {
        if (!navigator?.mediaDevices?.getUserMedia) {
          setWebError('Camera not supported by this browser.');
          return;
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 640 } },
        });

        if (!isActive) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.setAttribute('playsinline', 'true');
          await videoRef.current.play();
          scanWebFrame();
        }
      } catch (err: any) {
        console.warn('Web Camera error:', err);
        setWebError('Camera access was denied or is unavailable. Please allow camera access in browser settings.');
      }
    };

    const scanWebFrame = () => {
      if (!isActive || scanned) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const qrCode = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert',
          });

          if (qrCode && qrCode.data) {
            const extracted = extractRoomCode(qrCode.data);
            if (extracted) {
              handleValidCode(extracted);
              return;
            }
          }
        }
      }

      animationFrameRef.current = requestAnimationFrame(scanWebFrame);
    };

    startWebCamera();

    return () => {
      isActive = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, [visible, scanned]);

  const laserTranslateY = laserAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 210],
  });

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.overlay}>
        <GlassCard style={styles.card} highlight>
          <View style={styles.header}>
            <Text style={styles.title}>📷 Scan TV QR Code</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.7}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.subtitle}>
            Point your camera at the QR code shown on the TV / Host screen.
          </Text>

          {/* Scanner Viewfinder Box */}
          <View style={styles.cameraBox}>
            {Platform.OS === 'web' ? (
              <View style={styles.webCameraContainer}>
                {webError ? (
                  <View style={styles.permissionBox}>
                    <Text style={styles.permissionEmoji}>📷</Text>
                    <Text style={styles.permissionTitle}>Camera Access Required</Text>
                    <Text style={styles.permissionSubtitle}>{webError}</Text>
                  </View>
                ) : (
                  <>
                    <video
                      ref={videoRef as any}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        borderRadius: 16,
                      }}
                      autoPlay
                      muted
                      playsInline
                    />
                    <canvas ref={canvasRef as any} style={{ display: 'none' }} />
                  </>
                )}
              </View>
            ) : (
              // Native iOS / Android Expo CameraView
              <>
                {!permission ? (
                  <View style={styles.loadingBox}>
                    <ActivityIndicator size="large" color={colors.primary} />
                  </View>
                ) : !permission.granted ? (
                  <View style={styles.permissionBox}>
                    <Text style={styles.permissionEmoji}>📷</Text>
                    <Text style={styles.permissionTitle}>Camera Permission Needed</Text>
                    <Text style={styles.permissionSubtitle}>
                      Allow camera access to scan the TV QR code automatically.
                    </Text>
                    <NeonButton
                      title="Grant Camera Access"
                      onPress={requestPermission}
                      variant="primary"
                      size="sm"
                      style={styles.permissionBtn}
                    />
                  </View>
                ) : (
                  <CameraView
                    style={StyleSheet.absoluteFill}
                    facing="back"
                    enableTorch={flashActive}
                    barcodeScannerSettings={{
                      barcodeTypes: ['qr'],
                    }}
                    onBarcodeScanned={(result) => {
                      if (!scanned && result?.data) {
                        const code = extractRoomCode(result.data);
                        if (code) {
                          handleValidCode(code);
                        }
                      }
                    }}
                  />
                )}
              </>
            )}

            {/* Viewfinder Target Reticle Overlay */}
            <View style={styles.reticleOverlay} pointerEvents="none">
              <View style={[styles.corner, styles.cornerTL]} />
              <View style={[styles.corner, styles.cornerTR]} />
              <View style={[styles.corner, styles.cornerBL]} />
              <View style={[styles.corner, styles.cornerBR]} />

              {/* Animated Laser Scanning Line */}
              <Animated.View
                style={[
                  styles.laserLine,
                  {
                    transform: [{ translateY: laserTranslateY }],
                  },
                ]}
              />
            </View>
          </View>

          {/* Bottom Actions */}
          <View style={styles.bottomActions}>
            {Platform.OS !== 'web' && (
              <TouchableOpacity
                onPress={() => setFlashActive(!flashActive)}
                style={[styles.actionIconBtn, flashActive && styles.actionIconBtnActive]}
                activeOpacity={0.7}
              >
                <Text style={styles.actionIconText}>{flashActive ? '🔦 On' : '💡 Flash'}</Text>
              </TouchableOpacity>
            )}

            <NeonButton
              title="Cancel"
              variant="ghost"
              onPress={onClose}
              style={styles.cancelBtn}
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
    backgroundColor: 'rgba(5, 5, 10, 0.88)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    padding: 22,
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: 6,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: '800',
  },
  subtitle: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: 18,
    lineHeight: 17,
  },
  cameraBox: {
    width: 250,
    height: 250,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#000000',
    borderWidth: 2,
    borderColor: colors.borderLight,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  webCameraContainer: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  permissionBox: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionEmoji: {
    fontSize: 36,
    marginBottom: 8,
  },
  permissionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 4,
    textAlign: 'center',
  },
  permissionSubtitle: {
    fontSize: 11,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: 12,
    lineHeight: 16,
  },
  permissionBtn: {
    width: '100%',
  },
  reticleOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-start',
    alignItems: 'center',
    padding: 16,
  },
  corner: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderColor: colors.secondary,
  },
  cornerTL: {
    top: 14,
    left: 14,
    borderTopWidth: 3,
    borderLeftWidth: 3,
    borderTopLeftRadius: 6,
  },
  cornerTR: {
    top: 14,
    right: 14,
    borderTopWidth: 3,
    borderRightWidth: 3,
    borderTopRightRadius: 6,
  },
  cornerBL: {
    bottom: 14,
    left: 14,
    borderBottomWidth: 3,
    borderLeftWidth: 3,
    borderBottomLeftRadius: 6,
  },
  cornerBR: {
    bottom: 14,
    right: 14,
    borderBottomWidth: 3,
    borderRightWidth: 3,
    borderBottomRightRadius: 6,
  },
  laserLine: {
    width: '90%',
    height: 2.5,
    backgroundColor: colors.secondary,
    shadowColor: colors.secondary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: 8,
    borderRadius: 2,
    marginTop: 18,
  },
  bottomActions: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
    alignItems: 'center',
  },
  actionIconBtn: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIconBtnActive: {
    backgroundColor: 'rgba(245, 158, 11, 0.25)',
    borderWidth: 1,
    borderColor: colors.accent,
  },
  actionIconText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  cancelBtn: {
    flex: 1,
  },
});
