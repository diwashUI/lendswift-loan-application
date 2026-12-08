/**
 * Employment and income constants for Step 5, from the brief.
 *
 * Employment types: Salaried / Self-Employed / Business Owner.
 * Business types: Sole Proprietorship / Partnership / Private
 * Limited / LLP (brief, Step 5). Salary Account Bank is "top 20
 * Indian banks" in the brief, without naming them; the list below
 * is the 20 largest Indian banks by deposits, recorded as an
 * interpretation, not a brief fact.
 *
 * The brief lists the Property Details sub-form (Home Loan) and the
 * Business Information sub-form (Business Loan) but does not list
 * their fields (open question in docs/architecture.md). The fields
 * here are the standard ones for each: property type / value /
 * address, and industry / number of employees. They are flagged as
 * an assumption in the Step 5 schema header.
 */

export const EMPLOYMENT_TYPES = ['salaried', 'selfEmployed', 'businessOwner'];

export const EMPLOYMENT_TYPE_LABELS = {
  salaried: 'Salaried',
  selfEmployed: 'Self-Employed',
  businessOwner: 'Business Owner',
};

/** Business types, from the brief's Step 5 field list. */
export const BUSINESS_TYPES = [
  'soleProprietorship',
  'partnership',
  'privateLimited',
  'llp',
];

export const BUSINESS_TYPE_LABELS = {
  soleProprietorship: 'Sole Proprietorship',
  partnership: 'Partnership',
  privateLimited: 'Private Limited',
  llp: 'LLP',
};

/** Top 20 Indian banks by deposits (interpretation, see header). */
export const INDIAN_BANKS = [
  'State Bank of India',
  'HDFC Bank',
  'ICICI Bank',
  'Punjab National Bank',
  'Bank of Baroda',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Canara Bank',
  'Union Bank of India',
  'Bank of India',
  'IndusInd Bank',
  'Yes Bank',
  'IDFC FIRST Bank',
  'Federal Bank',
  'Indian Bank',
  'Central Bank of India',
  'UCO Bank',
  'Bank of Maharashtra',
  'Punjab & Sind Bank',
  'Indian Overseas Bank',
];

/** Property types for the Home Loan sub-form (assumption, see header). */
export const PROPERTY_TYPES = ['apartment', 'independentHouse', 'villa', 'plot'];

export const PROPERTY_TYPE_LABELS = {
  apartment: 'Apartment / Flat',
  independentHouse: 'Independent House',
  villa: 'Villa',
  plot: 'Plot / Land',
};

/** Industries for the Business Loan sub-form (assumption, see header). */
export const INDUSTRIES = [
  'Manufacturing',
  'Retail',
  'Services',
  'Trading',
  'Information Technology',
  'Healthcare',
  'Agriculture',
  'Other',
];

/** Step 5 field names, grouped so the component and store can clear them. */
export const SALARIED_FIELDS = [
  'employerName',
  'designation',
  'workExperience',
  'monthlySalary',
  'salaryAccountBank',
];

export const NON_SALARIED_FIELDS = [
  'businessName',
  'businessType',
  'annualTurnover',
  'yearsInBusiness',
  'monthlyIncome',
  'gstNumber',
];

export const PROPERTY_FIELDS = ['propertyType', 'propertyValue', 'propertyAddress'];

export const BUSINESS_INFO_FIELDS = ['industry', 'numberOfEmployees'];
