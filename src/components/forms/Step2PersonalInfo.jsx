/**
 * Step 2 — Personal Info.
 * Names, date of birth (age 21-65), gender, marital status, parents'
 * names, mobile, email and Aadhaar. Aadhaar shows only its last 4
 * digits once entered (masked on blur, full value restored on focus).
 * Age over 60 warns that the loan must mature by age 65; under 21
 * blocks continuing.
 */

import { forwardRef, useImperativeHandle, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { step2Schema } from '../../schemas/step2Schema.js';
import { calculateAge, isValidAadhaar, maskAadhaar } from '../../utils/validators.js';
import { useFocusFirstField } from '../../hooks/useFocusFirstField.js';
import { useVerification } from '../../hooks/useVerification.js';
import VerificationBadge from '../ui/VerificationBadge.jsx';
import Field from '../ui/Field.jsx';
import TextInput from '../ui/TextInput.jsx';
import Select from '../ui/Select.jsx';
import RadioGroup from '../ui/RadioGroup.jsx';

const Step2PersonalInfo = forwardRef(function Step2PersonalInfo(
  { defaultValues, onValid },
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
    resolver: zodResolver(step2Schema),
    defaultValues,
    mode: 'onBlur',
  });

  const containerRef = useFocusFirstField();
  const [aadhaarMasked, setAadhaarMasked] = useState(false);
  const aadhaarVerification = useVerification();
  const dob = watch('dob');
  const age = calculateAge(dob);
  const todayIso = new Date().toISOString().slice(0, 10);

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
      <div className="grid gap-x-6 sm:grid-cols-2">
        <Field label="First name" htmlFor="firstName" required error={errors.firstName?.message}>
          <TextInput
            id="firstName"
            placeholder="e.g. Diwash"
            autoComplete="given-name"
            error={errors.firstName?.message}
            {...register('firstName')}
          />
        </Field>
        <Field label="Last name" htmlFor="lastName" required error={errors.lastName?.message}>
          <TextInput
            id="lastName"
            placeholder="e.g. Shrestha"
            autoComplete="family-name"
            error={errors.lastName?.message}
            {...register('lastName')}
          />
        </Field>
      </div>

      <Field
        label="Date of birth"
        htmlFor="dob"
        required
        helper="You must be between 21 and 65 years old to apply."
        error={errors.dob?.message}
      >
        <TextInput
          id="dob"
          type="date"
          max={todayIso}
          error={errors.dob?.message}
          {...register('dob')}
        />
      </Field>

      {age !== null && age < 21 ? (
        <p role="alert" className="mb-6 flex items-start gap-2 rounded-md border border-warning bg-warning/10 px-3 py-2 text-sm text-gray-800">
          <span aria-hidden="true">⚠</span>
          <span>
            Applicants must be at least 21. You are {age}, so you cannot continue yet.
          </span>
        </p>
      ) : null}
      {age !== null && age > 60 && age <= 65 ? (
        <p className="mb-6 flex items-start gap-2 rounded-md border border-warning bg-warning/10 px-3 py-2 text-sm text-gray-800">
          <span aria-hidden="true">⚠</span>
          <span>
            Your loan must mature by age 65, so your tenure may be limited.
          </span>
        </p>
      ) : null}

      <RadioGroup
        name="gender"
        legend="Gender"
        required
        value={watch('gender')}
        onChange={(value) => setValue('gender', value, { shouldValidate: true })}
        error={errors.gender?.message}
        options={[
          { value: 'male', label: 'Male' },
          { value: 'female', label: 'Female' },
          { value: 'other', label: 'Other' },
        ]}
      />

      <Field
        label="Marital status"
        htmlFor="maritalStatus"
        required
        error={errors.maritalStatus?.message}
      >
        <Select id="maritalStatus" error={errors.maritalStatus?.message} {...register('maritalStatus')}>
          <option value="">Select marital status</option>
          <option value="single">Single</option>
          <option value="married">Married</option>
          <option value="divorced">Divorced</option>
          <option value="widowed">Widowed</option>
        </Select>
      </Field>

      <Field
        label="Father's name"
        htmlFor="fatherName"
        required
        error={errors.fatherName?.message}
      >
        <TextInput
          id="fatherName"
          placeholder="e.g. Ramesh Shrestha"
          error={errors.fatherName?.message}
          {...register('fatherName')}
        />
      </Field>

      <Field
        label="Mother's name"
        htmlFor="motherName"
        required
        error={errors.motherName?.message}
      >
        <TextInput
          id="motherName"
          placeholder="e.g. Sita Shrestha"
          error={errors.motherName?.message}
          {...register('motherName')}
        />
      </Field>

      <Field
        label="Mobile number"
        htmlFor="mobile"
        required
        helper="10 digits, starting with 6, 7, 8 or 9."
        error={errors.mobile?.message}
      >
        <TextInput
          id="mobile"
          type="tel"
          inputMode="numeric"
          placeholder="e.g. 9876543210"
          maxLength={10}
          autoComplete="tel"
          error={errors.mobile?.message}
          {...register('mobile')}
        />
      </Field>

      <Field label="Email" htmlFor="email" required error={errors.email?.message}>
        <TextInput
          id="email"
          type="email"
          placeholder="e.g. you@example.com"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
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
                  // Simulated check, per the brief: 1.5s spinner, then a
                  // green Verified badge. Only a well-formed number is
                  // checked; a bad one shows the field error instead.
                  // Verification never blocks continuing.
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
    </div>
  );
});

export default Step2PersonalInfo;
