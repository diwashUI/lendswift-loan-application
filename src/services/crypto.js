/**
 * AES-256-GCM encryption for auto-save, via the Web Crypto API.
 *
 * The brief prescribes exactly this: AES-256-GCM, a fresh random IV per
 * save, LocalStorage persistence. A 256-bit key is generated per loan
 * type and stored as JWK next to the ciphertext (see draftStorage.js).
 * That is obfuscation, not true at-rest security, and is documented as
 * a known limitation in docs/database-design.md rather than silently
 * "fixed": the brief names LocalStorage and Web Crypto and no
 * passphrase, so this is implemented as specified.
 *
 * Envelope: base64( IV (12 bytes) || ciphertext ). GCM authentication
 * means tampering is detected at decrypt time (OperationError) instead
 * of silently producing wrong data.
 */

const IV_LENGTH_BYTES = 12;

/** A fresh 256-bit AES-GCM key, extractable so it can be stored as JWK. */
export async function generateDraftKey() {
  return window.crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt'],
  );
}

/** Export a key to JWK (a plain JSON object) for LocalStorage. */
export async function exportDraftKey(key) {
  return window.crypto.subtle.exportKey('jwk', key);
}

/** Import a stored JWK back into a usable key. */
export async function importDraftKey(jwk) {
  return window.crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt'],
  );
}

function bytesToBase64(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return window.btoa(binary);
}

function base64ToBytes(base64) {
  const binary = window.atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encrypt a UTF-8 string. Returns base64(IV || ciphertext).
 * Throws when Web Crypto is unavailable (non-secure context).
 */
export async function encryptText(key, plaintext) {
  if (!window.crypto?.subtle) {
    throw new Error('Web Crypto is unavailable in this browser');
  }
  const iv = window.crypto.getRandomValues(new Uint8Array(IV_LENGTH_BYTES));
  const data = new TextEncoder().encode(plaintext);
  const ciphertext = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    data,
  );
  const envelope = new Uint8Array(iv.length + ciphertext.byteLength);
  envelope.set(iv, 0);
  envelope.set(new Uint8Array(ciphertext), iv.length);
  return bytesToBase64(envelope);
}

/**
 * Decrypt a base64(IV || ciphertext) envelope back to a UTF-8 string.
 * Throws (OperationError) when the data was tampered with or the key
 * is wrong; callers treat that as a corrupt draft.
 */
export async function decryptText(key, payload) {
  if (!window.crypto?.subtle) {
    throw new Error('Web Crypto is unavailable in this browser');
  }
  const envelope = base64ToBytes(payload);
  if (envelope.length <= IV_LENGTH_BYTES) {
    throw new Error('Draft payload is too short to hold an IV');
  }
  const iv = envelope.slice(0, IV_LENGTH_BYTES);
  const ciphertext = envelope.slice(IV_LENGTH_BYTES);
  const data = await window.crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext,
  );
  return new TextDecoder().decode(data);
}
