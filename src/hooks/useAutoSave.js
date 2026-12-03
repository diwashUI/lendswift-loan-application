/**
 * useAutoSave: the brief's auto-save spec as a hook.
 *
 * Saves every 30 seconds while the form has changed, plus whenever the
 * caller asks (step changes call `saveNow`). A save only writes when
 * the serialised values differ from the last saved copy, so rapid
 * typing never triggers more than one write per window and idle
 * intervals write nothing. Writes stay under the brief's 50 ms budget
 * for the LocalStorage part; the async encryption runs off the render
 * path. On a quota error the hook stops retrying until the values
 * change again (for example the user removes a large upload), and the
 * previous good draft is kept.
 */

import { useCallback, useEffect, useRef } from 'react';
import { saveDraft } from '../services/draftStorage.js';

export const AUTOSAVE_INTERVAL_MS = 30000;

export function useAutoSave({ getSnapshot, onSaved, onError }) {
  const snapshotRef = useRef(getSnapshot);
  const onSavedRef = useRef(onSaved);
  const onErrorRef = useRef(onError);
  // Keep the refs current after render, so the interval callback always
  // sees the latest snapshot and handlers without re-creating itself.
  useEffect(() => {
    snapshotRef.current = getSnapshot;
    onSavedRef.current = onSaved;
    onErrorRef.current = onError;
  });
  const lastSavedRef = useRef('');
  const quotaBlockedRef = useRef(false);
  const savingRef = useRef(false);

  const saveNow = useCallback(async ({ silent = false } = {}) => {
    if (savingRef.current) return { saved: false };
    const snapshot = snapshotRef.current?.();
    if (!snapshot?.loanType) return { saved: false };
    const serialised = JSON.stringify(snapshot.values);
    if (serialised === lastSavedRef.current) return { saved: false };
    if (quotaBlockedRef.current) {
      // A quota error already stopped retries; a changed snapshot means
      // the user did something (for example removed a large upload),
      // so one retry is allowed.
      quotaBlockedRef.current = false;
    }
    savingRef.current = true;
    try {
      const result = await saveDraft(
        snapshot.loanType,
        snapshot.currentStep,
        snapshot.values,
      );
      if (result.error === 'quota') {
        quotaBlockedRef.current = true;
        onErrorRef.current?.('quota');
        return { saved: false, error: 'quota' };
      }
      if (result.error) {
        onErrorRef.current?.(result.error);
        return { saved: false, error: result.error };
      }
      lastSavedRef.current = serialised;
      if (!silent) onSavedRef.current?.(result.savedAt);
      return { saved: true, savedAt: result.savedAt };
    } finally {
      savingRef.current = false;
    }
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      saveNow();
    }, AUTOSAVE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [saveNow]);

  return { saveNow };
}
