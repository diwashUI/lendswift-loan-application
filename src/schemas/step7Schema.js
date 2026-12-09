/**
 * Zod schema for Step 7 — Documents & E-Signature.
 *
 * A factory, not a plain schema: which documents are mandatory
 * depends on the applicant's own answers (loan type, employment
 * type, whether the PAN was verified in Step 3), so call
 * Call `createStep7Schema(requiredTypes)` with the list the
 * submission service computes for this application (it already
 * leaves the PAN copy out when the PAN was verified in Step 3).
 *
 * Shape follows docs/database-design.md section 3.3: `documents`
 * maps each document type to its uploaded entries (the upload
 * service's `{ id, name, type, size, compressedSize, data }`
 * shape), and `signature` is the PNG data URL from the pad, held
 * as a normal form field through a hidden registered input.
 *
 * Required documents and the signature are checked in superRefine,
 * not as base rules: the base fields are a record of file entries
 * and a plain string, so an empty submit still parses and the
 * superRefine issues all show at once. (Zod v4 drops superRefine
 * issues while base fields fail — the Day 9 lesson — so no base
 * rule may fail on an empty form.) The signature message comes
 * from the signature service, the single place that defines it.
 */

import { z } from 'zod';
import { DOCUMENT_TYPES } from '../constants/documents.js';
import { validateSignatureDataUrl } from '../services/signature.js';

/** One uploaded file, exactly as the upload service stores it. */
export const fileEntrySchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(),
  size: z.number(),
  compressedSize: z.number().nullable().optional(),
  data: z.string(),
});

export function createStep7Schema(requiredTypes = []) {
  const required = requiredTypes.filter((key) => DOCUMENT_TYPES[key]);
  return z
    .object({
      documents: z.record(z.string(), z.array(fileEntrySchema)),
      signature: z.string(),
    })
    .superRefine((values, ctx) => {
      const documents = values.documents ?? {};
      for (const key of required) {
        const files = documents[key];
        if (!Array.isArray(files) || files.length === 0) {
          ctx.addIssue({
            code: 'custom',
            path: ['documents', key],
            message: `${DOCUMENT_TYPES[key].label} is required`,
          });
        }
      }
      // A verified PAN makes the copy optional, so it is never in
      // `requiredTypes` when Step 3 verified it; it is required
      // when it was not, which the caller decides.
      const signatureError = validateSignatureDataUrl(values.signature);
      if (signatureError) {
        ctx.addIssue({
          code: 'custom',
          path: ['signature'],
          message: signatureError,
        });
      }
    });
}

export const step7Defaults = {
  documents: {},
  signature: '',
};
