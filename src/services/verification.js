/**
 * Simulated identity verification (PAN / Aadhaar).
 *
 * The brief requires a simulated check: a 1.5s spinner, then a green
 * Verified badge. There is no real backend, database or API in this
 * app (client-side only), so there is nothing to call. This service
 * pretends to call the issuer: a well-formed number waits the full
 * delay, then comes back verified with a reference. A malformed
 * number is rejected at once, with no delay, because no check was
 * ever sent. Verification is informational, never a gate: the wizard
 * lets the user continue while a check is still running.
 *
 * Honest limit: this proves the number is well-formed, not that it
 * belongs to the applicant. A real integration would call the
 * issuer's API here and could return "not found"; this simulation
 * has no such outcome, by design, and Step 3 reuses this same
 * service for PAN when it lands.
 */

import { isValidAadhaar, isValidPAN, maskAadhaar } from '../utils/validators.js';

/** The brief's simulated verification delay: 1.5 seconds. */
export const VERIFICATION_DELAY_MS = 1500;

export const VERIFICATION_KINDS = {
  PAN: 'pan',
  AADHAAR: 'aadhaar',
};

/** PAN masking: first 5 letters and last letter shown, digits hidden. */
export function maskPAN(value) {
  const pan = String(value ?? '')
    .trim()
    .toUpperCase();
  if (pan.length !== 10) return pan;
  return `${pan.slice(0, 5)}••••${pan.slice(-1)}`;
}

export function maskVerifiedValue(kind, value) {
  return kind === VERIFICATION_KINDS.PAN ? maskPAN(value) : maskAadhaar(value);
}

function isWellFormed(kind, value) {
  return kind === VERIFICATION_KINDS.PAN ? isValidPAN(value) : isValidAadhaar(value);
}

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Simulate verifying one document.
 *
 * Returns `{ status: 'verified', kind, reference, verifiedAt,
 * maskedValue }` after the delay, or `{ status: 'invalid', kind,
 * reason }` immediately when the number is malformed. `delayMs` is
 * overridable so tests can shorten the wait; production always uses
 * the brief's 1500 ms.
 */
export async function verifyDocument(kind, value, { delayMs = VERIFICATION_DELAY_MS } = {}) {
  const clean = String(value ?? '')
    .trim()
    .toUpperCase();
  if (!isWellFormed(kind, clean)) {
    return {
      status: 'invalid',
      kind,
      reason:
        kind === VERIFICATION_KINDS.PAN
          ? 'Enter a valid PAN (AAAAA9999A).'
          : 'Enter a valid 12-digit Aadhaar number.',
    };
  }
  await wait(delayMs);
  return {
    status: 'verified',
    kind,
    reference: `LSV-${kind.toUpperCase()}-${clean.slice(-4)}-${Date.now()
      .toString(36)
      .toUpperCase()}`,
    verifiedAt: new Date().toISOString(),
    maskedValue: maskVerifiedValue(kind, clean),
  };
}

export const verifyPAN = (value, options) => verifyDocument(VERIFICATION_KINDS.PAN, value, options);

export const verifyAadhaar = (value, options) =>
  verifyDocument(VERIFICATION_KINDS.AADHAAR, value, options);
