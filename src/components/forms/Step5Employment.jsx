/**
 * Step 5 — Employment & Income.
 *
 * Employment type first: Salaried shows employer, designation,
 * experience, monthly salary and salary-account bank; Self-Employed
 * and Business Owner show business name, type, turnover, years in
 * business and monthly income, plus a GST number for Business
 * Owner. Office address is one shared field for all three.
 * A Home Loan adds the Property Details sub-form; a Business Loan
 * adds the Business Information sub-form.
 *
 * No stale leaks (brief, cross-step rule): switching employment
 * type clears the other branch's fields at once, and submitting
 * strips every field that does not apply to the current employment
 * type and loan type, so a draft restored after a loan-type change
 * can never carry dead values forward. The salary / income field
 * shows the EMI it must beat, from Step 1.
 */

import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createStep5Schema } from '../../schemas/step5Schema.js';
import {
  BUSINESS_INFO_FIELDS,
  BUSINESS_TYPES,
  BUSINESS_TYPE_LABELS,
  EMPLOYMENT_TYPE_LABELS,
  INDIAN_BANKS,
  NON_SALARIED_FIELDS,
  PROPERTY_FIELDS,
  SALARIED_FIELDS,
} from '../../constants/employment.js';
import { formatINR, loanSummaryFromStep1 } from '../../utils/money.js';
import { emptyToUndefined } from '../../utils/format.js';
import {
  BusinessInformation,
  PropertyDetails,
} from './Step5SubForms.jsx';
import { useFocusFirstField } from '../../hooks/useFocusFirstField.js';
import Field from '../ui/Field.jsx';
import TextInput from '../ui/TextInput.jsx';
import Select from '../ui/Select.jsx';
import RadioGroup from '../ui/RadioGroup.jsx';

const Step5Employment = forwardRef(function Step5Employment(
  { defaultValues, onValid, step1Values },
  ref,
) {
  const schema = useMemo(
    () => createStep5Schema(step1Values),
    [step1Values],
  );
  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    clearErrors,
    getValues,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues,
    mode: 'onBlur',
  });

  const containerRef = useFocusFirstField();
  const employmentType = watch('employmentType');
  const loanType = step1Values?.loanType;
  const emi = loanSummaryFromStep1(step1Values).emi;
  const clearedStaleRef = useRef(false);

  // A draft restored after the loan type changed can carry
  // sub-form values that no longer apply; wipe them on arrival so
  // the form state is honest, not just the submitted payload.
  useEffect(() => {
    if (clearedStaleRef.current) return;
    clearedStaleRef.current = true;
    if (loanType !== 'home') {
      PROPERTY_FIELDS.forEach((field) => setValue(field, undefined));
    }
    if (loanType !== 'business') {
      BUSINESS_INFO_FIELDS.forEach((field) => setValue(field, undefined));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function clearFields(fields) {
    fields.forEach((field) => {
      setValue(field, undefined);
      clearErrors(field);
    });
  }

  function handleEmploymentTypeChange(value) {
    setValue('employmentType', value, { shouldValidate: true });
    if (value === 'salaried') {
      clearFields(NON_SALARIED_FIELDS);
    } else {
      clearFields(SALARIED_FIELDS);
      if (value === 'selfEmployed') clearFields(['gstNumber']);
    }
  }

  useImperativeHandle(
    ref,
    () => ({
      submit: () =>
        new Promise((resolve) => {
          handleSubmit(
            (data) => {
              const out = { ...data };
              if (out.employmentType === 'salaried') {
                NON_SALARIED_FIELDS.forEach((field) => delete out[field]);
              } else {
                SALARIED_FIELDS.forEach((field) => delete out[field]);
                if (out.employmentType === 'selfEmployed') {
                  delete out.gstNumber;
                }
              }
              if (loanType !== 'home') {
                PROPERTY_FIELDS.forEach((field) => delete out[field]);
              }
              if (loanType !== 'business') {
                BUSINESS_INFO_FIELDS.forEach((field) => delete out[field]);
              }
              onValid(out);
              resolve(true);
            },
            () => resolve(false),
          )();
        }),
      getValues,
    }),
    [getValues, handleSubmit, loanType, onValid],
  );

  const emiNote =
    emi > 0
      ? `Your EMI is ${formatINR(Math.round(emi))} per month. Your monthly income must be more than your EMI.`
      : '';

  return (
    <div ref={containerRef}>
      <RadioGroup
        name="employmentType"
        legend="Employment type"
        required
        value={employmentType}
        onChange={handleEmploymentTypeChange}
        error={errors.employmentType?.message}
        options={[
          {
            value: 'salaried',
            label: EMPLOYMENT_TYPE_LABELS.salaried,
            description: 'You work for an employer and earn a monthly salary.',
          },
          {
            value: 'selfEmployed',
            label: EMPLOYMENT_TYPE_LABELS.selfEmployed,
            description: 'You run your own profession or freelance work.',
          },
          {
            value: 'businessOwner',
            label: EMPLOYMENT_TYPE_LABELS.businessOwner,
            description: 'You own a business.',
          },
        ]}
      />

      {employmentType === 'salaried' ? (
        <>
          <Field
            label="Employer name"
            htmlFor="employerName"
            required
            error={errors.employerName?.message}
          >
            <TextInput
              id="employerName"
              placeholder="e.g. Himalayan Bank Ltd"
              autoComplete="organization"
              error={errors.employerName?.message}
              {...register('employerName')}
            />
          </Field>

          <Field
            label="Designation"
            htmlFor="designation"
            required
            error={errors.designation?.message}
          >
            <TextInput
              id="designation"
              placeholder="e.g. Software Engineer"
              autoComplete="organization-title"
              error={errors.designation?.message}
              {...register('designation')}
            />
          </Field>

          <div className="grid gap-x-6 sm:grid-cols-2">
            <Field
              label="Work experience"
              htmlFor="workExperience"
              required
              helper="In years, 0 to 40."
              error={errors.workExperience?.message}
            >
              <TextInput
                id="workExperience"
                type="number"
                inputMode="numeric"
                placeholder="e.g. 3"
                min={0}
                max={40}
                error={errors.workExperience?.message}
                {...register('workExperience', { setValueAs: emptyToUndefined })}
              />
            </Field>

            <Field
              label="Monthly salary"
              htmlFor="monthlySalary"
              required
              helper={emiNote || 'In rupees, at least Rs 15,000.'}
              error={errors.monthlySalary?.message}
            >
              <TextInput
                id="monthlySalary"
                type="number"
                inputMode="numeric"
                placeholder="e.g. 60000"
                min={1}
                error={errors.monthlySalary?.message}
                {...register('monthlySalary', { setValueAs: emptyToUndefined })}
              />
            </Field>
          </div>

          <Field
            label="Salary account bank"
            htmlFor="salaryAccountBank"
            required
            error={errors.salaryAccountBank?.message}
          >
            <Select
              id="salaryAccountBank"
              error={errors.salaryAccountBank?.message}
              {...register('salaryAccountBank')}
            >
              <option value="">Select bank</option>
              {INDIAN_BANKS.map((bank) => (
                <option key={bank} value={bank}>
                  {bank}
                </option>
              ))}
            </Select>
          </Field>
        </>
      ) : null}

      {employmentType === 'selfEmployed' ||
      employmentType === 'businessOwner' ? (
        <>
          <Field
            label="Business name"
            htmlFor="businessName"
            required
            error={errors.businessName?.message}
          >
            <TextInput
              id="businessName"
              placeholder="e.g. Shrestha Traders"
              autoComplete="organization"
              error={errors.businessName?.message}
              {...register('businessName')}
            />
          </Field>

          <div className="grid gap-x-6 sm:grid-cols-2">
            <Field
              label="Business type"
              htmlFor="businessType"
              required
              error={errors.businessType?.message}
            >
              <Select
                id="businessType"
                error={errors.businessType?.message}
                {...register('businessType')}
              >
                <option value="">Select business type</option>
                {BUSINESS_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {BUSINESS_TYPE_LABELS[type]}
                  </option>
                ))}
              </Select>
            </Field>

            <Field
              label="Annual turnover"
              htmlFor="annualTurnover"
              required
              helper="In rupees, at least Rs 5,00,000."
              error={errors.annualTurnover?.message}
            >
              <TextInput
                id="annualTurnover"
                type="number"
                inputMode="numeric"
                placeholder="e.g. 1200000"
                min={1}
                error={errors.annualTurnover?.message}
                {...register('annualTurnover', { setValueAs: emptyToUndefined })}
              />
            </Field>
          </div>

          <div className="grid gap-x-6 sm:grid-cols-2">
            <Field
              label="Years in business"
              htmlFor="yearsInBusiness"
              required
              helper="0 to 50 years."
              error={errors.yearsInBusiness?.message}
            >
              <TextInput
                id="yearsInBusiness"
                type="number"
                inputMode="numeric"
                placeholder="e.g. 4"
                min={0}
                max={50}
                error={errors.yearsInBusiness?.message}
                {...register('yearsInBusiness', { setValueAs: emptyToUndefined })}
              />
            </Field>

            <Field
              label="Monthly income"
              htmlFor="monthlyIncome"
              required
              helper={emiNote || 'In rupees, at least Rs 25,000.'}
              error={errors.monthlyIncome?.message}
            >
              <TextInput
                id="monthlyIncome"
                type="number"
                inputMode="numeric"
                placeholder="e.g. 80000"
                min={1}
                error={errors.monthlyIncome?.message}
                {...register('monthlyIncome', { setValueAs: emptyToUndefined })}
              />
            </Field>
          </div>

          {employmentType === 'businessOwner' ? (
            <Field
              label="GST number"
              htmlFor="gstNumber"
              required
              helper="15 characters, e.g. 22AAAAA0000A1Z5."
              error={errors.gstNumber?.message}
            >
              <Controller
                name="gstNumber"
                control={control}
                render={({ field }) => (
                  <TextInput
                    id="gstNumber"
                    placeholder="e.g. 22AAAAA0000A1Z5"
                    maxLength={15}
                    autoComplete="off"
                    error={errors.gstNumber?.message}
                    value={field.value}
                    onChange={(event) => {
                      field.onChange(
                        event.target.value
                          .toUpperCase()
                          .replace(/[^A-Z0-9]/g, '')
                          .slice(0, 15),
                      );
                    }}
                    onBlur={field.onBlur}
                  />
                )}
              />
            </Field>
          ) : null}
        </>
      ) : null}

      <Field
        label={
          employmentType === 'salaried'
            ? 'Office address'
            : 'Office / business address'
        }
        htmlFor="officeAddress"
        required
        error={errors.officeAddress?.message}
      >
        <textarea
          id="officeAddress"
          rows={3}
          placeholder="e.g. Durbar Marg, Kathmandu"
          aria-invalid={Boolean(errors.officeAddress)}
          aria-describedby={
            errors.officeAddress ? 'officeAddress-hint' : undefined
          }
          className={`w-full rounded-md border bg-white px-3 py-2.5 text-base text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 ${
            errors.officeAddress
              ? 'border-error focus:border-error focus:ring-error-light'
              : 'border-gray-300 focus:border-primary-light focus:ring-primary-light'
          }`}
          {...register('officeAddress')}
        />
      </Field>

      {loanType === 'home' ? (
        <PropertyDetails register={register} errors={errors} />
      ) : null}

      {loanType === 'business' ? (
        <BusinessInformation register={register} errors={errors} />
      ) : null}
    </div>
  );
});

export default Step5Employment;
