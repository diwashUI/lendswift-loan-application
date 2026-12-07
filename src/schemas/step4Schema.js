/**
 * Zod schema for Step 4 — Address.
 *
 * Current address (Line 1 required, max 100; Line 2 optional), PIN
 * (6 digits, triggers the City/State lookup), City and State (both
 * required; State must be one of the Indian states/UTs). Residence
 * type is Owned / Rented / Family Owned; Rent Amount is required only
 * when Rented. Years at the current address runs 0 to 50; under 1
 * year asks for the previous address. Same-as-permanent hides the
 * permanent address and copies the current one on submit (the
 * component does the copy); otherwise the permanent address is
 * required. Conditional requirements live in superRefine so the
 * fields can stay optional in the base object.
 */

import { z } from 'zod';
import { INDIAN_STATES } from '../constants/address.js';
import { isValidPin } from '../utils/validators.js';

export const RESIDENCE_TYPES = ['owned', 'rented', 'family'];

export const step4Schema = z
  .object({
    addressLine1: z
      .string({ error: 'Current address is required' })
      .min(1, 'Current address is required')
      .max(100, 'Address line 1 must be 100 characters or less'),
    addressLine2: z
      .string()
      .max(100, 'Address line 2 must be 100 characters or less'),
    pin: z
      .string({ error: 'PIN code is required' })
      .min(1, 'PIN code is required')
      .refine(isValidPin, 'Enter a valid 6-digit PIN code'),
    city: z
      .string({ error: 'City is required' })
      .min(1, 'City is required'),
    state: z
      .string({ error: 'State is required' })
      .refine(
        (value) => INDIAN_STATES.includes(value),
        'Please choose your state',
      ),
    residenceType: z.enum(RESIDENCE_TYPES, {
      error: 'Please choose your residence type',
    }),
    yearsAtAddress: z
      .number({ error: 'Years at current address is required' })
      .min(0, 'Years at current address cannot be negative')
      .max(50, 'Years at current address cannot be more than 50'),
    // Empty input becomes undefined via setValueAs in the component,
    // so a missing rent is "not provided" rather than NaN.
    rentAmount: z.number().min(1, 'Rent amount must be at least Rs 1').optional(),
    sameAsPermanent: z.boolean(),
    permanentAddress: z.string(),
    previousAddressLine1: z.string(),
    previousPin: z
      .string()
      .optional()
      .refine(
        (value) => !value || isValidPin(value),
        'Enter a valid 6-digit PIN code',
      ),
  })
  .superRefine((values, ctx) => {
    if (values.residenceType === 'rented') {
      if (
        typeof values.rentAmount !== 'number' ||
        Number.isNaN(values.rentAmount) ||
        values.rentAmount <= 0
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['rentAmount'],
          message: 'Enter your monthly rent amount',
        });
      }
    }
    if (!values.sameAsPermanent && !values.permanentAddress?.trim()) {
      ctx.addIssue({
        code: 'custom',
        path: ['permanentAddress'],
        message: 'Permanent address is required',
      });
    }
    const years = values.yearsAtAddress;
    if (typeof years === 'number' && !Number.isNaN(years) && years < 1) {
      if (!values.previousAddressLine1?.trim()) {
        ctx.addIssue({
          code: 'custom',
          path: ['previousAddressLine1'],
          message: 'Please add your previous address',
        });
      }
    }
  });

export const step4Defaults = {
  addressLine1: '',
  addressLine2: '',
  pin: '',
  city: '',
  state: '',
  residenceType: '',
  yearsAtAddress: '',
  rentAmount: undefined,
  sameAsPermanent: false,
  permanentAddress: '',
  previousAddressLine1: '',
  previousPin: '',
};
