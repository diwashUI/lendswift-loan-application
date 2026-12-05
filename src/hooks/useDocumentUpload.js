/**
 * useDocumentUpload: drives one file's upload for a document type.
 *
 * Statuses: idle (nothing uploading) | compressing (an image is being
 * Canvas-compressed) | uploading (the simulated upload is ticking).
 * Errors live separately from status, so a failed file shows its
 * message while the uploader is ready for the next file.
 *
 * `upload(file, existingCount)` validates first, then processes the
 * file and returns the stored entry (or null when it failed). A run id
 * orphans stale results: starting a new upload while one is in flight
 * discards the late answer. A mounted guard stops state updates after
 * unmount (the wizard can move on while an upload runs).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { processUpload, validateFile } from '../services/uploads.js';

export function useDocumentUpload(docTypeKey) {
  const [status, setStatus] = useState('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const runRef = useRef(0);
  const mountedRef = useRef(true);

  // The setup re-arms the flag: under StrictMode React mounts, runs
  // this cleanup, then mounts again, so a setup that only returned a
  // cleanup would leave the flag false forever (the Day 6 bug).
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const upload = useCallback(
    async (file, existingCount) => {
      const validationError = validateFile(docTypeKey, file, existingCount);
      if (validationError) {
        setError(validationError);
        return null;
      }
      const run = runRef.current + 1;
      runRef.current = run;
      setError(null);
      setProgress(0);
      // PDFs skip compression, so they start at the uploading stage;
      // images start compressing and the service moves them on.
      setStatus(file.type.startsWith('image/') ? 'compressing' : 'uploading');
      try {
        const entry = await processUpload(file, {
          onStage: (stage) => {
            if (mountedRef.current && runRef.current === run) setStatus(stage);
          },
          onProgress: (value) => {
            if (mountedRef.current && runRef.current === run) setProgress(value);
          },
        });
        if (!mountedRef.current || runRef.current !== run) return null;
        setStatus('idle');
        setProgress(0);
        return entry;
      } catch (err) {
        if (!mountedRef.current || runRef.current !== run) return null;
        setError(err.message || 'Could not upload that file. Please try again.');
        setStatus('idle');
        setProgress(0);
        return null;
      }
    },
    [docTypeKey],
  );

  const fail = useCallback((message) => {
    setError(message);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return { status, progress, error, upload, fail, clearError };
}
