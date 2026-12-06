/**
 * Submission service: the last simulated backend service (Day 8).
 *
 * There is no server in this app (client-side only), so submission
 * is simulated: the service checks the application is ready, builds
 * the payload that would be sent, waits a short simulated
 * processing delay, generates a client-side UUID reference number,
 * and records the submission. The draft for that loan type is
 * cleared at the same time, per the brief ("Clear LocalStorage on
 * successful submission"), so a reload never offers a stale resume.
 *
 * Readiness, from the brief's Step 8 rules: Submit stays disabled
 * until all 4 mandatory consents are given, every mandatory
 * document is present, and the e-signature is captured. On top of
 * that, the EMI rule: the EMI must be under 50% of monthly income
 * (including the co-applicant's income when Step 6 applies). When
 * it is over, submission is still allowed, but only with an
 * additional consent, which Step 8 collects as `highEmi`.
 *
 * Mandatory documents follow the brief's Step 7 table, read through
 * the application's own values: PAN copy is mandatory unless the
 * PAN was verified (the brief's rule: "PAN verified makes PAN copy
 * optional"); salary slips only for Salaried; ITR for Self-Employed
 * and Business Owner; property documents for Home; business
 * registration for Business; GST returns for Business Owner.
 *
 * What is persisted and what is not: only the reference record
 * (`lendswift_submitted`, via markSubmitted) is written to
 * LocalStorage. The full payload — including document base64 and
 * the signature data URL — is returned to the caller in memory, so
 * Step 8 can show it and offer the PDF summary (a brief bonus).
 * Nothing that large is written to LocalStorage, where it would
 * risk the ~5 MB quota.
 *
 * Honest limit, same as the other simulated services: this proves
 * the application is complete and well-formed on the client. A real
 * submission would POST this payload to LendSwift's API and could
 * still be declined; this simulation has no such outcome.
 */

import { DOCUMENT_TYPES } from '../constants/documents.js';
import { markSubmitted } from './draftStorage.js';
import { validateSignatureDataUrl } from './signature.js';
import { isCoApplicantRequired } from '../utils/conditionalRules.js';
import { loanSummaryFromStep1 } from '../utils/money.js';

/** The brief's Step 8 consents, in the order the review screen shows them. */
export const CONSENT_KEYS = ['accuracy', 'creditCheck', 'terms', 'communications'];

export const CONSENT_LABELS = {
  accuracy: 'I confirm the information I have given is accurate',
  creditCheck: 'I consent to a CIBIL / Equifax credit check',
  terms: 'I agree to the loan terms and conditions',
  communications: 'I agree to be contacted by SMS, email and WhatsApp',
  highEmi: 'I understand my EMI is over 50% of my monthly income and still want to apply',
};

/** EMI must stay under half of monthly income, per the brief. */
export const EMI_INCOME_LIMIT = 0.5;

/** Simulated processing time: long enough to show a submitting state. */
export const SUBMISSION_DELAY_MS = 1000;

/** The brief's reference number: a client-side UUID. */
export function generateReferenceNumber() {
  return crypto.randomUUID();
}

/**
 * Which document types are mandatory for this application, from
 * the Step 7 table and the applicant's own answers. Step 7 does
 * not exist yet (Days 9-11), so missing step values are read
 * defensively: an absent step means "not that kind", never a crash.
 */
export function requiredDocumentTypes(values) {
  const step1 = values?.step1 ?? {};
  const step3 = values?.step3 ?? {};
  const step5 = values?.step5 ?? {};

  // PAN verified makes the PAN copy optional (brief, Step 8 rules).
  const panCopy = step3.panVerified ? [] : ['panCopy'];
  const byEmployment = {
    salaried: ['salarySlips'],
    selfEmployed: ['itr'],
    businessOwner: ['itr', 'gstReturns'],
  };
  const byLoan = {
    home: ['propertyDocuments'],
    business: ['businessRegistration'],
  };
  return [
    ...panCopy,
    'aadhaarFront',
    'aadhaarBack',
    'bankStatements',
    'photo',
    ...(byEmployment[step5.employmentType] ?? []),
    ...(byLoan[step1.loanType] ?? []),
  ].filter((key) => DOCUMENT_TYPES[key]);
}

/** Labels of the mandatory documents that have no file uploaded yet. */
export function missingDocuments(values) {
  const documents = values?.step7?.documents ?? {};
  return requiredDocumentTypes(values).filter((key) => {
    const files = documents[key];
    return !Array.isArray(files) || files.length === 0;
  });
}

/**
 * Monthly income for the EMI rule: salary for Salaried, monthly
 * income for Self-Employed / Business Owner, plus the co-applicant's
 * income when Step 6 applies. Returns 0 when no income is known,
 * which makes the EMI check fail safe (see emiOverIncomeLimit).
 */
export function monthlyIncome(values) {
  const step5 = values?.step5 ?? {};
  const step6 = values?.step6 ?? {};
  const own = Number(step5.monthlySalary ?? step5.monthlyIncome ?? 0) || 0;
  const coApplicant = isCoApplicantRequired(values?.step1) ? Number(step6.income ?? 0) || 0 : 0;
  return own + coApplicant;
}

/**
 * True when the EMI is over 50% of monthly income. With no income
 * on file the EMI cannot be shown to be under the limit, so it
 * counts as over: the applicant must give the additional consent
 * rather than slip through unchecked.
 */
export function emiOverIncomeLimit(values) {
  const summary = loanSummaryFromStep1(values?.step1);
  const income = monthlyIncome(values);
  if (!summary.emi || !income) return true;
  return summary.emi > EMI_INCOME_LIMIT * income;
}

/**
 * Is the application ready to submit? Returns `{ ready, missing,
 * needsAdditionalConsent }`. `missing` names every blocker in
 * plain language, in the order Step 8 shows them: consents, then
 * signature, then documents, then the additional EMI consent.
 */
export function checkSubmissionReadiness(values) {
  const missing = [];
  const consents = values?.step8?.consents ?? {};
  for (const key of CONSENT_KEYS) {
    if (!consents[key]) missing.push(CONSENT_LABELS[key]);
  }
  const signatureError = validateSignatureDataUrl(values?.step7?.signature);
  if (signatureError) missing.push('E-signature');
  for (const key of missingDocuments(values)) {
    missing.push(`${DOCUMENT_TYPES[key].label} document`);
  }
  const needsAdditionalConsent = emiOverIncomeLimit(values);
  if (needsAdditionalConsent && !consents.highEmi) {
    missing.push(CONSENT_LABELS.highEmi);
  }
  return { ready: missing.length === 0, missing, needsAdditionalConsent };
}

/**
 * The payload that would be sent to LendSwift: every step's values
 * plus the computed loan summary. Documents travel as stored
 * (metadata + base64), the signature as its PNG data URL. This is
 * returned in memory only; it is never written to LocalStorage.
 */
export function buildSubmissionPayload(values) {
  const summary = loanSummaryFromStep1(values?.step1);
  return {
    version: '1.0',
    submittedAt: new Date().toISOString(),
    loan: {
      type: values?.step1?.loanType ?? '',
      amount: Number(values?.step1?.loanAmount ?? 0) || 0,
      tenureMonths: Number(values?.step1?.loanTenure ?? 0) || 0,
      purpose: values?.step1?.loanPurpose ?? '',
      referralCode: values?.step1?.referralCode ?? '',
      interestRate: summary.rate,
      emi: Math.round(summary.emi),
      totalCost: Math.round(summary.totalCost),
      processingFee: summary.processingFee,
    },
    steps: values ?? {},
    emiOverIncomeLimit: emiOverIncomeLimit(values),
  };
}

function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Submit the application.
 *
 * Returns `{ error, missing }` without writing anything when the
 * application is not ready. On success, waits the simulated delay,
 * generates the reference number, clears the draft and records the
 * submission, and returns `{ reference, submittedAt, payload }`.
 * `delayMs` is overridable so tests can shorten the wait;
 * production always uses the brief's simulated processing time.
 */
export async function submitApplication(values, { delayMs = SUBMISSION_DELAY_MS } = {}) {
  const readiness = checkSubmissionReadiness(values);
  if (!readiness.ready) {
    return { error: 'Application is not ready to submit.', missing: readiness.missing };
  }
  await wait(delayMs);
  const reference = generateReferenceNumber();
  const submittedAt = new Date().toISOString();
  markSubmitted(values?.step1?.loanType, reference);
  return { reference, submittedAt, payload: buildSubmissionPayload(values) };
}
