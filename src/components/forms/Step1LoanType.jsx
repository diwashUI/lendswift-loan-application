/**
 * Step 1 — Loan Selection.
 * Loan type as cards, amount with live Indian formatting, tenure and
 * purpose limited by the loan type, optional referral code, and the
 * live EMI summary card. Changing the loan type clears a tenure or
 * purpose that no longer applies to the new type.
 */

import { forwardRef, useEffect, useImperativeHandle } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { step1Schema } from '../../schemas/step1Schema.js';
import {
  LOAN_PURPOSES,
  LOAN_TYPES,
  tenureLabel,
  tenureOptionsFor,
} from '../../constants/loan.js';
import { formatINR } from '../../utils/money.js';
import { useFocusFirstField } from '../../hooks/useFocusFirstField.js';
import Field from '../ui/Field.jsx';
import TextInput from '../ui/TextInput.jsx';
import Select from '../ui/Select.jsx';
import RadioGroup from '../ui/RadioGroup.jsx';
import LoanSummary from '../forms/LoanSummary.jsx';

const Step1LoanType = forwardRef(function Step1LoanType(
  { defaultValues, onValid },
  ref,
) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    getValues,
    clearErrors,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(step1Schema),
    defaultValues,
    mode: 'onBlur',
  });

  const containerRef = useFocusFirstField();
  const loanType = watch('loanType');
  const loanAmount = watch('loanAmount');
  const loanTenure = watch('loanTenure');
  const type = LOAN_TYPES[loanType];

  // A tenure or purpose that belonged to the old loan type must not
  // survive a type change (no stale data carried across types).
  useEffect(() => {
    if (!loanType) return;
    const tenureOk = tenureOptionsFor(loanType).includes(Number(getValues('loanTenure')));
    if (getValues('loanTenure') !== '' && !tenureOk) {
      setValue('loanTenure', '');
      clearErrors('loanTenure');
    }
    const purpose = getValues('loanPurpose');
    if (purpose && !LOAN_PURPOSES[loanType].includes(purpose)) {
      setValue('loanPurpose', '');
      clearErrors('loanPurpose');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loanType]);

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

  const amountHint = type
    ? `Rs 50,000 to ${formatINR(type.maxAmount)} for ${type.label}s${
        loanAmount ? ` — you entered ${formatINR(loanAmount)}` : ''
      }`
    : 'Choose a loan type first to see the allowed range.';

  return (
    <div ref={containerRef} className="lg:grid lg:grid-cols-[1fr_320px] lg:gap-8">
      <div>
        <RadioGroup
          name="loanType"
          legend="Loan type"
          required
          variant="card"
          value={loanType}
          onChange={(value) => setValue('loanType', value, { shouldValidate: true })}
          error={errors.loanType?.message}
          options={Object.values(LOAN_TYPES).map((loan) => ({
            value: loan.value,
            label: loan.label,
            description: loan.description,
            meta: `${loan.rate}% p.a.`,
          }))}
        />

        <Field
          label="Loan amount"
          htmlFor="loanAmount"
          required
          helper={amountHint}
          error={errors.loanAmount?.message}
        >
          <TextInput
            id="loanAmount"
            type="number"
            inputMode="numeric"
            placeholder="e.g. 500000"
            min={type?.minAmount}
            max={type?.maxAmount}
            error={errors.loanAmount?.message}
            {...register('loanAmount', { valueAsNumber: true })}
          />
        </Field>

        <Field
          label="Loan tenure"
          htmlFor="loanTenure"
          required
          helper={
            type
              ? `${type.label}s run ${type.minTenure} to ${type.maxTenure} months.`
              : 'Choose a loan type first.'
          }
          error={errors.loanTenure?.message}
        >
          <Select
            id="loanTenure"
            error={errors.loanTenure?.message}
            {...register('loanTenure', { valueAsNumber: true })}
          >
            <option value="">Select tenure</option>
            {tenureOptionsFor(loanType).map((months) => (
              <option key={months} value={months}>
                {tenureLabel(months)}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label="Loan purpose"
          htmlFor="loanPurpose"
          required
          error={errors.loanPurpose?.message}
        >
          <Select id="loanPurpose" error={errors.loanPurpose?.message} {...register('loanPurpose')}>
            <option value="">Select purpose</option>
            {(LOAN_PURPOSES[loanType] ?? []).map((purpose) => (
              <option key={purpose} value={purpose}>
                {purpose}
              </option>
            ))}
          </Select>
        </Field>

        <Field
          label="Referral code"
          htmlFor="referralCode"
          helper="6 to 10 letters or numbers, if someone referred you."
          error={errors.referralCode?.message}
        >
          <TextInput
            id="referralCode"
            placeholder="e.g. FRIEND12"
            maxLength={10}
            autoComplete="off"
            error={errors.referralCode?.message}
            {...register('referralCode')}
          />
        </Field>
      </div>

      <div className="mt-2 lg:mt-0">
        <LoanSummary loanType={loanType} amount={loanAmount} tenureMonths={loanTenure} />
      </div>
    </div>
  );
});

export default Step1LoanType;
