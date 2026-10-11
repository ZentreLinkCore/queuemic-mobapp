import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppVersionData } from '../types';

interface AppVersionState {
  versionInfo: AppVersionData | null;
  isUpdateModalVisible: boolean;
  isChecking: boolean;
  dismissedAtMs: number | null;
  dismissedVersion: string | null;
  isOtaReady: boolean;
  /** Kept on disk: an offline launch of the same build is still locked (spec EC-04); an updated build is not */
  requiredUpdate: { appVersion: string; minimumVersion: string; downloadUrl: string } | null;
  setVersionInfo: (info: AppVersionData | null) => void;
  openUpdateModal: () => void;
  closeUpdateModal: () => void;
  dismissForToday: (version: string) => void;
  triggerRequiredUpdate: (minVersion?: string, downloadUrl?: string, appVersion?: string) => void;
  clearRequiredUpdate: () => void;
  setIsChecking: (checking: boolean) => void;
  setIsOtaReady: (ready: boolean) => void;
}

export const useAppVersionStore = create<AppVersionState>()(
  persist(
    (set, get) => ({
      versionInfo: null,
      isUpdateModalVisible: false,
      isChecking: false,
      dismissedAtMs: null,
      dismissedVersion: null,
      isOtaReady: false,
      requiredUpdate: null,

      setVersionInfo: (info) => set({ versionInfo: info }),

      openUpdateModal: () => set({ isUpdateModalVisible: true }),

      closeUpdateModal: () => {
        const current = get().versionInfo;
        if (current?.update_type === 'required') return;
        set({ isUpdateModalVisible: false });
      },

      dismissForToday: (version) => {
        set({
          isUpdateModalVisible: false,
          dismissedAtMs: Date.now(),
          dismissedVersion: version,
        });
      },

      triggerRequiredUpdate: (minVersion, downloadUrl, appVersion) => {
        const current = get().versionInfo;
        const versionInfo: AppVersionData = {
          latest_version: minVersion || current?.latest_version || '1.0.0',
          minimum_supported_version: minVersion || current?.minimum_supported_version || '1.0.0',
          release_notes: current?.release_notes || 'A required version update is necessary to continue.',
          update_type: 'required',
          download_url: downloadUrl || current?.download_url || 'https://play.google.com/store/apps/details?id=com.queuemic.app',
          is_ota_compatible: false,
        };
        set({
          isUpdateModalVisible: true,
          versionInfo,
          requiredUpdate: appVersion
            ? {
                appVersion,
                minimumVersion: versionInfo.minimum_supported_version,
                downloadUrl: versionInfo.download_url,
              }
            : get().requiredUpdate,
        });
      },

      clearRequiredUpdate: () => set({ requiredUpdate: null }),

      setIsChecking: (isChecking) => set({ isChecking }),

      setIsOtaReady: (isOtaReady) => set({ isOtaReady }),
    }),
    {
      name: 'queuemic-app-version-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        dismissedAtMs: state.dismissedAtMs,
        dismissedVersion: state.dismissedVersion,
        requiredUpdate: state.requiredUpdate,
      }),
    }
  )
);
