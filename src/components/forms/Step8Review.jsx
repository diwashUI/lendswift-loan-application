/**
 * Step 8 — Review & Consent.
 *
 * The last step: a summary of every section with an Edit button
 * that jumps back to that step, the pre-approval summary (the same
 * LoanSummary card Step 1 shows), the saved e-signature, and the
 * brief's four mandatory consents — plus the additional high-EMI
 * consent when the EMI is over 50% of monthly income. The wizard's
 * Continue button becomes "Submit application" on this step, and
 * this component's submit is the real submission: it validates the
 * consents, calls the submission service, and shows the success
 * panel with the client-side UUID reference number.
 *
 * PAN and Aadhaar are shown masked, never in full: the review is
 * the one screen that gathers every section, so it is also the one
 * screen most likely to be seen over a shoulder.
 */

import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LOAN_TYPES } from '../../constants/loan.js';
import { DOCUMENT_TYPES } from '../../constants/documents.js';
import {
  BUSINESS_TYPE_LABELS,
  EMPLOYMENT_TYPE_LABELS,
  PROPERTY_TYPE_LABELS,
} from '../../constants/employment.js';
import { RELATIONSHIP_LABELS } from '../../schemas/step6Schema.js';
import { createStep8Schema } from '../../schemas/step8Schema.js';
import {
  CONSENT_KEYS,
  CONSENT_LABELS,
  emiOverIncomeLimit,
  monthlyIncome,
  submitApplication,
} from '../../services/submission.js';
import { formatINR, formatINRWithPaise, loanSummaryFromStep1 } from '../../utils/money.js';
import { maskAadhaar } from '../../utils/validators.js';
import { useFocusFirstField } from '../../hooks/useFocusFirstField.js';
import Button from '../ui/Button.jsx';
import LoanSummary from './LoanSummary.jsx';

const GENDER_LABELS = { male: 'Male', female: 'Female', other: 'Other' };
const MARITAL_LABELS = {
  single: 'Single',
  married: 'Married',
  divorced: 'Divorced',
  widowed: 'Widowed',
};
const RESIDENCE_LABELS = { owned: 'Owned', rented: 'Rented', family: 'Family Owned' };

/** PAN shown as ABCPD••••F: the middle digits never appear. */
function maskPAN(pan) {
  if (!pan || pan.length < 6) return 'Not given';
  return `${pan.slice(0, 5)}••••${pan.slice(-1)}`;
}

function line(label, value) {
  return { label, value: value === '' || value === undefined || value === null ? 'Not given' : value };
}

function joinAddress(line1, line2) {
  return [line1, line2].filter(Boolean).join(', ') || 'Not given';
}

const Step8Review = forwardRef(function Step8Review(
  { defaultValues, onValid, allValues, onEditStep },
  ref,
) {
  // Memoised so the value object keeps its identity while the store
  // does not change; the hooks below depend on it.
  const values = useMemo(() => allValues ?? {}, [allValues]);
  const step1 = values.step1 ?? {};
  const step2 = values.step2 ?? {};
  const step3 = values.step3 ?? {};
  const step4 = values.step4 ?? {};
  const step5 = values.step5 ?? {};
  const step6 = values.step6 ?? null;
  const step7 = values.step7 ?? {};

  const needsAdditionalConsent = useMemo(
    () => emiOverIncomeLimit(values),
    // The store snapshot at mount; the step's own edits are the
    // consents, which never change the EMI rule.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const schema = useMemo(
    () => createStep8Schema(needsAdditionalConsent),
    [needsAdditionalConsent],
  );
  const summary = loanSummaryFromStep1(step1);
  const income = monthlyIncome(values);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues,
    mode: 'onBlur',
  });

  const containerRef = useFocusFirstField();
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(null);
  const [submitError, setSubmitError] = useState('');
  const [signatureRevealed, setSignatureRevealed] = useState(false);
  const submittingRef = useRef(false);
  // The submit handler runs later, when the wizard's button is
  // clicked, so it reads the latest values through a ref instead
  // of closing over the render's snapshot (and the imperative
  // handle does not depend on an object that changes identity).
  const valuesRef = useRef(values);
  useEffect(() => {
    valuesRef.current = values;
  }, [values]);

  useImperativeHandle(
    ref,
    () => ({
      submit: () =>
        new Promise((resolve) => {
          handleSubmit(
            async (data) => {
              // The wizard's button stays enabled while the simulated
              // 1s submission runs; the ref stops a second click
              // from starting a second submission.
              if (submittingRef.current) {
                resolve(false);
                return;
              }
              submittingRef.current = true;
              setSubmitting(true);
              setSubmitError('');
              const result = await submitApplication({ ...valuesRef.current, step8: data });
              setSubmitting(false);
              if (result.error) {
                // The consents passed here, so this means a document
                // or the signature went missing after Step 7 — the
                // service names what is missing.
                setSubmitError(
                  `The application is not ready to submit: ${(result.missing ?? []).join('; ')}`,
                );
                submittingRef.current = false;
                resolve(false);
                return;
              }
              onValid(data);
              setSubmitted({
                reference: result.reference,
                submittedAt: result.submittedAt,
              });
              resolve(true);
            },
            () => resolve(false),
          )();
        }),
      getValues,
    }),
    [getValues, handleSubmit, onValid],
  );

  if (submitted) {
    const submittedTime = new Date(submitted.submittedAt).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
    return (
      <div ref={containerRef} role="status">
        <h2 className="text-xl font-semibold text-accent-dark">Application submitted</h2>
        <p className="mt-2 text-base text-gray-700">
          Thank you, {step2.firstName || 'applicant'}. Your loan application was
          received on {submittedTime}. Keep the reference number below safe;
          LendSwift will use it for every update about your application.
        </p>
        <p className="mt-4 text-sm font-medium text-gray-800">Reference number</p>
        <p className="mt-1 rounded-md border border-gray-200 bg-gray-50 px-4 py-3 font-mono text-lg text-primary">
          {submitted.reference}
        </p>
        <p className="mt-4 text-base text-gray-600">
          Your saved draft was cleared, so reloading this page starts a fresh
          application.
        </p>
        <div className="mt-6">
          <Button variant="secondary" onClick={() => window.location.reload()}>
            Start a new application
          </Button>
        </div>
      </div>
    );
  }

  const sections = [
    {
      id: 'step1',
      title: 'Loan Selection',
      lines: [
        line('Loan type', LOAN_TYPES[step1.loanType]?.label),
        line('Loan amount', step1.loanAmount ? formatINR(step1.loanAmount) : ''),
        line('Tenure', step1.loanTenure ? `${step1.loanTenure} months` : ''),
        line('Loan purpose', step1.loanPurpose),
        line('Referral code', step1.referralCode || 'None'),
      ],
    },
    {
      id: 'step2',
      title: 'Personal Info',
      lines: [
        line('Name', `${step2.firstName ?? ''} ${step2.lastName ?? ''}`.trim()),
        line('Date of birth', step2.dob),
        line('Gender', GENDER_LABELS[step2.gender]),
        line('Marital status', MARITAL_LABELS[step2.maritalStatus]),
        line('Mobile', step2.mobile),
        line('Email', step2.email),
        line('Aadhaar', maskAadhaar(step2.aadhaar)),
      ],
    },
    {
      id: 'step3',
      title: 'KYC & Verification',
      lines: [
        line('PAN', maskPAN(step3.pan)),
        line('Aadhaar', maskAadhaar(step3.aadhaar)),
        line('Voter ID', step3.voterId),
        line('Passport', step3.passport),
      ],
    },
    {
      id: 'step4',
      title: 'Address',
      lines: [
        line('Current address', joinAddress(step4.addressLine1, step4.addressLine2)),
        line('City', step4.city),
        line('State', step4.state),
        line('PIN', step4.pin),
        line('Residence type', RESIDENCE_LABELS[step4.residenceType]),
        line('Years at this address', step4.yearsAtAddress),
        ...(step4.residenceType === 'rented'
          ? [line('Monthly rent', step4.rentAmount ? formatINR(step4.rentAmount) : '')]
          : []),
        line(
          'Permanent address',
          step4.sameAsPermanent ? 'Same as current address' : step4.permanentAddress,
        ),
      ],
    },
    {
      id: 'step5',
      title: 'Employment & Income',
      lines: [
        line('Employment type', EMPLOYMENT_TYPE_LABELS[step5.employmentType]),
        ...(step5.employmentType === 'salaried'
          ? [
              line('Employer', step5.employerName),
              line('Designation', step5.designation),
              line('Work experience', step5.workExperience ? `${step5.workExperience} years` : ''),
              line('Monthly salary', step5.monthlySalary ? formatINR(step5.monthlySalary) : ''),
              line('Salary account bank', step5.salaryAccountBank),
            ]
          : [
              line('Business name', step5.businessName),
              line('Business type', BUSINESS_TYPE_LABELS[step5.businessType]),
              line('Annual turnover', step5.annualTurnover ? formatINR(step5.annualTurnover) : ''),
              line('Years in business', step5.yearsInBusiness),
              line('Monthly income', step5.monthlyIncome ? formatINR(step5.monthlyIncome) : ''),
              line('GST number', step5.gstNumber),
            ]),
        line('Office address', step5.officeAddress),
        ...(step5.propertyType
          ? [
              line('Property type', PROPERTY_TYPE_LABELS[step5.propertyType]),
              line('Property value', step5.propertyValue ? formatINR(step5.propertyValue) : ''),
              line('Property address', step5.propertyAddress),
            ]
          : []),
        ...(step5.industry
          ? [
              line('Industry', step5.industry),
              line('Number of employees', step5.numberOfEmployees),
            ]
          : []),
      ],
    },
    ...(step6
      ? [
          {
            id: 'step6',
            title: 'Co-Applicant',
            lines: [
              line('Name', step6.name),
              line('Relationship', RELATIONSHIP_LABELS[step6.relationship]),
              line('PAN', maskPAN(step6.pan)),
              line('Monthly income', step6.income ? formatINR(step6.income) : ''),
            ],
          },
        ]
      : []),
    {
      id: 'step7',
      title: 'Documents',
      lines: [
        ...Object.keys(DOCUMENT_TYPES)
          .filter((key) => (step7.documents?.[key] ?? []).length > 0)
          .map((key) => {
            const files = step7.documents[key];
            return line(
              DOCUMENT_TYPES[key].label,
              `${files.length} file${files.length === 1 ? '' : 's'}: ${files.map((file) => file.name).join(', ')}`,
            );
          }),
        line('E-signature', step7.signature ? 'Captured' : 'Not captured'),
      ],
    },
  ];

  const consentKeys = needsAdditionalConsent
    ? [...CONSENT_KEYS, 'highEmi']
    : CONSENT_KEYS;

  return (
    <div ref={containerRef}>
      <p className="mb-6 text-base text-gray-600">
        Check everything below. Use Edit on any section to go back and change
        it; nothing is sent until you submit.
      </p>

      {sections.map((section) => (
        <section
          key={section.id}
          aria-label={`${section.title} summary`}
          className="mb-6 rounded-lg border border-gray-200 bg-white p-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold text-gray-800">{section.title}</h3>
            <button
              type="button"
              onClick={() => onEditStep?.(section.id)}
              className="rounded px-2 py-1 text-sm font-medium text-primary hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-primary"
            >
              Edit
            </button>
          </div>
          <dl className="mt-3 space-y-2 text-base">
            {section.lines.map((item) => (
              <div key={item.label} className="flex justify-between gap-4">
                <dt className="text-gray-500">{item.label}</dt>
                <dd className="text-right font-medium text-gray-800">{item.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}

      <div className="mb-6">
        <LoanSummary
          loanType={step1.loanType}
          amount={step1.loanAmount}
          tenureMonths={step1.loanTenure}
        />
      </div>

      {step7.signature ? (
        <section aria-label="Your signature" className="mb-6 rounded-lg border border-gray-200 bg-white p-4">
          <h3 className="text-base font-semibold text-gray-800">Your signature</h3>
          <img
            src={step7.signature}
            alt="Your saved signature"
            data-testid="review-signature"
            className={`mt-3 h-[90px] w-full rounded-md border border-gray-200 bg-white object-contain ${
              signatureRevealed ? '' : 'blur-md'
            }`}
          />
          <div className="mt-2">
            <Button
              variant="secondary"
              onClick={() => setSignatureRevealed((current) => !current)}
              aria-pressed={signatureRevealed}
            >
              {signatureRevealed ? 'Hide signature' : 'Show signature'}
            </Button>
          </div>
        </section>
      ) : null}

      {needsAdditionalConsent ? (
        <p role="note" className="mb-6 rounded-md border border-warning/40 bg-amber-50 px-4 py-3 text-base text-gray-800">
          Your EMI of {formatINRWithPaise(summary.emi)} a month is over half
          of your monthly income of {formatINR(income)}. You can still apply,
          but the extra consent below is required.
        </p>
      ) : null}

      <fieldset className="mb-6">
        <legend className="mb-3 text-base font-semibold text-gray-800">
          Consents
        </legend>
        {consentKeys.map((key) => (
          <div key={key} className="mb-4">
            <label className="flex cursor-pointer items-start gap-2 text-base text-gray-800">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 shrink-0 accent-primary"
                {...register(`consents.${key}`)}
              />
              <span>{CONSENT_LABELS[key]}</span>
            </label>
            {errors.consents?.[key] ? (
              <p role="alert" className="mt-1.5 flex items-start gap-1.5 text-[13px] text-error-dark">
                <span aria-hidden="true">⚠</span>
                <span>Please confirm: {errors.consents[key].message}</span>
              </p>
            ) : null}
          </div>
        ))}
      </fieldset>

      {submitError ? (
        <p role="alert" className="mb-6 rounded-md border border-error/40 bg-red-50 px-4 py-3 text-base text-error-dark">
          {submitError}
        </p>
      ) : null}

      {submitting ? (
        <p role="status" className="text-base text-gray-600">
          Submitting your application…
        </p>
      ) : null}
    </div>
  );
});

export default Step8Review;
