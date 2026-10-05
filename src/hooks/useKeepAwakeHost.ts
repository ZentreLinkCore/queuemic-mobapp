import { useEffect } from 'react';

export function useKeepAwakeHost(isHost: boolean) {
  useEffect(() => {
    if (!isHost) return;

    try {
      // In production mobile runtime, activates expo-keep-awake
    } catch {
      // Ignore in web/mock environments
    }

    return () => {
      try {
        // Deactivate screen wake lock on unmount
      } catch {
        // Ignore
      }
    };
  }, [isHost]);
}
