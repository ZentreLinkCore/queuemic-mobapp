import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export const HapticStyle = Haptics.ImpactFeedbackStyle;

/**
 * Tap feedback on phones; skipped on web. impactAsync rejects on devices without haptics, and a try/catch
 * around the call would not catch that rejection, so it is caught on the promise.
 */
export function triggerHaptic(style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light): void {
  if (Platform.OS === 'web') return;
  Haptics.impactAsync(style).catch(() => {});
}
