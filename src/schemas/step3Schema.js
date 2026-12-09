/**
 * Zod schema for Step 3 — KYC & Verification.
 *
 * PAN (AAAAA9999A, 4th character P individual / C company) and Aadhaar
 * (12 digits, Verhoeff) are both required and both get the simulated
 * 1.5s verification in the step component. The Aadhaar consent box
 * appears once an Aadhaar number is entered and must be ticked to
 * continue. Voter ID is optional; Passport is optional and only shown
 * for a Home Loan over Rs 50,00,000 (the component hides it otherwise,
 * the schema only checks the format when a value is given).
 */

import { z } from 'zod';
import {
  isValidAadhaar,
  isValidPAN,
  isValidPassport,
  isValidVoterId,
} from '../utils/validators.js';

export const step3Schema = z
  .object({
    pan: z
      .string({ error: 'PAN is required' })
      .min(1, 'PAN is required')
      .refine(
        isValidPAN,
        'Enter a valid PAN (AAAAA9999A, 4th character P or C)',
      ),
    aadhaar: z
      .string({ error: 'Aadhaar number is required' })
      .min(1, 'Aadhaar number is required')
      .refine(isValidAadhaar, 'Enter a valid 12-digit Aadhaar number'),
    aadhaarConsent: z.boolean(),
    voterId: z
      .string()
      .optional()
      .refine(
        (value) => !value || isValidVoterId(value),
        'Enter a valid Voter ID (ABC1234567)',
      ),
    passport: z
      .string()
      .optional()
      .refine(
        (value) => !value || isValidPassport(value),
        'Enter a valid passport number (one letter followed by 7 digits)',
      ),
    // Not a field the applicant types: Step 3 sets it when the
    // simulated PAN check passes, and clears it the moment the PAN
    // is edited. Step 7 and the submission service read it for the
    // brief's rule "PAN verified makes PAN copy optional". It
    // defaults to false, so an old draft without the key still
    // parses and simply means "not verified".
    panVerified: z.boolean().default(false),
  })
  .superRefine((values, ctx) => {
    // The consent box only appears once an Aadhaar number is entered,
    // and then it must be ticked.
    if (values.aadhaar?.trim() && values.aadhaarConsent !== true) {
      ctx.addIssue({
        code: 'custom',
        path: ['aadhaarConsent'],
        message: 'Please tick the Aadhaar consent box to continue',
      });
    }
  });

export const step3Defaults = {
  pan: '',
  aadhaar: '',
  aadhaarConsent: false,
  voterId: '',
  passport: '',
  panVerified: false,
};
