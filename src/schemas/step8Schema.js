/**
 * Zod schema for Step 8 — Review & Consent.
 *
 * A factory, not a plain schema: the additional high-EMI consent is
 * only required when the EMI is over 50% of monthly income, which
 * depends on the whole application, so call
 * `createStep8Schema(needsAdditionalConsent)` with the submission
 * service's answer for this applicant.
 *
 * All four mandatory consents (accuracy, CIBIL/Equifax credit
 * check, terms and conditions, SMS/email/WhatsApp contact) are
 * checked in superRefine, not as base rules: the base object is
 * five plain booleans, so an empty submit still parses and every
 * missing consent is reported at once. (Zod v4 drops superRefine
 * issues while base fields fail — the Day 9 lesson — so no base
 * rule may fail on an empty form.) The consent wording is the
 * submission service's CONSENT_LABELS, the single place that
 * defines it, so Step 8 and the readiness check can never disagree
 * about what is missing.
 */

import { z } from 'zod';
import { CONSENT_KEYS, CONSENT_LABELS } from '../services/submission.js';

export function createStep8Schema(needsAdditionalConsent = false) {
  return z
    .object({
      consents: z.object({
        accuracy: z.boolean(),
        creditCheck: z.boolean(),
        terms: z.boolean(),
        communications: z.boolean(),
        highEmi: z.boolean(),
      }),
    })
    .superRefine((values, ctx) => {
      const consents = values.consents ?? {};
      for (const key of CONSENT_KEYS) {
        if (!consents[key]) {
          ctx.addIssue({
            code: 'custom',
            path: ['consents', key],
            message: CONSENT_LABELS[key],
          });
        }
      }
      if (needsAdditionalConsent && !consents.highEmi) {
        ctx.addIssue({
          code: 'custom',
          path: ['consents', 'highEmi'],
          message: CONSENT_LABELS.highEmi,
        });
      }
    });
}

export const step8Defaults = {
  consents: {
    accuracy: false,
    creditCheck: false,
    terms: false,
    communications: false,
    highEmi: false,
  },
};
