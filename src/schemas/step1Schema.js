/**
 * Zod schema for Step 1 — Loan Selection.
 * Amount and tenure limits depend on the loan type, so the cross-field
 * checks live in a superRefine on the whole object.
 */

import { z } from 'zod';
import {
  LOAN_PURPOSES,
  LOAN_TYPES,
  LOAN_TYPE_VALUES,
  REFERRAL_CODE_PATTERN,
} from '../constants/loan.js';

export const step1Schema = z
  .object({
    loanType: z.enum(LOAN_TYPE_VALUES, {
      error: 'Please choose a loan type',
    }),
    loanAmount: z.number({
      error: 'Loan amount is required',
    }),
    loanTenure: z.number({
      error: 'Please choose a tenure',
    }),
    loanPurpose: z
      .string({ error: 'Please choose a loan purpose' })
      .min(1, 'Please choose a loan purpose'),
    referralCode: z
      .string()
      .optional()
      .refine(
        (code) => !code || REFERRAL_CODE_PATTERN.test(code),
        'Referral code must be 6 to 10 letters or numbers',
      ),
  })
  .superRefine((values, ctx) => {
    const type = LOAN_TYPES[values.loanType];
    if (!type) return;

    if (typeof values.loanAmount === 'number' && !Number.isNaN(values.loanAmount)) {
      if (values.loanAmount < type.minAmount) {
        ctx.addIssue({
          code: 'custom',
          path: ['loanAmount'],
          message: `Minimum loan amount is Rs ${type.minAmount.toLocaleString('en-IN')}`,
        });
      } else if (values.loanAmount > type.maxAmount) {
        ctx.addIssue({
          code: 'custom',
          path: ['loanAmount'],
          message: `Maximum loan amount for a ${type.label} is Rs ${type.maxAmount.toLocaleString('en-IN')}`,
        });
      }
    }

    if (typeof values.loanTenure === 'number' && !Number.isNaN(values.loanTenure)) {
      if (values.loanTenure < type.minTenure || values.loanTenure > type.maxTenure) {
        ctx.addIssue({
          code: 'custom',
          path: ['loanTenure'],
          message: `Tenure for a ${type.label} must be ${type.minTenure} to ${type.maxTenure} months`,
        });
      }
    }

    if (values.loanPurpose && !LOAN_PURPOSES[values.loanType]?.includes(values.loanPurpose)) {
      ctx.addIssue({
        code: 'custom',
        path: ['loanPurpose'],
        message: 'Please choose a purpose for this loan type',
      });
    }
  });

export const step1Defaults = {
  loanType: 'personal',
  loanAmount: '',
  loanTenure: '',
  loanPurpose: '',
  referralCode: '',
};
