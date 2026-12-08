/**
 * Zod schema for Step 5 — Employment & Income.
 *
 * A factory, not a plain schema: the income rules need the EMI from
 * Step 1 ("Monthly Salary min 15,000 and > EMI", "Monthly Income min
 * 25,000 and > EMI"), and the sub-forms depend on the loan type
 * (Property Details for Home, Business Information for Business).
 * Call `createStep5Schema(step1Values)`; with no Step 1 the EMI
 * check is skipped and no sub-form is required.
 *
 * Branch fields are optional in the base object and required in
 * superRefine, gated on the active employment type — the same shape
 * as Step 4, so an empty submit shows only the base errors
 * (employment type, office address) and the branch rules are tested
 * with valid base fields (Zod v4 drops superRefine issues while base
 * fields fail). Number fields use `setValueAs` in the component so
 * an empty input is undefined, never NaN.
 *
 * Interpretations, recorded here rather than silently assumed:
 * - The brief lists "Monthly Income (Self-Employed)" under the
 *   shared Self-Employed / Business Owner block. Business Owner
 *   gets the same field: without a monthly income the EMI rule
 *   cannot be evaluated for a Business Owner, and the submission
 *   service would force every Business Owner into the additional
 *   high-EMI consent (see services/submission.js).
 * - Property Details fields (propertyType, propertyValue,
 *   propertyAddress) and Business Information fields (industry,
 *   numberOfEmployees) are not listed in the brief; they are the
 *   standard fields for each, see constants/employment.js.
 * - Office Address is one shared field ("Office Address" for
 *   Salaried, "Office/Business Address" otherwise), so switching
 *   employment type keeps it; every other branch field is cleared
 *   on switch, per the brief's no-stale-leaks rule.
 */

import { z } from 'zod';
import {
  BUSINESS_TYPES,
  EMPLOYMENT_TYPES,
  INDIAN_BANKS,
  INDUSTRIES,
  PROPERTY_TYPES,
} from '../constants/employment.js';
import { isValidGST } from '../utils/validators.js';
import { formatINR, loanSummaryFromStep1 } from '../utils/money.js';

/** Minimums from the brief, Step 5. */
export const MIN_MONTHLY_SALARY = 15000;
export const MIN_MONTHLY_INCOME = 25000;
export const MIN_ANNUAL_TURNOVER = 500000;

export function createStep5Schema(step1Values) {
  const emi = loanSummaryFromStep1(step1Values).emi;
  const loanType = step1Values?.loanType;

  return z
    .object({
      employmentType: z.enum(EMPLOYMENT_TYPES, {
        error: 'Please choose your employment type',
      }),
      officeAddress: z
        .string({ error: 'Office address is required' })
        .min(1, 'Office address is required')
        .max(200, 'Office address must be 200 characters or less'),
      // Salaried branch.
      employerName: z.string().optional(),
      designation: z.string().optional(),
      workExperience: z.number().optional(),
      monthlySalary: z.number().optional(),
      salaryAccountBank: z.string().optional(),
      // Self-Employed / Business Owner branch.
      businessName: z.string().optional(),
      businessType: z.string().optional(),
      annualTurnover: z.number().optional(),
      yearsInBusiness: z.number().optional(),
      monthlyIncome: z.number().optional(),
      gstNumber: z.string().optional(),
      // Home Loan sub-form.
      propertyType: z.string().optional(),
      propertyValue: z.number().optional(),
      propertyAddress: z.string().optional(),
      // Business Loan sub-form.
      industry: z.string().optional(),
      numberOfEmployees: z.number().optional(),
    })
    .superRefine((values, ctx) => {
      const emiText = emi > 0 ? `Your EMI is ${formatINR(Math.round(emi))}.` : '';

      if (values.employmentType === 'salaried') {
        if (!values.employerName?.trim()) {
          ctx.addIssue({
            code: 'custom',
            path: ['employerName'],
            message: 'Employer name is required',
          });
        } else if (values.employerName.trim().length < 2) {
          ctx.addIssue({
            code: 'custom',
            path: ['employerName'],
            message: 'Employer name must be at least 2 characters',
          });
        }
        if (!values.designation?.trim()) {
          ctx.addIssue({
            code: 'custom',
            path: ['designation'],
            message: 'Designation is required',
          });
        }
        if (typeof values.workExperience !== 'number' || Number.isNaN(values.workExperience)) {
          ctx.addIssue({
            code: 'custom',
            path: ['workExperience'],
            message: 'Work experience is required',
          });
        } else if (values.workExperience < 0 || values.workExperience > 40) {
          ctx.addIssue({
            code: 'custom',
            path: ['workExperience'],
            message: 'Work experience must be between 0 and 40 years',
          });
        }
        if (typeof values.monthlySalary !== 'number' || Number.isNaN(values.monthlySalary)) {
          ctx.addIssue({
            code: 'custom',
            path: ['monthlySalary'],
            message: 'Monthly salary is required',
          });
        } else if (values.monthlySalary < MIN_MONTHLY_SALARY) {
          ctx.addIssue({
            code: 'custom',
            path: ['monthlySalary'],
            message: `Monthly salary must be at least Rs ${MIN_MONTHLY_SALARY.toLocaleString('en-IN')}`,
          });
        } else if (emi > 0 && values.monthlySalary <= emi) {
          ctx.addIssue({
            code: 'custom',
            path: ['monthlySalary'],
            message: `Monthly salary must be more than your EMI. ${emiText}`,
          });
        }
        if (!values.salaryAccountBank) {
          ctx.addIssue({
            code: 'custom',
            path: ['salaryAccountBank'],
            message: 'Please choose your salary account bank',
          });
        } else if (!INDIAN_BANKS.includes(values.salaryAccountBank)) {
          ctx.addIssue({
            code: 'custom',
            path: ['salaryAccountBank'],
            message: 'Please choose a bank from the list',
          });
        }
      }

      if (
        values.employmentType === 'selfEmployed' ||
        values.employmentType === 'businessOwner'
      ) {
        if (!values.businessName?.trim()) {
          ctx.addIssue({
            code: 'custom',
            path: ['businessName'],
            message: 'Business name is required',
          });
        } else if (values.businessName.trim().length < 2) {
          ctx.addIssue({
            code: 'custom',
            path: ['businessName'],
            message: 'Business name must be at least 2 characters',
          });
        }
        if (!values.businessType) {
          ctx.addIssue({
            code: 'custom',
            path: ['businessType'],
            message: 'Please choose your business type',
          });
        } else if (!BUSINESS_TYPES.includes(values.businessType)) {
          ctx.addIssue({
            code: 'custom',
            path: ['businessType'],
            message: 'Please choose a business type from the list',
          });
        }
        if (typeof values.annualTurnover !== 'number' || Number.isNaN(values.annualTurnover)) {
          ctx.addIssue({
            code: 'custom',
            path: ['annualTurnover'],
            message: 'Annual turnover is required',
          });
        } else if (values.annualTurnover < MIN_ANNUAL_TURNOVER) {
          ctx.addIssue({
            code: 'custom',
            path: ['annualTurnover'],
            message: `Annual turnover must be at least Rs ${MIN_ANNUAL_TURNOVER.toLocaleString('en-IN')}`,
          });
        }
        if (typeof values.yearsInBusiness !== 'number' || Number.isNaN(values.yearsInBusiness)) {
          ctx.addIssue({
            code: 'custom',
            path: ['yearsInBusiness'],
            message: 'Years in business is required',
          });
        } else if (values.yearsInBusiness < 0 || values.yearsInBusiness > 50) {
          ctx.addIssue({
            code: 'custom',
            path: ['yearsInBusiness'],
            message: 'Years in business must be between 0 and 50 years',
          });
        }
        if (typeof values.monthlyIncome !== 'number' || Number.isNaN(values.monthlyIncome)) {
          ctx.addIssue({
            code: 'custom',
            path: ['monthlyIncome'],
            message: 'Monthly income is required',
          });
        } else if (values.monthlyIncome < MIN_MONTHLY_INCOME) {
          ctx.addIssue({
            code: 'custom',
            path: ['monthlyIncome'],
            message: `Monthly income must be at least Rs ${MIN_MONTHLY_INCOME.toLocaleString('en-IN')}`,
          });
        } else if (emi > 0 && values.monthlyIncome <= emi) {
          ctx.addIssue({
            code: 'custom',
            path: ['monthlyIncome'],
            message: `Monthly income must be more than your EMI. ${emiText}`,
          });
        }
        if (values.employmentType === 'businessOwner') {
          if (!values.gstNumber?.trim()) {
            ctx.addIssue({
              code: 'custom',
              path: ['gstNumber'],
              message: 'GST number is required for a Business Owner',
            });
          } else if (!isValidGST(values.gstNumber)) {
            ctx.addIssue({
              code: 'custom',
              path: ['gstNumber'],
              message: 'Enter a valid GST number (22AAAAA0000A1Z5)',
            });
          }
        }
      }

      if (loanType === 'home') {
        if (!values.propertyType) {
          ctx.addIssue({
            code: 'custom',
            path: ['propertyType'],
            message: 'Please choose the property type',
          });
        } else if (!PROPERTY_TYPES.includes(values.propertyType)) {
          ctx.addIssue({
            code: 'custom',
            path: ['propertyType'],
            message: 'Please choose a property type from the list',
          });
        }
        if (typeof values.propertyValue !== 'number' || Number.isNaN(values.propertyValue)) {
          ctx.addIssue({
            code: 'custom',
            path: ['propertyValue'],
            message: 'Property value is required',
          });
        } else if (values.propertyValue <= 0) {
          ctx.addIssue({
            code: 'custom',
            path: ['propertyValue'],
            message: 'Property value must be more than Rs 0',
          });
        }
        if (!values.propertyAddress?.trim()) {
          ctx.addIssue({
            code: 'custom',
            path: ['propertyAddress'],
            message: 'Property address is required',
          });
        }
      }

      if (loanType === 'business') {
        if (!values.industry) {
          ctx.addIssue({
            code: 'custom',
            path: ['industry'],
            message: 'Please choose your industry',
          });
        } else if (!INDUSTRIES.includes(values.industry)) {
          ctx.addIssue({
            code: 'custom',
            path: ['industry'],
            message: 'Please choose an industry from the list',
          });
        }
        if (typeof values.numberOfEmployees !== 'number' || Number.isNaN(values.numberOfEmployees)) {
          ctx.addIssue({
            code: 'custom',
            path: ['numberOfEmployees'],
            message: 'Number of employees is required',
          });
        } else if (values.numberOfEmployees < 0 || values.numberOfEmployees > 100000) {
          ctx.addIssue({
            code: 'custom',
            path: ['numberOfEmployees'],
            message: 'Number of employees must be between 0 and 100,000',
          });
        }
      }
    });
}

export const step5Defaults = {
  employmentType: '',
  officeAddress: '',
  employerName: '',
  designation: '',
  workExperience: undefined,
  monthlySalary: undefined,
  salaryAccountBank: '',
  businessName: '',
  businessType: '',
  annualTurnover: undefined,
  yearsInBusiness: undefined,
  monthlyIncome: undefined,
  gstNumber: '',
  propertyType: '',
  propertyValue: undefined,
  propertyAddress: '',
  industry: '',
  numberOfEmployees: undefined,
};
