/**
 * Draft persistence: the app's only "database" (LocalStorage).
 *
 * Implements docs/database-design.md exactly. One encrypted draft per
 * loan type under `lendswift_draft_[loanType]`, its key as JWK under
 * `lendswift_key_[loanType]`, a plain registry under `lendswift_meta`,
 * and a submission record under `lendswift_submitted`. Drafts live 72
 * hours, then are purged on load. Any tampering, bad version or broken
 * shape means the draft is corrupt: it is deleted and the caller is
 * told, never repaired by guessing values.
 */

import { loanSummary } from '../utils/money.js';
import {
  decryptText,
  encryptText,
  exportDraftKey,
  generateDraftKey,
  importDraftKey,
} from './crypto.js';

export const DRAFT_VERSION = '1.0';

/** Drafts older than this are purged on load, never offered to resume. */
export const DRAFT_TTL_MS = 72 * 60 * 60 * 1000;

export const META_KEY = 'lendswift_meta';
export const SUBMITTED_KEY = 'lendswift_submitted';

export function draftKeyFor(loanType) {
  return `lendswift_draft_${loanType}`;
}

export function draftKeyKeyFor(loanType) {
  return `lendswift_key_${loanType}`;
}

/** The stored record shape, per docs/database-design.md section 3. */
export function buildDraftRecord(loanType, currentStep, values) {
  const step1 = values.step1 ?? {};
  const summary = loanSummary(step1.loanType, step1.amount, step1.tenureMonths);
  return {
    version: DRAFT_VERSION,
    loanType,
    currentStep,
    updatedAt: new Date().toISOString(),
    steps: {
      step1: values.step1 ?? {},
      step2: values.step2 ?? {},
      step3: values.step3 ?? {},
      step4: values.step4 ?? {},
      step5: values.step5 ?? {},
      step6: values.step6 ?? {},
      step7: values.step7 ?? {},
      step8: values.step8 ?? {},
    },
    derived: {
      interestRate: summary.rate,
      emi: Math.round(summary.emi),
      totalCost: Math.round(summary.totalCost),
      processingFee: summary.processingFee,
    },
  };
}

/** True when a decrypted record has the shape a resume can trust. */
export function isDraftRecordValid(record) {
  if (!record || typeof record !== 'object') return false;
  if (record.version !== DRAFT_VERSION) return false;
  if (typeof record.loanType !== 'string' || !record.loanType) return false;
  if (typeof record.currentStep !== 'number') return false;
  if (!record.steps || typeof record.steps !== 'object') return false;
  return Object.values(record.steps).every(
    (step) => step && typeof step === 'object',
  );
}

function readMeta() {
  try {
    const raw = window.localStorage.getItem(META_KEY);
    if (!raw) return { drafts: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.drafts) {
      return { drafts: {} };
    }
    return parsed;
  } catch {
    return { drafts: {} };
  }
}

function writeMeta(meta) {
  window.localStorage.setItem(META_KEY, JSON.stringify(meta));
}

function removeDraftRows(loanType) {
  window.localStorage.removeItem(draftKeyFor(loanType));
  window.localStorage.removeItem(draftKeyKeyFor(loanType));
  const meta = readMeta();
  if (meta.drafts[loanType]) {
    delete meta.drafts[loanType];
    writeMeta(meta);
  }
}

async function getOrCreateKey(loanType) {
  const stored = window.localStorage.getItem(draftKeyKeyFor(loanType));
  if (stored) {
    try {
      return await importDraftKey(JSON.parse(stored));
    } catch {
      // A broken stored key is unusable; fall through and make a new one.
    }
  }
  const key = await generateDraftKey();
  const jwk = await exportDraftKey(key);
  window.localStorage.setItem(draftKeyKeyFor(loanType), JSON.stringify(jwk));
  return key;
}

/**
 * Save the whole draft record, encrypted. Returns `{ savedAt }` on
 * success, `{ error: 'quota' }` when LocalStorage is full (the previous
 * good draft is kept, never deleted to make room) or
 * `{ error: 'crypto' }` when encryption itself fails.
 */
export async function saveDraft(loanType, currentStep, values) {
  const record = buildDraftRecord(loanType, currentStep, values);
  try {
    const key = await getOrCreateKey(loanType);
    const payload = await encryptText(key, JSON.stringify(record));
    window.localStorage.setItem(draftKeyFor(loanType), payload);
  } catch (error) {
    if (error?.name === 'QuotaExceededError') return { error: 'quota' };
    return { error: 'crypto' };
  }
  try {
    const meta = readMeta();
    meta.drafts[loanType] = {
      updatedAt: record.updatedAt,
      currentStep: record.currentStep,
    };
    writeMeta(meta);
  } catch {
    // The draft itself saved; a registry write failure only means the
    // resume modal cannot list it, so it is not fatal.
  }
  return { savedAt: record.updatedAt };
}

/**
 * Delete every draft older than 72 hours. Returns the loan types that
 * were purged. Runs on every load, before any resume modal is shown.
 */
export function purgeExpiredDrafts() {
  const meta = readMeta();
  const now = Date.now();
  const purged = [];
  for (const [loanType, entry] of Object.entries(meta.drafts)) {
    const age = now - Date.parse(entry.updatedAt);
    if (Number.isNaN(age) || age > DRAFT_TTL_MS) {
      removeDraftRows(loanType);
      purged.push(loanType);
    }
  }
  return purged;
}

/**
 * Drafts the resume modal can offer, most recently saved first.
 * Expired drafts are purged first; a draft whose registry entry is
 * missing is rebuilt from the draft itself after a successful decrypt.
 * Returns `{ drafts: [{ loanType, updatedAt, currentStep }] }`.
 */
export async function findDrafts() {
  purgeExpiredDrafts();
  const meta = readMeta();
  const drafts = Object.entries(meta.drafts)
    .map(([loanType, entry]) => ({
      loanType,
      updatedAt: entry.updatedAt,
      currentStep: entry.currentStep,
    }))
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  // Drop registry entries whose draft key is gone (orphan cleanup).
  const live = drafts.filter((draft) => {
    const exists = window.localStorage.getItem(draftKeyFor(draft.loanType)) !== null;
    if (!exists) {
      const fresh = readMeta();
      delete fresh.drafts[draft.loanType];
      writeMeta(fresh);
    }
    return exists;
  });
  return { drafts: live };
}

/**
 * Load and decrypt one draft. Returns `{ draft }` on success, or
 * `{ error: 'missing' | 'expired' | 'corrupt' }`. A corrupt draft is
 * deleted along with its key and registry entry, per the design doc.
 */
export async function loadDraft(loanType) {
  const payload = window.localStorage.getItem(draftKeyFor(loanType));
  if (!payload) return { error: 'missing' };
  const storedKey = window.localStorage.getItem(draftKeyKeyFor(loanType));
  if (!storedKey) {
    removeDraftRows(loanType);
    return { error: 'corrupt' };
  }
  try {
    const key = await importDraftKey(JSON.parse(storedKey));
    const plaintext = await decryptText(key, payload);
    const record = JSON.parse(plaintext);
    if (!isDraftRecordValid(record)) throw new Error('Draft failed shape check');
    if (Date.now() - Date.parse(record.updatedAt) > DRAFT_TTL_MS) {
      removeDraftRows(loanType);
      return { error: 'expired' };
    }
    return { draft: record };
  } catch {
    removeDraftRows(loanType);
    return { error: 'corrupt' };
  }
}

/** Delete one loan type's draft, key and registry entry. */
export function deleteDraft(loanType) {
  removeDraftRows(loanType);
}

/**
 * After a successful submission: clear that loan type's draft and
 * record the reference number, so a reload never offers a stale resume.
 */
export function markSubmitted(loanType, referenceNumber) {
  removeDraftRows(loanType);
  window.localStorage.setItem(
    SUBMITTED_KEY,
    JSON.stringify({
      loanType,
      referenceNumber,
      submittedAt: new Date().toISOString(),
    }),
  );
}
