/**
 * Step 6 — Co-Applicant.
 *
 * Name, relationship (Spouse is the default when the applicant is
 * Married — the wizard sets that default when the step has no saved
 * values), PAN, monthly income and a consent checkbox, plus the
 * co-applicant's signature on the same SignaturePad Step 7 uses.
 *
 * The signature is a normal form field (a hidden registered input
 * holding the pad's PNG data URL), so the Zod schema is the single
 * validation path for the whole step: drawing reports the data URL
 * into the field, clearing reports an empty string, and an empty
 * signature fails the schema like any other missing field. The pad
 * shows the saved signature blurred until revealed, per the brief.
 */

import { forwardRef, useImperativeHandle } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  RELATIONSHIPS,
  RELATIONSHIP_LABELS,
  step6Schema,
} from '../../schemas/step6Schema.js';
import { emptyToUndefined } from '../../utils/format.js';
import { useFocusFirstField } from '../../hooks/useFocusFirstField.js';
import SignaturePad from './SignaturePad.jsx';
import Field from '../ui/Field.jsx';
import TextInput from '../ui/TextInput.jsx';
import RadioGroup from '../ui/RadioGroup.jsx';

const Step6CoApplicant = forwardRef(function Step6CoApplicant(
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
    resolver: zodResolver(step6Schema),
    defaultValues,
    mode: 'onBlur',
  });

  const containerRef = useFocusFirstField();
  const relationship = watch('relationship');
  const signatureValue = watch('signature');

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
        label="Co-applicant name"
        htmlFor="name"
        required
        error={errors.name?.message}
      >
        <TextInput
          id="name"
          placeholder="e.g. Anisha Shrestha"
          autoComplete="name"
          error={errors.name?.message}
          {...register('name')}
        />
      </Field>

      <RadioGroup
        name="relationship"
        legend="Relationship to you"
        required
        value={relationship}
        onChange={(value) =>
          setValue('relationship', value, { shouldValidate: true })
        }
        error={errors.relationship?.message}
        options={RELATIONSHIPS.map((value) => ({
          value,
          label: RELATIONSHIP_LABELS[value],
        }))}
      />

      <Field
        label="Co-applicant PAN"
        htmlFor="pan"
        required
        helper="10 characters, e.g. ABCPD1234F. The 4th character is P for an individual, C for a company."
        error={errors.pan?.message}
      >
        <Controller
          name="pan"
          control={control}
          render={({ field }) => (
            <TextInput
              id="pan"
              placeholder="e.g. ABCPD1234F"
              maxLength={10}
              autoComplete="off"
              error={errors.pan?.message}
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

      <Field
        label="Co-applicant monthly income"
        htmlFor="income"
        required
        helper="In rupees, at least Rs 10,000. It counts towards the EMI rule with your income."
        error={errors.income?.message}
      >
        <TextInput
          id="income"
          type="number"
          inputMode="numeric"
          placeholder="e.g. 40000"
          min={1}
          error={errors.income?.message}
          {...register('income', { setValueAs: emptyToUndefined })}
        />
      </Field>

      <div className="mb-6">
        <label className="flex cursor-pointer items-start gap-2 text-base text-gray-800">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 shrink-0 accent-primary"
            {...register('consent')}
          />
          <span>
            The co-applicant consents to this application and to LendSwift
            checking their credit history.
          </span>
        </label>
        {errors.consent ? (
          <p role="alert" className="mt-1.5 flex items-start gap-1.5 text-[13px] text-error-dark">
            <span aria-hidden="true">⚠</span>
            <span>{errors.consent.message}</span>
          </p>
        ) : null}
      </div>

      <div className="mb-6">
        <span className="mb-1.5 block text-sm font-medium text-gray-800">
          Co-applicant signature
          <span className="ml-0.5 text-error-dark" aria-hidden="true">
            *
          </span>
        </span>
        <input type="hidden" {...register('signature')} />
        <SignaturePad
          id="coApplicantSignature"
          value={signatureValue}
          onChange={(dataUrl) =>
            setValue('signature', dataUrl, { shouldValidate: true })
          }
          error={errors.signature?.message}
        />
      </div>
    </div>
  );
});

export default Step6CoApplicant;
