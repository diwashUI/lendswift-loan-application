/**
 * Zod schema for Step 6 — Co-Applicant.
 *
 * From the brief: Name (letters only, min 2), Relationship
 * (Spouse / Parent / Sibling / Business Partner; Spouse is the
 * default when the applicant is Married — the wizard sets that
 * default, this schema only requires a choice), PAN (AAAAA9999A,
 * 4th character P or C), Income (min Rs 10,000), a consent checkbox,
 * and the co-applicant's signature.
 *
 * The signature is a PNG data URL from the SignaturePad, held as a
 * normal form field (a hidden registered input), so the schema is
 * the single validation path for the whole step: an empty signature
 * fails here, and the pad reports a fresh drawing into the field.
 * Format validation only — the brief asks for no simulated
 * verification on the co-applicant's PAN.
 */

import { z } from 'zod';
import { isValidName, isValidPAN } from '../utils/validators.js';

export const RELATIONSHIPS = ['spouse', 'parent', 'sibling', 'businessPartner'];

export const RELATIONSHIP_LABELS = {
  spouse: 'Spouse',
  parent: 'Parent',
  sibling: 'Sibling',
  businessPartner: 'Business Partner',
};

export const MIN_CO_APPLICANT_INCOME = 10000;

export const step6Schema = z.object({
  name: z
    .string({ error: 'Co-applicant name is required' })
    .min(1, 'Co-applicant name is required')
    .refine(isValidName, 'Enter a valid name (letters only, at least 2 characters)'),
  relationship: z.enum(RELATIONSHIPS, {
    error: 'Please choose the relationship',
  }),
  pan: z
    .string({ error: 'Co-applicant PAN is required' })
    .min(1, 'Co-applicant PAN is required')
    .refine(isValidPAN, 'Enter a valid PAN (AAAAA9999A, 4th character P or C)'),
  income: z
    .number({ error: 'Co-applicant income is required' })
    .min(
      MIN_CO_APPLICANT_INCOME,
      `Co-applicant income must be at least Rs ${MIN_CO_APPLICANT_INCOME.toLocaleString('en-IN')}`,
    ),
  consent: z
    .boolean({ error: 'Co-applicant consent is required' })
    .refine(
      (value) => value === true,
      'The co-applicant must consent to this application',
    ),
  signature: z
    .string({ error: 'Co-applicant signature is required' })
    .min(1, 'Co-applicant signature is required'),
});

export const step6Defaults = {
  name: '',
  relationship: '',
  pan: '',
  income: '',
  consent: false,
  signature: '',
};
