import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Extracts `retryAfterSeconds` from a 429 API error (either the JSON
 * `error.details.retryAfterSeconds` field or the `Retry-After` header).
 */
export const extractRetryAfterSeconds = (error) => {
  const fromDetails = error?.response?.data?.error?.details?.retryAfterSeconds
    ?? error?.details?.retryAfterSeconds;
  const fromHeader = error?.response?.headers?.['retry-after'];
  const raw = fromDetails ?? fromHeader;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? Math.ceil(parsed) : 0;
};

/**
 * Live 1-second countdown timer driven by backend throttle responses.
 */
const useCooldown = ({ onExpire } = {}) => {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const isCoolingDown = secondsLeft > 0;
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    if (!isCoolingDown) return undefined;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          onExpireRef.current?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isCoolingDown]);

  const startCooldown = useCallback((seconds) => {
    const next = Math.max(0, Math.ceil(Number(seconds) || 0));
    setSecondsLeft(next);
    return next;
  }, []);

  const startFromResponse = useCallback((body) => {
    const retryAfter = Number(body?.data?.retryAfterSeconds);
    if (Number.isFinite(retryAfter) && retryAfter > 0) {
      const next = Math.ceil(retryAfter);
      setSecondsLeft(next);
      return next;
    }
    return 0;
  }, []);

  const startFromError = useCallback((error) => {
    const retryAfter = extractRetryAfterSeconds(error);
    if (retryAfter > 0) setSecondsLeft(retryAfter);
    return retryAfter;
  }, []);

  const resetCooldown = useCallback(() => {
    setSecondsLeft(0);
  }, []);

  return {
    secondsLeft,
    isCoolingDown,
    startCooldown,
    startFromResponse,
    startFromError,
    resetCooldown,
  };
};

export default useCooldown;
