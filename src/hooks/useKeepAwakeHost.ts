import { useEffect, useId } from 'react';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';

export function useKeepAwakeHost(isHost: boolean) {
  // One tag per screen instance: on a host-transfer screen swap the new screen locks before the old one
  // unmounts, and a shared tag would let the old screen's cleanup release the new screen's lock
  const tag = `queuemic-room-${useId()}`;

  useEffect(() => {
    if (!isHost) return;

    activateKeepAwakeAsync(tag).catch(() => {
      // Wake locks are unavailable in some web browsers; the screen just follows the OS timeout there
    });

    return () => {
      deactivateKeepAwake(tag).catch(() => {});
    };
  }, [isHost, tag]);
}
