/**
 * useSignature: owns one captured signature for a step.
 *
 * The SignaturePad reports a PNG data URL when a stroke ends and an
 * empty string when cleared; this hook holds that value, validates
 * it on demand, and clears it. It is deliberately thin and
 * synchronous: unlike verification and uploads, signing has no
 * simulated server round trip.
 *
 * The non-empty guarantee comes from the pad itself (it only reports
 * after `isEmpty()` is false); `validate()` re-checks the stored
 * value's shape through the signature service, so a value restored
 * from a draft is checked the same way as a fresh drawing.
 */

import { useCallback, useState } from 'react';
import { validateSignatureDataUrl } from '../services/signature.js';

export function useSignature(initialValue = '') {
  const [signature, setSignature] = useState(initialValue);
  const [error, setError] = useState(null);

  const handleChange = useCallback((dataUrl) => {
    setSignature(dataUrl);
    setError(null);
  }, []);

  const clear = useCallback(() => {
    setSignature('');
    setError(null);
  }, []);

  const validate = useCallback(() => {
    const message = validateSignatureDataUrl(signature);
    setError(message);
    return message === null;
  }, [signature]);

  return {
    /** The stored PNG data URL, or '' when nothing is signed. */
    signature,
    /** True once a signature is captured. */
    isSigned: Boolean(signature),
    error,
    handleChange,
    clear,
    validate,
  };
}
