/**
 * Canvas image compression, from the brief's upload rules.
 *
 * Images are resized to at most 1200 px wide (aspect ratio kept) and
 * re-encoded as JPEG, starting at quality 0.7 and stepping down by
 * 0.1 until the result is under 2 MB or quality reaches 0.3. PDFs are
 * never compressed; the caller keeps them as-is.
 *
 * An image that is already under 2 MB and no wider than 1200 px is
 * left untouched, so a small photo is stored exactly as uploaded.
 * Compressing to JPEG drops PNG transparency, so the canvas is filled
 * white before drawing: a document photo on white reads correctly,
 * where transparent pixels turned black would not.
 *
 * This runs on the main thread but is async and non-blocking in the
 * sense the brief means: the wizard stays usable while a file
 * compresses, and the upload hook reports the compressing stage.
 */

import { MB } from '../constants/documents.js';

/** Images wider than this are scaled down, keeping aspect ratio. */
export const COMPRESSION_MAX_WIDTH = 1200;

/** The compression target: a stored image must be under this. */
export const COMPRESSION_TARGET_BYTES = 2 * MB;

/** First JPEG quality tried, then 0.6, 0.5, ... down to the minimum. */
export const COMPRESSION_START_QUALITY = 0.7;
export const COMPRESSION_MIN_QUALITY = 0.3;
export const COMPRESSION_QUALITY_STEP = 0.1;

/** The quality ladder the encoder walks: [0.7, 0.6, 0.5, 0.4, 0.3]. */
export function qualitySteps() {
  const steps = [];
  for (
    let q = COMPRESSION_START_QUALITY;
    q >= COMPRESSION_MIN_QUALITY - 1e-9;
    q = Math.round((q - COMPRESSION_QUALITY_STEP) * 10) / 10
  ) {
    steps.push(q);
  }
  return steps;
}

/**
 * Pure: true when an image needs compression, i.e. it is wider than
 * 1200 px or its stored size is over the 2 MB target.
 */
export function needsCompression({ width, sizeBytes }) {
  return width > COMPRESSION_MAX_WIDTH || sizeBytes > COMPRESSION_TARGET_BYTES;
}

/** Pure: scaled dimensions, width capped at 1200 px, ratio kept. */
export function scaledDimensions(width, height) {
  if (width <= COMPRESSION_MAX_WIDTH) return { width, height };
  const scale = COMPRESSION_MAX_WIDTH / width;
  return {
    width: COMPRESSION_MAX_WIDTH,
    height: Math.round(height * scale),
  };
}

/** Byte size of a base64 data URL, from its encoded length. */
export function dataUrlByteSize(dataUrl) {
  const base64 = String(dataUrl).split(',')[1] ?? '';
  const padding = (base64.match(/=+$/) ?? [''])[0].length;
  return Math.floor((base64.length * 3) / 4) - padding;
}

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not read that image file.'));
    image.src = dataUrl;
  });
}

function encodeAt(image, width, height, quality) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  // White behind the photo: JPEG has no transparency, and a document
  // photo must not render transparent pixels as black.
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Compress a data-URL image when the brief's rules say to.
 *
 * Returns `{ dataUrl, compressedSize, wasCompressed, quality }`.
 * When nothing was needed, `dataUrl` is the input unchanged and
 * `compressedSize` is null (the database-design doc's convention).
 * When compression ran, `compressedSize` is the stored byte count and
 * `quality` is the JPEG quality that first got under 2 MB, or 0.3
 * when even the lowest quality stayed over (the brief stops there).
 */
export async function compressImageIfNeeded(dataUrl) {
  const sizeBytes = dataUrlByteSize(dataUrl);
  const image = await loadImage(dataUrl);
  const { width, height } = scaledDimensions(image.naturalWidth, image.naturalHeight);
  if (!needsCompression({ width: image.naturalWidth, sizeBytes })) {
    return { dataUrl, compressedSize: null, wasCompressed: false, quality: null };
  }
  let encoded = null;
  let usedQuality = COMPRESSION_MIN_QUALITY;
  for (const quality of qualitySteps()) {
    encoded = encodeAt(image, width, height, quality);
    usedQuality = quality;
    if (dataUrlByteSize(encoded) <= COMPRESSION_TARGET_BYTES) break;
  }
  return {
    dataUrl: encoded,
    compressedSize: dataUrlByteSize(encoded),
    wasCompressed: true,
    quality: usedQuality,
  };
}
