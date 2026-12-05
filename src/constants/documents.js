/**
 * Step 7 document types, from the brief's Step 7 table.
 *
 * Per-type limits follow the table: 5 MB by default, 10 MB for Bank
 * Statements and Property Documents, 2 MB for Photo. Max 3 files per
 * type. Accepted formats follow the table's parentheticals: where the
 * table says PDF, only PDF is accepted; PAN and Aadhaar copies take
 * PDF/JPG/PNG; the photo takes JPG/PNG. The brief's general rule
 * (PDF/JPG/PNG only) still holds everywhere: no other format is ever
 * accepted.
 *
 * `appliesTo` is the brief's own wording (who the document is for);
 * Step 7 uses it to show or hide each card.
 */

export const MAX_FILES_PER_TYPE = 3;

/** One megabyte, in bytes. */
export const MB = 1024 * 1024;

/** The brief's general accepted set: PDF, JPG and PNG, nothing else. */
export const ACCEPTED_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];

export const DOCUMENT_TYPES = {
  panCopy: {
    key: 'panCopy',
    label: 'PAN Card Copy',
    appliesTo: 'All applicants',
    formats: ['PDF', 'JPG', 'PNG'],
    mimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
    maxSizeBytes: 5 * MB,
    hint: '',
  },
  aadhaarFront: {
    key: 'aadhaarFront',
    label: 'Aadhaar Card Front',
    appliesTo: 'All applicants',
    formats: ['PDF', 'JPG', 'PNG'],
    mimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
    maxSizeBytes: 5 * MB,
    hint: '',
  },
  aadhaarBack: {
    key: 'aadhaarBack',
    label: 'Aadhaar Card Back',
    appliesTo: 'All applicants',
    formats: ['PDF', 'JPG', 'PNG'],
    mimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
    maxSizeBytes: 5 * MB,
    hint: '',
  },
  salarySlips: {
    key: 'salarySlips',
    label: 'Salary Slips',
    appliesTo: 'Salaried applicants',
    formats: ['PDF'],
    mimeTypes: ['application/pdf'],
    maxSizeBytes: 5 * MB,
    hint: 'Last 3 months',
  },
  bankStatements: {
    key: 'bankStatements',
    label: 'Bank Statements',
    appliesTo: 'All applicants',
    formats: ['PDF'],
    mimeTypes: ['application/pdf'],
    maxSizeBytes: 10 * MB,
    hint: 'Last 6 months',
  },
  itr: {
    key: 'itr',
    label: 'Income Tax Returns',
    appliesTo: 'Self-Employed / Business Owner',
    formats: ['PDF'],
    mimeTypes: ['application/pdf'],
    maxSizeBytes: 5 * MB,
    hint: 'Last 2 years',
  },
  propertyDocuments: {
    key: 'propertyDocuments',
    label: 'Property Documents',
    appliesTo: 'Home Loan applicants',
    formats: ['PDF'],
    mimeTypes: ['application/pdf'],
    maxSizeBytes: 10 * MB,
    hint: '',
  },
  businessRegistration: {
    key: 'businessRegistration',
    label: 'Business Registration',
    appliesTo: 'Business Loan applicants',
    formats: ['PDF'],
    mimeTypes: ['application/pdf'],
    maxSizeBytes: 5 * MB,
    hint: '',
  },
  gstReturns: {
    key: 'gstReturns',
    label: 'GST Returns',
    appliesTo: 'Business Owner',
    formats: ['PDF'],
    mimeTypes: ['application/pdf'],
    maxSizeBytes: 5 * MB,
    hint: 'Last 2 quarters',
  },
  photo: {
    key: 'photo',
    label: 'Photograph',
    appliesTo: 'All applicants',
    formats: ['JPG', 'PNG'],
    mimeTypes: ['image/jpeg', 'image/png'],
    maxSizeBytes: 2 * MB,
    hint: 'Clear, front-facing photo',
  },
};

export const DOCUMENT_TYPE_KEYS = Object.keys(DOCUMENT_TYPES);

/** The table entry for one document type, or undefined for an unknown key. */
export function documentTypeFor(key) {
  return DOCUMENT_TYPES[key];
}
