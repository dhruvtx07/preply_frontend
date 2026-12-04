import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * useApi — single hook for every API interaction.
 * Gives loading / error / data plus a `run` function and auto cancellation on unmount.
 */
const useApi = (apiFn, { immediate = true, onSuccess } = {}) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);
  const mounted = useRef(true);
  const fnRef = useRef(apiFn);
  // eslint-disable-next-line react-hooks/refs -- intentional latest-callback mirror; run() always reads the freshest fn
  fnRef.current = apiFn;

  useEffect(() => {
    mounted.current = true; // reset on (re)run — survives StrictMode's setup→cleanup→setup
    return () => { mounted.current = false; };
  }, []);

  const reset = useCallback(() => {
    if (mounted.current) {
      setData(null);
      setError(null);
    }
  }, []);

  const run = useCallback(async (...args) => {
    setLoading(true);
    setError(null);
    try {
      const result = await fnRef.current(...args);
      if (mounted.current) setData(result?.data ?? result);
      onSuccess?.(result);
      return result;
    } catch (caught) {
      if (mounted.current) setError(caught);
      return { error: caught };
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [onSuccess]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- immediate-fetch contract: loading flips synchronously on mount
    if (immediate) run();
  }, [immediate, run]);

  return { data, loading, error, run, reset, setData };
};

export default useApi;
