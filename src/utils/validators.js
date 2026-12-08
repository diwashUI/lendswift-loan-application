/**
 * Field validators, from the brief's per-field rules.
 * Pure functions with no UI dependency, so the Zod schemas and the
 * Cypress tests can share them.
 */

/** PAN: AAAAA9999A, 4th character P (individual) or C (company). */
export const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

export function isValidPAN(value) {
  if (typeof value !== 'string') return false;
  const pan = value.trim().toUpperCase();
  if (!PAN_PATTERN.test(pan)) return false;
  return pan[3] === 'P' || pan[3] === 'C';
}

/** Mobile: 10 digits, starting with 6, 7, 8 or 9. */
export function isValidMobile(value) {
  return /^[6-9][0-9]{9}$/.test(String(value ?? '').trim());
}

/** Names: letters only (plus spaces, hyphens and apostrophes), min 2. */
export function isValidName(value) {
  const name = String(value ?? '').trim();
  return name.length >= 2 && /^[A-Za-z][A-Za-z' -]*$/.test(name);
}

/** Voter ID: ABC1234567. */
export function isValidVoterId(value) {
  return /^[A-Z]{3}[0-9]{7}$/.test(String(value ?? '').trim().toUpperCase());
}

/**
 * Indian passport: one letter followed by 7 digits (e.g. A1234567).
 * The brief lists Passport as a Step 3 field but gives no format;
 * this is the standard Indian passport pattern, recorded as an
 * interpretation (see docs/architecture.md open questions).
 */
export function isValidPassport(value) {
  return /^[A-Z][0-9]{7}$/.test(String(value ?? '').trim().toUpperCase());
}

/** Indian PIN code: 6 digits. */
export function isValidPin(value) {
  return /^[0-9]{6}$/.test(String(value ?? '').trim());
}

/**
 * GST number: 15 characters, 2-digit state code + 5 letters +
 * 4 digits + 1 letter + 1 alphanumeric + Z + 1 alphanumeric
 * (e.g. 22AAAAA0000A1Z5, the brief's Step 5 example shape).
 */
export function isValidGST(value) {
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(
    String(value ?? '').trim().toUpperCase(),
  );
}

// --- Verhoeff checksum, used for Aadhaar (12 digits) ---

const VERHOEFF_D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];

const VERHOEFF_P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 0, 1, 3, 2, 4, 9, 6, 7, 5],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

/** True when the 12-digit number passes the Verhoeff checksum. */
export function verhoeffValidate(number) {
  const digits = String(number ?? '')
    .replace(/\s/g, '')
    .split('')
    .reverse();
  if (digits.length === 0 || digits.some((d) => d < '0' || d > '9')) {
    return false;
  }
  let checksum = 0;
  for (let i = 0; i < digits.length; i += 1) {
    checksum = VERHOEFF_D[checksum][VERHOEFF_P[i % 8][Number(digits[i])]];
  }
  return checksum === 0;
}

/** Aadhaar: exactly 12 digits with a valid Verhoeff checksum. */
export function isValidAadhaar(value) {
  const digits = String(value ?? '').replace(/\s/g, '');
  return /^[0-9]{12}$/.test(digits) && verhoeffValidate(digits);
}

/** Show only the last 4 digits: "•••• •••• 1234". */
export function maskAadhaar(value) {
  const digits = String(value ?? '').replace(/\s/g, '');
  if (digits.length < 4) return digits;
  return `•••• •••• ${digits.slice(-4)}`;
}

/** Whole years between a YYYY-MM-DD date of birth and today. */
export function calculateAge(dob) {
  if (!dob) return null;
  const birth = new Date(`${dob}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age;
}
