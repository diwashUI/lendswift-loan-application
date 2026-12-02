/**
 * Loan product constants for LendSwift.
 *
 * Source: the brief (rates, limits, tenure ranges, processing fee).
 * Loan Purpose options are NOT listed in the brief (open question 1 in
 * docs/ui-ux-design.md). The lists below are standard options for each
 * loan type, chosen so Step 1 can be built; they are flagged as an
 * assumption, not a brief fact.
 */

export const LOAN_TYPES = {
  personal: {
    value: 'personal',
    label: 'Personal Loan',
    description: 'For personal needs, from medical bills to a wedding.',
    rate: 10.5,
    minAmount: 50000,
    maxAmount: 1000000,
    minTenure: 12,
    maxTenure: 60,
  },
  home: {
    value: 'home',
    label: 'Home Loan',
    description: 'Buy, build or renovate a home.',
    rate: 8.5,
    minAmount: 50000,
    maxAmount: 10000000,
    minTenure: 60,
    maxTenure: 360,
  },
  business: {
    value: 'business',
    label: 'Business Loan',
    description: 'Working capital, expansion or equipment for your business.',
    rate: 14,
    minAmount: 50000,
    maxAmount: 5000000,
    minTenure: 12,
    maxTenure: 120,
  },
};

export const LOAN_TYPE_VALUES = Object.keys(LOAN_TYPES);

/** Standard purpose options per loan type (assumption, see file header). */
export const LOAN_PURPOSES = {
  personal: [
    'Debt Consolidation',
    'Home Renovation',
    'Medical Expenses',
    'Education',
    'Travel',
    'Wedding',
    'Vehicle Purchase',
    'Other',
  ],
  home: [
    'Purchase of Ready Property',
    'Purchase Under Construction',
    'Construction',
    'Home Renovation',
    'Balance Transfer',
    'Plot Purchase',
  ],
  business: [
    'Working Capital',
    'Business Expansion',
    'Equipment Purchase',
    'Inventory Purchase',
    'Debt Consolidation',
    'Other',
  ],
};

/** Processing fee: 1% of the amount, between Rs 2,000 and Rs 25,000. */
export const PROCESSING_FEE_RATE = 0.01;
export const PROCESSING_FEE_MIN = 2000;
export const PROCESSING_FEE_MAX = 25000;

/** EMI must stay under 50% of monthly income (brief, cross-step rule). */
export const MAX_EMI_INCOME_RATIO = 0.5;

/** Referral code: optional, alphanumeric, 6 to 10 characters. */
export const REFERRAL_CODE_PATTERN = /^[A-Za-z0-9]{6,10}$/;

/** Tenure dropdown options: every 12 months inside the type's range. */
export function tenureOptionsFor(loanType) {
  const type = LOAN_TYPES[loanType];
  if (!type) return [];
  const options = [];
  for (let months = type.minTenure; months <= type.maxTenure; months += 12) {
    options.push(months);
  }
  if (options[options.length - 1] !== type.maxTenure) {
    options.push(type.maxTenure);
  }
  return options;
}

/** Human-readable tenure label, e.g. 36 -> "36 months (3 years)". */
export function tenureLabel(months) {
  if (months % 12 === 0) {
    const years = months / 12;
    return `${months} months (${years} ${years === 1 ? 'year' : 'years'})`;
  }
  return `${months} months`;
}
