/**
 * Money math for LendSwift, straight from the brief.
 *
 * EMI = P x r x (1+r)^n / ((1+r)^n - 1), where r = annualRate / 12 / 100
 * and n = tenure in months.
 * Total Cost = (EMI x n) - P.
 * Processing Fee = 1% of the amount, min Rs 2,000, max Rs 25,000.
 * Amounts are shown in Indian formatting (10,50,000).
 */

import {
  LOAN_TYPES,
  PROCESSING_FEE_MAX,
  PROCESSING_FEE_MIN,
  PROCESSING_FEE_RATE,
} from '../constants/loan.js';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

const inrWithPaise = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Rs 10,50,000 — whole rupees, Indian grouping. */
export function formatINR(amount) {
  if (amount === '' || amount === null || amount === undefined) return '';
  const value = Number(amount);
  if (Number.isNaN(value)) return '';
  return `Rs ${inrFormatter.format(value)}`;
}

/** Rs 10,50,000.00 — with paise, for EMI and totals. */
export function formatINRWithPaise(amount) {
  if (amount === '' || amount === null || amount === undefined) return '';
  const value = Number(amount);
  if (Number.isNaN(value)) return '';
  return `Rs ${inrWithPaise.format(value)}`;
}

/** Indicative annual rate for a loan type, from the brief. */
export function getLoanRate(loanType) {
  return LOAN_TYPES[loanType]?.rate ?? null;
}

/**
 * Monthly EMI for a principal, annual rate (percent) and tenure in months.
 * Returns 0 when any input is missing or invalid.
 */
export function calculateEMI(principal, annualRate, tenureMonths) {
  const p = Number(principal);
  const n = Number(tenureMonths);
  const rate = Number(annualRate);
  if (!p || !n || !rate || p <= 0 || n <= 0 || rate <= 0) return 0;
  const r = rate / 12 / 100;
  const factor = (1 + r) ** n;
  return (p * r * factor) / (factor - 1);
}

/** Total interest paid over the loan: (EMI x n) - P. */
export function calculateTotalCost(principal, emi, tenureMonths) {
  const p = Number(principal);
  const n = Number(tenureMonths);
  if (!p || !emi || !n) return 0;
  return emi * n - p;
}

/** Processing fee: 1% of the amount, clamped to Rs 2,000 - Rs 25,000. */
export function calculateProcessingFee(amount) {
  const value = Number(amount);
  if (!value || value <= 0) return 0;
  const fee = value * PROCESSING_FEE_RATE;
  return Math.min(Math.max(fee, PROCESSING_FEE_MIN), PROCESSING_FEE_MAX);
}

/** Everything Step 1's live summary card needs, in one call. */
export function loanSummary(loanType, amount, tenureMonths) {
  const rate = getLoanRate(loanType);
  const emi = calculateEMI(amount, rate, tenureMonths);
  return {
    rate,
    emi,
    totalCost: calculateTotalCost(amount, emi, tenureMonths),
    processingFee: calculateProcessingFee(amount),
  };
}

/**
 * Loan summary from a stored Step 1 object. Step 1's real field
 * names are `loanAmount` and `loanTenure` (see
 * schemas/step1Schema.js); the database-design doc's example used
 * `amount` and `tenureMonths`, and draftStorage read those names
 * until Day 8, so every draft's derived EMI was 0. This helper reads
 * the real names first and falls back to the doc's names, and both
 * the draft store and the submission service use it.
 */
export function loanSummaryFromStep1(step1) {
  const values = step1 ?? {};
  const amount = values.loanAmount ?? values.amount;
  const tenureMonths = values.loanTenure ?? values.tenureMonths;
  return loanSummary(values.loanType, amount, tenureMonths);
}
