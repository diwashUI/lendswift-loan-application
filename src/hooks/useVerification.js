/**
 * useVerification: drives one document's simulated check.
 *
 * Statuses: idle (nothing checked yet) | checking (the 1.5s spinner)
 * | verified (green badge) | invalid (the number was malformed, so
 * no check ran; the field's own validation error covers this).
 *
 * A run id orphans stale results: if the user edits the number while
 * a check is in flight, the late answer is ignored and the new value
 * starts its own check. `reset()` is called by the field on every
 * change, so a badge never claims a number it no longer matches.
 * A mounted guard stops state updates after the step unmounts (the
 * wizard lets the user continue while a check is still running).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { verifyDocument } from '../services/verification.js';

export function useVerification() {
  const [status, setStatus] = useState('idle');
  const [result, setResult] = useState(null);
  const runRef = useRef(0);
  const mountedRef = useRef(true);

  // The setup re-arms the flag: under StrictMode React mounts, runs
  // this cleanup, then mounts again, so a setup that only returned a
  // cleanup would leave the flag false forever and every check would
  // be discarded as "unmounted".
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const verify = useCallback(async (kind, value) => {
    const run = runRef.current + 1;
    runRef.current = run;
    setResult(null);
    setStatus('checking');
    const outcome = await verifyDocument(kind, value);
    if (!mountedRef.current || runRef.current !== run) return outcome;
    if (outcome.status === 'verified') {
      setResult(outcome);
      setStatus('verified');
    } else {
      setStatus('invalid');
    }
    return outcome;
  }, []);

  const reset = useCallback(() => {
    runRef.current += 1;
    setResult(null);
    setStatus('idle');
  }, []);

  return { status, result, verify, reset };
}
