/**
 * Step 3 — KYC & Verification.
 *
 * PAN and Aadhaar, each with the brief's simulated verification
 * (1.5s spinner, then a green Verified badge). The Aadhaar number is
 * pre-filled from Step 2 when the applicant already entered it there,
 * and it is verified again here on arrival; editing it clears the
 * badge at once. The Aadhaar consent box appears once an Aadhaar
 * number is entered and must be ticked. Voter ID is optional.
 * Passport is optional and only shown for a Home Loan over
 * Rs 50,00,000. Verification never blocks continuing.
 */

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { step3Schema } from '../../schemas/step3Schema.js';
import { isValidAadhaar, isValidPAN, maskAadhaar } from '../../utils/validators.js';
import { isPassportRequired } from '../../utils/conditionalRules.js';
import { useFocusFirstField } from '../../hooks/useFocusFirstField.js';
import { useVerification } from '../../hooks/useVerification.js';
import VerificationBadge from '../ui/VerificationBadge.jsx';
import Field from '../ui/Field.jsx';
import TextInput from '../ui/TextInput.jsx';

const Step3Kyc = forwardRef(function Step3Kyc(
  { defaultValues, onValid, step1Values },
  ref,
) {
  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(step3Schema),
    defaultValues,
    mode: 'onBlur',
  });

  const containerRef = useFocusFirstField();
  const panVerification = useVerification();
  const aadhaarVerification = useVerification();
  // A pre-filled Aadhaar arrives masked: it was already typed in
  // Step 2, so only its last 4 digits show until the user focuses it.
  const [aadhaarMasked, setAadhaarMasked] = useState(() =>
    Boolean(defaultValues.aadhaar),
  );
  const autoVerifiedRef = useRef(false);

  // A pre-filled Aadhaar is verified again on arrival, so the KYC
  // step shows its own Verified badge without the applicant
  // re-typing the number. The ref guard keeps StrictMode's double
  // effect run from starting the check twice. A PAN that arrives
  // with the draft is checked the same way, so the badge matches
  // the stored panVerified flag.
  useEffect(() => {
    if (autoVerifiedRef.current) return;
    autoVerifiedRef.current = true;
    if (isValidPAN(defaultValues.pan)) {
      void panVerification.verify('pan', defaultValues.pan);
    }
    if (isValidAadhaar(defaultValues.aadhaar)) {
      void aadhaarVerification.verify('aadhaar', defaultValues.aadhaar);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The verification result is stored on the form, not just shown
  // as a badge: Step 7 and the submission service read panVerified
  // for the brief's "PAN verified makes PAN copy optional" rule.
  // Editing the PAN resets the check, which takes the flag back to
  // false at the same time, so the flag never claims a number it
  // no longer matches. While a fresh check is running, the flag is
  // false: verification that did not finish in this visit does not
  // count.
  useEffect(() => {
    setValue('panVerified', panVerification.status === 'verified');
  }, [panVerification.status, setValue]);

  const aadhaarValue = watch('aadhaar');
  const showPassport = isPassportRequired(step1Values);

  useImperativeHandle(
    ref,
    () => ({
      submit: () =>
        new Promise((resolve) => {
          handleSubmit(
            (data) => {
              onValid(data);
              resolve(true);
            },
            () => resolve(false),
          )();
        }),
      getValues,
    }),
    [getValues, handleSubmit, onValid],
  );

  return (
    <div ref={containerRef}>
      <Field
        label="PAN"
        htmlFor="pan"
        required
        helper="10 characters, e.g. ABCPD1234F. The 4th character is P for an individual, C for a company."
        error={errors.pan?.message}
      >
        <Controller
          name="pan"
          control={control}
          render={({ field }) => (
            <>
              <TextInput
                id="pan"
                placeholder="e.g. ABCPD1234F"
                maxLength={10}
                autoComplete="off"
                error={errors.pan?.message}
                value={field.value}
                onChange={(event) => {
                  panVerification.reset();
                  field.onChange(
                    event.target.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9]/g, '')
                      .slice(0, 10),
                  );
                }}
                onBlur={() => {
                  field.onBlur();
                  if (isValidPAN(field.value)) {
                    void panVerification.verify('pan', field.value);
                  }
                }}
              />
              <VerificationBadge
                status={panVerification.status}
                maskedValue={panVerification.result?.maskedValue}
              />
            </>
          )}
        />
      </Field>

      <Field
        label="Aadhaar number"
        htmlFor="aadhaar"
        required
        helper="12 digits. Once entered, only the last 4 digits are shown."
        error={errors.aadhaar?.message}
      >
        <Controller
          name="aadhaar"
          control={control}
          render={({ field }) => (
            <>
              <TextInput
                id="aadhaar"
                inputMode="numeric"
                placeholder="e.g. 234567890124"
                maxLength={14}
                autoComplete="off"
                error={errors.aadhaar?.message}
                value={aadhaarMasked && field.value ? maskAadhaar(field.value) : field.value}
                onChange={(event) => {
                  setAadhaarMasked(false);
                  aadhaarVerification.reset();
                  field.onChange(event.target.value.replace(/\D/g, '').slice(0, 12));
                }}
                onBlur={() => {
                  field.onBlur();
                  if (field.value && field.value.length === 12) setAadhaarMasked(true);
                  if (isValidAadhaar(field.value)) {
                    void aadhaarVerification.verify('aadhaar', field.value);
                  }
                }}
                onFocus={() => setAadhaarMasked(false)}
              />
              <VerificationBadge
                status={aadhaarVerification.status}
                maskedValue={aadhaarVerification.result?.maskedValue}
              />
            </>
          )}
        />
      </Field>

      {aadhaarValue ? (
        <div className="mb-6">
          <label className="flex cursor-pointer items-start gap-2 text-base text-gray-800">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 shrink-0 accent-primary"
              {...register('aadhaarConsent')}
            />
            <span>
              I consent to LendSwift verifying my Aadhaar details for this
              application.
            </span>
          </label>
          {errors.aadhaarConsent ? (
            <p role="alert" className="mt-1.5 flex items-start gap-1.5 text-[13px] text-error-dark">
              <span aria-hidden="true">⚠</span>
              <span>{errors.aadhaarConsent.message}</span>
            </p>
          ) : null}
        </div>
      ) : null}

      <Field
        label="Voter ID"
        htmlFor="voterId"
        helper="Optional, e.g. ABC1234567."
        error={errors.voterId?.message}
      >
        <Controller
          name="voterId"
          control={control}
          render={({ field }) => (
            <TextInput
              id="voterId"
              placeholder="e.g. ABC1234567"
              maxLength={10}
              autoComplete="off"
              error={errors.voterId?.message}
              value={field.value}
              onChange={(event) => {
                field.onChange(
                  event.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, '')
                    .slice(0, 10),
                );
              }}
              onBlur={field.onBlur}
            />
          )}
        />
      </Field>

      {showPassport ? (
        <Field
          label="Passport number"
          htmlFor="passport"
          helper="Home Loans over Rs 50,00,000 ask for a passport. Optional, one letter followed by 7 digits."
          error={errors.passport?.message}
        >
          <Controller
            name="passport"
            control={control}
            render={({ field }) => (
              <TextInput
                id="passport"
                placeholder="e.g. A1234567"
                maxLength={8}
                autoComplete="off"
                error={errors.passport?.message}
                value={field.value}
                onChange={(event) => {
                  field.onChange(
                    event.target.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9]/g, '')
                      .slice(0, 8),
                  );
                }}
                onBlur={field.onBlur}
              />
            )}
          />
        </Field>
      ) : null}
    </div>
  );
});

export default Step3Kyc;
