/**
 * Signature storage helpers: validation for the e-signature captured
 * in Step 7 and shown in Step 8.
 *
 * The brief's rules: react-signature-canvas, mouse/touch, Clear
 * button, PNG base64 export, non-empty validation, shown in Step 8,
 * responsive sizing, blur overlay (not screen-capture-friendly).
 *
 * What this file does and does not do: the canvas itself is the
 * source of truth for "signed or not" — `SignaturePad.isEmpty()` is
 * checked at capture time, because a blank canvas still exports a
 * perfectly valid PNG data URL. This service only validates the
 * exported value's shape: it must be a PNG data URL of plausible
 * length, so a truncated or non-PNG value can never be stored as a
 * signature. A short or empty value is rejected with a plain message.
 *
 * Storage shape follows docs/database-design.md section 3.3: the
 * signature is stored separately as `steps.step7.signature`, a PNG
 * base64 data URL string, not inside `documents`, because it is
 * drawn, not uploaded. The co-applicant's signature (Step 6) lives
 * in `steps.step6.signature`, same shape.
 *
 * The blur overlay lives in the SignaturePad component, not here: the
 * saved signature preview is blurred until the user taps to reveal
 * it, so a casual screenshot does not capture a clean signature.
 * That is this project's reading of the brief's "blur overlay
 * (not screen-capture-friendly)": the brief does not spell out when
 * the blur applies, and blurring the live drawing surface would make
 * signing itself unusable.
 */

/** PNG data URLs, the only format the canvas exports. */
export const SIGNATURE_DATA_URL_PREFIX = 'data:image/png;base64,';

/**
 * A real signature export is far longer than this; anything at or
 * below it is an empty string, a truncated value, or not a PNG at
 * all. This is a shape floor, not a drawing test: the canvas
 * emptiness check is the real non-empty gate (see the file header).
 */
export const MIN_SIGNATURE_DATA_URL_LENGTH = 100;

/** True when the value looks like a PNG data URL of plausible length. */
export function isSignatureDataUrl(value) {
  if (typeof value !== 'string') return false;
  return (
    value.startsWith(SIGNATURE_DATA_URL_PREFIX) &&
    value.length > MIN_SIGNATURE_DATA_URL_LENGTH
  );
}

/**
 * Validate a stored signature value. Returns an error string, or
 * null when the value is usable. Used by the submission readiness
 * check and by Step 7 before it accepts a captured signature.
 */
export function validateSignatureDataUrl(value) {
  if (!value) return 'Sign in the box above to continue.';
  if (!isSignatureDataUrl(value)) {
    return 'That signature could not be read. Please sign again.';
  }
  return null;
}
