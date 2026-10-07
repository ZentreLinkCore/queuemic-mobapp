import { useEffect, useRef } from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import * as ScreenOrientation from 'expo-screen-orientation';
import { usePlaybackStore } from '../store/usePlaybackStore';

/**
 * Keeps fullscreen and landscape together, both ways:
 * - rotating the device enters fullscreen in landscape and leaves it in portrait;
 * - while fullscreen, the screen follows the device into landscape even when the phone's auto-rotate is off;
 *   leaving fullscreen hands rotation back to the phone's own setting.
 * Reacts to the rotation only, so the fullscreen button still works while the device stays put.
 */
export function useAutoLandscapeFullscreen() {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const previousLandscape = useRef<boolean | null>(null);
  const isFullscreen = usePlaybackStore((s) => s.isFullscreen);

  useEffect(() => {
    if (previousLandscape.current !== isLandscape) {
      // On entry only landscape acts, so opening the screen in portrait keeps the user's own fullscreen state
      if (previousLandscape.current !== null || isLandscape) {
        usePlaybackStore.getState().setFullscreen(isLandscape);
      }
      previousLandscape.current = isLandscape;
    }
  }, [isLandscape]);

  useEffect(() => {
    // Browsers only allow an orientation lock inside document fullscreen; the web layout already fills the window
    if (Platform.OS === 'web') return;
    if (isFullscreen) {
      // Stay in whatever orientation the screen is in, then follow the device as it turns. ALL is Android's full
      // sensor mode, which rotates even when the phone's auto-rotate is off (iOS still honours its rotation lock).
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.ALL).catch(() => {});
    } else {
      ScreenOrientation.unlockAsync().catch(() => {});
    }
  }, [isFullscreen]);
}
