import React from 'react';
import { Modal, StyleSheet, Linking, ScrollView, NativeModules } from 'react-native';
import { Box, Text } from '../../theme';
import { GlassCard } from './GlassCard';
import { NeonButton } from './NeonButton';
import { useAppVersionStore } from '../../store/useAppVersionStore';
import { CURRENT_APP_VERSION } from '../../api/client';

type UpdatesModule = {
  reloadAsync: () => Promise<void>;
};

let Updates: UpdatesModule | null = null;
try {
  Updates = require('expo-updates');
} catch {
  Updates = null;
}

export const VersionUpdateModal: React.FC = () => {
  const {
    versionInfo,
    isUpdateModalVisible,
    closeUpdateModal,
    dismissForToday,
    isOtaReady,
  } = useAppVersionStore();

  if (!isUpdateModalVisible || !versionInfo) return null;

  const isRequired = versionInfo.update_type === 'required';

  const handleUpdatePress = async () => {
    if (isOtaReady && Updates) {
      try {
        await Updates.reloadAsync();
      } catch (err) {
        console.warn('⚠️ [Expo Updates Reload Error]:', err);
      }
      return;
    }

    if (versionInfo.download_url) {
      try {
        const pip = NativeModules.QueueMicPip as { setPipEnabled: (enabled: boolean) => void } | undefined;
        pip?.setPipEnabled(false);
        await Linking.openURL(versionInfo.download_url);
      } catch (err) {
        console.warn('⚠️ [Open Download URL Error]:', err);
      }
    }
  };

  const handleRemindLater = () => {
    dismissForToday(versionInfo.latest_version);
  };

  return (
    <Modal
      visible={isUpdateModalVisible}
      transparent
      animationType="fade"
      onRequestClose={isRequired ? () => {} : closeUpdateModal}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <Box flex={1} style={styles.overlay} justifyContent="center" alignItems="center" padding="l">
        <GlassCard
          highlight
          accentColor={isRequired ? 'danger' : 'accent'}
          style={styles.card}
          padding="xl"
        >
          {/* Header Icon Badge */}
          <Box
            width={64}
            height={64}
            borderRadius="round"
            backgroundColor="surfaceElevated"
            borderWidth={1.5}
            borderColor={isRequired ? 'dangerGlow' : 'accentGlow'}
            alignItems="center"
            justifyContent="center"
            marginBottom="m"
            alignSelf="center"
          >
            <Text fontSize={32}>
              {isOtaReady ? '⚡' : isRequired ? '🛑' : '🚀'}
            </Text>
          </Box>

          {/* Title */}
          <Text variant="h2" textAlign="center" marginBottom="s">
            {isOtaReady
              ? 'Quick Update Ready'
              : isRequired
              ? 'Update Required'
              : 'Update Available'}
          </Text>

          {/* Subtitle */}
          <Text variant="bodyMuted" textAlign="center" marginBottom="m">
            {isOtaReady
              ? 'A fresh update has been downloaded in the background. Restart to apply immediately.'
              : isRequired
              ? 'Your installed version is no longer supported by QueueMic. Please update before joining or creating rooms.'
              : 'A newer version of QueueMic is available with the latest features and fixes.'}
          </Text>

          {/* Version Pill Info */}
          <Box
            flexDirection="row"
            justifyContent="center"
            alignItems="center"
            gap="s"
            backgroundColor="surfaceElevated"
            paddingVertical="s"
            paddingHorizontal="m"
            borderRadius="m"
            marginBottom="m"
            borderWidth={1}
            borderColor="surfaceBorder"
          >
            <Text variant="caption" color="textMuted">
              Current:{' '}
              <Text variant="caption" color="text">
                v{CURRENT_APP_VERSION}
              </Text>
            </Text>
            <Text variant="caption" color="accent">
              ➔
            </Text>
            <Text variant="caption" color="textMuted">
              Target:{' '}
              <Text
                variant="caption"
                color={isRequired ? 'danger' : 'secondary'}
                fontWeight="800"
              >
                v{isRequired ? versionInfo.minimum_supported_version : versionInfo.latest_version}
              </Text>
            </Text>
          </Box>

          {/* Release Notes */}
          {Boolean(versionInfo.release_notes) && (
            <Box
              backgroundColor="surfaceElevated"
              padding="m"
              borderRadius="m"
              marginBottom="l"
              maxHeight={140}
              borderWidth={1}
              borderColor="surfaceBorder"
            >
              <Text variant="caption" color="secondary" fontWeight="800" marginBottom="xs">
                What&apos;s New:
              </Text>
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text variant="caption" color="text" lineHeight={18}>
                  {versionInfo.release_notes}
                </Text>
              </ScrollView>
            </Box>
          )}

          {/* Action Buttons */}
          <Box width="100%" gap="s">
            <NeonButton
              title={
                isOtaReady
                  ? '🔄 Restart App Now'
                  : isRequired
                  ? '📲 Update App Now'
                  : '📲 Update Now'
              }
              variant={isRequired ? 'danger' : 'primary'}
              size="lg"
              onPress={handleUpdatePress}
            />

            {!isRequired && !isOtaReady && (
              <Box flexDirection="row" gap="s" width="100%">
                <Box flex={1}>
                  <NeonButton
                    title="Remind Me Later"
                    variant="ghost"
                    size="md"
                    onPress={handleRemindLater}
                  />
                </Box>
                <Box flex={1}>
                  <NeonButton
                    title="Continue"
                    variant="glass"
                    size="md"
                    onPress={closeUpdateModal}
                  />
                </Box>
              </Box>
            )}
          </Box>
        </GlassCard>
      </Box>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: 'rgba(5, 6, 12, 0.88)',
  },
  card: {
    width: '100%',
    maxWidth: 400,
  },
});
