import { useCallback, useRef } from 'react';

/**
 * Double-tap guard: runs a submit only when none is in flight and `cooldownMs` has passed since the last one.
 * A blocked call resolves to undefined without running.
 */
export function useSubmitGuard(cooldownMs: number = 500) {
  const inFlightRef = useRef(false);
  const lastStartedAtRef = useRef(0);

  return useCallback(
    async <T,>(submit: () => Promise<T>): Promise<T | undefined> => {
      const now = Date.now();
      if (inFlightRef.current || now - lastStartedAtRef.current < cooldownMs) return undefined;

      inFlightRef.current = true;
      lastStartedAtRef.current = now;
      try {
        return await submit();
      } finally {
        inFlightRef.current = false;
      }
    },
    [cooldownMs]
  );
}
