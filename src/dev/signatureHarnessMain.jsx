/**
 * Dev-only harness for the SignaturePad and the submission service,
 * so Cypress can exercise them before Steps 7-8 land (Days 9-11).
 * Served by the Vite dev server at /dev-signature.html; it is NOT
 * an entry point of the production build, so it never ships. Remove
 * this file and dev-signature.html when Step 7 wires the real pad
 * and Step 8 wires the real submit into the wizard.
 *
 * The submission demo builds a canned complete application from the
 * pad's live signature: a Personal loan of Rs 5,00,000 over 36
 * months (EMI Rs 16,251), a Salaried applicant, one fake file per
 * mandatory document, and all four Step 8 consents checked. The
 * income toggle switches between Rs 60,000 a month (EMI under 50%,
 * no extra consent) and Rs 25,000 (EMI over 50%, so the additional
 * consent appears and is required).
 */

import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import SignaturePad from '../components/forms/SignaturePad.jsx';
import Button from '../components/ui/Button.jsx';
import { useSignature } from '../hooks/useSignature.js';
import {
  checkSubmissionReadiness,
  submitApplication,
} from '../services/submission.js';

const CONSENT_LABELS = {
  accuracy: 'Information is accurate',
  creditCheck: 'Credit check consent',
  terms: 'Terms and conditions',
  communications: 'SMS / email / WhatsApp contact',
  highEmi: 'I understand my EMI is over 50% of my monthly income',
};

function fakeFile(name) {
  return {
    id: `fake-${name}`,
    name: `${name}.pdf`,
    type: 'application/pdf',
    size: 12000,
    compressedSize: null,
    data: 'data:application/pdf;base64,ZmFrZQ==',
  };
}

function cannedValues(signature, consents, monthlySalary) {
  return {
    step1: {
      loanType: 'personal',
      loanAmount: 500000,
      loanTenure: 36,
      loanPurpose: 'Medical Expenses',
      referralCode: '',
    },
    step2: { firstName: 'Test', lastName: 'Applicant' },
    step3: { panVerified: false },
    step5: { employmentType: 'salaried', monthlySalary },
    step7: {
      signature,
      documents: {
        panCopy: [fakeFile('pan')],
        aadhaarFront: [fakeFile('aadhaar-front')],
        aadhaarBack: [fakeFile('aadhaar-back')],
        bankStatements: [fakeFile('bank-statement')],
        photo: [fakeFile('photo')],
        salarySlips: [fakeFile('salary-slip')],
      },
    },
    step8: { consents },
  };
}

export function Harness() {
  const { signature, isSigned, handleChange, clear } = useSignature('');
  const [consents, setConsents] = useState({
    accuracy: true,
    creditCheck: true,
    terms: true,
    communications: true,
    highEmi: false,
  });
  const [monthlySalary, setMonthlySalary] = useState(60000);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  const values = cannedValues(signature, consents, monthlySalary);
  const readiness = checkSubmissionReadiness(values);

  const toggleConsent = (key) => {
    setConsents((current) => ({ ...current, [key]: !current[key] }));
    setResult(null);
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    setResult(null);
    const outcome = await submitApplication(values, { delayMs: 10 });
    setSubmitting(false);
    setResult(outcome);
  };

  return (
    <main className="mx-auto max-w-[720px] px-4 py-8">
      <h1 className="mb-6 text-xl font-semibold">Signature harness (dev only)</h1>

      <section aria-label="Signature pad">
        <h2 className="mb-2 text-base font-semibold">E-signature</h2>
        <SignaturePad value={signature} onChange={handleChange} />
        <p data-testid="signature-state" className="mt-2 text-sm text-gray-700">
          {isSigned ? 'Signed' : 'Not signed'}
        </p>
        <Button variant="secondary" onClick={clear} disabled={!isSigned}>
          Clear from harness
        </Button>
      </section>

      <section aria-label="Submission demo" className="mt-10">
        <h2 className="mb-2 text-base font-semibold">Submission demo</h2>
        <p className="text-sm text-gray-600">
          Personal loan, Rs 5,00,000 over 36 months (EMI Rs 16,251). All
          mandatory documents are faked as present; the signature comes
          from the pad above.
        </p>

        <label className="mt-4 block text-sm font-medium">
          Monthly salary
          <select
            data-testid="income-select"
            className="mt-1 block h-12 rounded-md border border-gray-300 px-3"
            value={monthlySalary}
            onChange={(event) => {
              setMonthlySalary(Number(event.target.value));
              setResult(null);
            }}
          >
            <option value={60000}>Rs 60,000 (EMI under 50% of income)</option>
            <option value={25000}>Rs 25,000 (EMI over 50% of income)</option>
          </select>
        </label>

        <fieldset className="mt-4">
          <legend className="text-sm font-medium">Consents</legend>
          {Object.entries(CONSENT_LABELS).map(([key, label]) => {
            if (key === 'highEmi' && !readiness.needsAdditionalConsent) return null;
            return (
              <label key={key} className="mt-2 flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  data-testid={`consent-${key}`}
                  checked={Boolean(consents[key])}
                  onChange={() => toggleConsent(key)}
                />
                {label}
              </label>
            );
          })}
        </fieldset>

        <p data-testid="readiness-state" className="mt-3 text-sm text-gray-700">
          {readiness.ready
            ? 'Ready to submit'
            : `Not ready: ${readiness.missing.join('; ')}`}
        </p>

        <div className="mt-3">
          <Button onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit application'}
          </Button>
        </div>

        {result?.reference ? (
          <p data-testid="submit-result" className="mt-3 text-sm text-accent-dark">
            Submitted. Reference: {result.reference}
          </p>
        ) : null}
        {result?.error ? (
          <p data-testid="submit-result" role="alert" className="mt-3 text-sm text-error-dark">
            {result.error} {result.missing?.join('; ')}
          </p>
        ) : null}
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Harness />
  </StrictMode>,
);
