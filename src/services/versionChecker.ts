import { Platform } from 'react-native';
import { apiClient, CURRENT_APP_VERSION } from '../api/client';
import { useAppVersionStore } from '../store/useAppVersionStore';
import { AppVersionData, ApiResponse } from '../types';

type UpdatesModule = {
  reloadAsync: () => Promise<void>;
  checkForUpdateAsync: () => Promise<{ isAvailable: boolean }>;
  fetchUpdateAsync: () => Promise<{ isNew: boolean }>;
};

let Updates: UpdatesModule | null = null;
try {
  Updates = require('expo-updates');
} catch {
  Updates = null;
}

const SNOOZE_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours

export async function checkAppVersion(isManualCheck = false): Promise<AppVersionData | null> {
  const versionStore = useAppVersionStore.getState();
  versionStore.setIsChecking(true);

  try {
    const res = await apiClient.get<ApiResponse<AppVersionData>>('/app/version', {
      params: {
        platform: Platform.OS,
        current_version: CURRENT_APP_VERSION,
      },
    });

    const versionData = res.data?.data;
    if (!versionData) {
      versionStore.setIsChecking(false);
      return null;
    }

    versionStore.setVersionInfo(versionData);

    // 1. Mandatory Update Check
    if (versionData.update_type === 'required') {
      versionStore.triggerRequiredUpdate(
        versionData.minimum_supported_version,
        versionData.download_url,
        CURRENT_APP_VERSION
      );
      versionStore.setIsChecking(false);
      return versionData;
    }
    versionStore.clearRequiredUpdate();

    // 2. Check for Expo OTA Updates if compatible
    if (versionData.is_ota_compatible && Updates && !__DEV__) {
      try {
        const updateCheck = await Updates.checkForUpdateAsync();
        if (updateCheck.isAvailable) {
          const fetchResult = await Updates.fetchUpdateAsync();
          if (fetchResult.isNew) {
            versionStore.setIsOtaReady(true);
            versionStore.openUpdateModal();
            versionStore.setIsChecking(false);
            return versionData;
          }
        }
      } catch (otaErr) {
        console.warn('⚠️ [Expo OTA Update Check Error]:', otaErr);
      }
    }

    // 3. Optional Update Check
    if (versionData.update_type === 'optional') {
      const { dismissedAtMs, dismissedVersion } = versionStore;
      const isSnoozed =
        dismissedVersion === versionData.latest_version &&
        dismissedAtMs !== null &&
        Date.now() - dismissedAtMs < SNOOZE_DURATION_MS;

      if (!isSnoozed || isManualCheck) {
        versionStore.openUpdateModal();
      }
    }

    versionStore.setIsChecking(false);
    return versionData;
  } catch (err) {
    console.warn('⚠️ [Version Check Failed / Offline]:', err);
    // An earlier required result for this same build keeps the lock; any other failure lets the app open
    const required = useAppVersionStore.getState().requiredUpdate;
    if (required && required.appVersion === CURRENT_APP_VERSION) {
      versionStore.triggerRequiredUpdate(required.minimumVersion, required.downloadUrl, required.appVersion);
    }
    versionStore.setIsChecking(false);
    return null;
  }
}
