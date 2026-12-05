/**
 * Upload service: validation, simulated progress, file-to-entry.
 *
 * The brief's upload rules, implemented client-side (there is no
 * backend): only PDF/JPG/PNG, a per-type size limit from the Step 7
 * table, at most 3 files per document type. Images pass through
 * Canvas compression first; PDFs are stored as-is. The upload itself
 * is simulated with a short progress run, because there is no server
 * to receive the file.
 *
 * A processed file becomes a plain JSON object, exactly the shape
 * docs/database-design.md section 3.3 specifies, so the Day 5
 * auto-save can persist it in the encrypted draft and a reload (or a
 * crash) recovers it: `{ id, name, type, size, compressedSize, data }`.
 * `data` is a base64 data URL; `compressedSize` is null for PDFs and
 * for images that needed no compression. `type` keeps the original
 * MIME type; a compressed image's `data` is a JPEG data URL.
 *
 * Known limit, carried from the Day 5 design: several large images
 * can push the encrypted draft past LocalStorage's ~5 MB quota. The
 * auto-save already warns on quota instead of failing silently.
 */

import { DOCUMENT_TYPES, MAX_FILES_PER_TYPE } from '../constants/documents.js';
import { formatFileSize } from '../utils/format.js';
import { compressImageIfNeeded } from '../utils/imageCompression.js';

/** Simulated upload time: long enough to see, short enough not to annoy. */
export const SIMULATED_UPLOAD_MS = 700;

export function invalidTypeMessage(docType) {
  return `Only ${docType.formats.join(', ')} files are allowed for ${docType.label}.`;
}

export function tooLargeMessage(docType, file) {
  return `${file.name} is ${formatFileSize(file.size)}; the limit for ${docType.label} is ${formatFileSize(docType.maxSizeBytes)}.`;
}

export function tooManyMessage(docType) {
  return `You can upload at most ${MAX_FILES_PER_TYPE} files for ${docType.label}.`;
}

/**
 * Validate one file against a document type. Returns an error string
 * or null. `existingCount` is how many files the type already has;
 * the 3-file cap counts those too. Validation runs on the file as
 * picked: a 3 MB photo is over the Photo 2 MB limit even though
 * compression could shrink it, because the limit is a rule about
 * what may be submitted, while compression is about what is stored.
 */
export function validateFile(docTypeKey, file, existingCount = 0) {
  const docType = DOCUMENT_TYPES[docTypeKey];
  if (!docType) return 'Unknown document type.';
  if (!file) return 'Choose a file to upload.';
  if (existingCount >= MAX_FILES_PER_TYPE) return tooManyMessage(docType);
  if (!docType.mimeTypes.includes(file.type)) return invalidTypeMessage(docType);
  if (file.size > docType.maxSizeBytes) return tooLargeMessage(docType, file);
  return null;
}

/** Read a File/Blob as a data URL. */
export function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
    reader.readAsDataURL(file);
  });
}

function simulateProgress(onProgress, totalMs) {
  return new Promise((resolve) => {
    const steps = 10;
    let tick = 0;
    const step = () => {
      tick += 1;
      onProgress?.(Math.min(100, Math.round((tick / steps) * 100)));
      if (tick >= steps) resolve();
      else setTimeout(step, totalMs / steps);
    };
    setTimeout(step, totalMs / steps);
  });
}

/**
 * Turn a picked file into a stored document entry.
 *
 * `onStage` is called with 'compressing' while an image compresses
 * and 'uploading' while the simulated upload runs; `onProgress`
 * receives 0-100 during the upload. `progressMs` overrides the
 * simulated upload time (tests shorten it). The returned entry is
 * JSON-serializable, so auto-save can persist it as-is.
 */
export async function processUpload(file, { onStage, onProgress, progressMs = SIMULATED_UPLOAD_MS } = {}) {
  const dataUrl = await readFileAsDataURL(file);
  let storedData = dataUrl;
  let compressedSize = null;
  if (file.type.startsWith('image/')) {
    onStage?.('compressing');
    const compressed = await compressImageIfNeeded(dataUrl);
    storedData = compressed.dataUrl;
    compressedSize = compressed.compressedSize;
  }
  onStage?.('uploading');
  await simulateProgress(onProgress, progressMs);
  return {
    id: crypto.randomUUID(),
    name: file.name,
    type: file.type,
    size: file.size,
    compressedSize,
    data: storedData,
  };
}
