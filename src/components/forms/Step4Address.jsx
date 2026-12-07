/**
 * Step 4 — Address.
 *
 * Current address, PIN-triggered City/State lookup (from the built-in
 * sample in constants/address.js), residence type, years at the
 * address, and the permanent address. A PIN in the sample fills City
 * and State at once; a PIN outside it leaves them for the applicant
 * to type, with a note saying so. If the applicant edits the State
 * away from the one the PIN maps to, a warning shows but does not
 * block continuing. Rent Amount appears only when Rented. Under 1
 * year at the address asks for the previous address. Same-as-permanent
 * hides the permanent address and copies the current one on submit.
 */

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { step4Schema } from '../../schemas/step4Schema.js';
import { INDIAN_STATES, lookupPin } from '../../constants/address.js';
import { useFocusFirstField } from '../../hooks/useFocusFirstField.js';
import Field from '../ui/Field.jsx';
import TextInput from '../ui/TextInput.jsx';
import Select from '../ui/Select.jsx';
import RadioGroup from '../ui/RadioGroup.jsx';

/** The permanent address copied from the current one, one line. */
export function composeAddress(values) {
  const parts = [values.addressLine1];
  if (values.addressLine2?.trim()) parts.push(values.addressLine2.trim());
  parts.push(`${values.city}, ${values.state} ${values.pin}`);
  return parts.join(', ');
}

const Step4Address = forwardRef(function Step4Address(
  { defaultValues, onValid },
  ref,
) {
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
    resolver: zodResolver(step4Schema),
    defaultValues,
    mode: 'onBlur',
  });

  const containerRef = useFocusFirstField();
  const pin = watch('pin');
  const state = watch('state');
  const residenceType = watch('residenceType');
  const yearsAtAddress = watch('yearsAtAddress');
  const sameAsPermanent = watch('sameAsPermanent');
  // null: no lookup yet; object: PIN found; 'unknown': PIN not in the sample.
  const [pinResult, setPinResult] = useState(null);
  const lastLookedUpPinRef = useRef('');

  // A complete 6-digit PIN runs the lookup once per PIN value.
  // Shortening the PIN resets it, so re-typing the same PIN looks
  // it up again instead of trusting a stale result.
  useEffect(() => {
    if (!pin || pin.length < 6) {
      lastLookedUpPinRef.current = '';
      setPinResult(null);
      return;
    }
    if (pin === lastLookedUpPinRef.current) return;
    lastLookedUpPinRef.current = pin;
    const found = lookupPin(pin);
    setPinResult(found ?? 'unknown');
    if (found) {
      setValue('city', found.city, { shouldValidate: true });
      setValue('state', found.state, { shouldValidate: true });
    }
  }, [pin, setValue]);

  useImperativeHandle(
    ref,
    () => ({
      submit: () =>
        new Promise((resolve) => {
          handleSubmit(
            (data) => {
              const out = { ...data };
              if (out.sameAsPermanent) {
                out.permanentAddress = composeAddress(out);
              }
              onValid(out);
              resolve(true);
            },
            () => resolve(false),
          )();
        }),
      getValues,
    }),
    [getValues, handleSubmit, onValid],
  );

  const showPreviousAddress =
    typeof yearsAtAddress === 'number' &&
    !Number.isNaN(yearsAtAddress) &&
    yearsAtAddress < 1;
  const stateMismatch =
    pinResult &&
    pinResult !== 'unknown' &&
    state &&
    state !== pinResult.state;

  return (
    <div ref={containerRef}>
      <Field
        label="Current address line 1"
        htmlFor="addressLine1"
        required
        error={errors.addressLine1?.message}
      >
        <TextInput
          id="addressLine1"
          placeholder="e.g. House no. 12, Sunrise Marg"
          maxLength={100}
          autoComplete="street-address"
          error={errors.addressLine1?.message}
          {...register('addressLine1')}
        />
      </Field>

      <Field
        label="Current address line 2"
        htmlFor="addressLine2"
        error={errors.addressLine2?.message}
      >
        <TextInput
          id="addressLine2"
          placeholder="e.g. Near the community hall"
          maxLength={100}
          error={errors.addressLine2?.message}
          {...register('addressLine2')}
        />
      </Field>

      <div className="grid gap-x-6 sm:grid-cols-3">
        <Field
          label="PIN code"
          htmlFor="pin"
          required
          helper={
            pinResult === 'unknown'
              ? 'This PIN is not in our lookup, please enter your city and state below.'
              : '6 digits. City and state fill in from the PIN.'
          }
          error={errors.pin?.message}
        >
          <Controller
            name="pin"
            control={control}
            render={({ field }) => (
              <TextInput
                id="pin"
                inputMode="numeric"
                placeholder="e.g. 110001"
                maxLength={6}
                autoComplete="postal-code"
                error={errors.pin?.message}
                value={field.value}
                onChange={(event) => {
                  field.onChange(event.target.value.replace(/\D/g, '').slice(0, 6));
                }}
                onBlur={field.onBlur}
              />
            )}
          />
        </Field>

        <Field label="City" htmlFor="city" required error={errors.city?.message}>
          <TextInput
            id="city"
            placeholder="e.g. New Delhi"
            autoComplete="address-level2"
            error={errors.city?.message}
            {...register('city')}
          />
        </Field>

        <Field label="State" htmlFor="state" required error={errors.state?.message}>
          <Select id="state" error={errors.state?.message} {...register('state')}>
            <option value="">Select state</option>
            {INDIAN_STATES.map((indianState) => (
              <option key={indianState} value={indianState}>
                {indianState}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {stateMismatch ? (
        <p role="status" className="mb-6 flex items-start gap-2 rounded-md border border-warning bg-warning/10 px-3 py-2 text-sm text-gray-800">
          <span aria-hidden="true">⚠</span>
          <span>
            The state for PIN {pin} is {pinResult.state}, but you selected{' '}
            {state}. Please check the PIN or the state.
          </span>
        </p>
      ) : null}

      <RadioGroup
        name="residenceType"
        legend="Residence type"
        required
        value={residenceType}
        onChange={(value) => {
          setValue('residenceType', value, { shouldValidate: true });
          if (value !== 'rented') {
            setValue('rentAmount', undefined);
            clearErrors('rentAmount');
          }
        }}
        error={errors.residenceType?.message}
        options={[
          { value: 'owned', label: 'Owned' },
          { value: 'rented', label: 'Rented' },
          { value: 'family', label: 'Family Owned' },
        ]}
      />

      {residenceType === 'rented' ? (
        <Field
          label="Monthly rent amount"
          htmlFor="rentAmount"
          required
          helper="In rupees."
          error={errors.rentAmount?.message}
        >
          <TextInput
            id="rentAmount"
            type="number"
            inputMode="numeric"
            placeholder="e.g. 15000"
            min={1}
            error={errors.rentAmount?.message}
            {...register('rentAmount', {
              setValueAs: (value) =>
                value === '' || value == null ? undefined : Number(value),
            })}
          />
        </Field>
      ) : null}

      <Field
        label="Years at current address"
        htmlFor="yearsAtAddress"
        required
        helper="0 to 50 years."
        error={errors.yearsAtAddress?.message}
      >
        <TextInput
          id="yearsAtAddress"
          type="number"
          inputMode="numeric"
          placeholder="e.g. 3"
          min={0}
          max={50}
          error={errors.yearsAtAddress?.message}
          {...register('yearsAtAddress', { valueAsNumber: true })}
        />
      </Field>

      {showPreviousAddress ? (
        <div className="mb-6 rounded-md border border-gray-200 bg-gray-50 p-4">
          <p className="mb-4 text-base font-medium text-gray-800">
            Previous address
          </p>
          <Field
            label="Previous address line 1"
            htmlFor="previousAddressLine1"
            required
            helper="You have lived at your current address for under a year."
            error={errors.previousAddressLine1?.message}
          >
            <TextInput
              id="previousAddressLine1"
              placeholder="e.g. Flat 4, Green Apartments"
              maxLength={100}
              error={errors.previousAddressLine1?.message}
              {...register('previousAddressLine1')}
            />
          </Field>
          <Field
            label="Previous PIN code"
            htmlFor="previousPin"
            error={errors.previousPin?.message}
          >
            <Controller
              name="previousPin"
              control={control}
              render={({ field }) => (
                <TextInput
                  id="previousPin"
                  inputMode="numeric"
                  placeholder="e.g. 400001"
                  maxLength={6}
                  error={errors.previousPin?.message}
                  value={field.value}
                  onChange={(event) => {
                    field.onChange(event.target.value.replace(/\D/g, '').slice(0, 6));
                  }}
                  onBlur={field.onBlur}
                />
              )}
            />
          </Field>
        </div>
      ) : null}

      <div className="mb-6">
        <label className="flex cursor-pointer items-start gap-2 text-base text-gray-800">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 shrink-0 accent-primary"
            {...register('sameAsPermanent')}
          />
          <span>Permanent address is the same as my current address</span>
        </label>
      </div>

      {sameAsPermanent ? null : (
        <Field
          label="Permanent address"
          htmlFor="permanentAddress"
          required
          error={errors.permanentAddress?.message}
        >
          <textarea
            id="permanentAddress"
            rows={3}
            placeholder="e.g. House no. 8, Lakeside Road, Pokhara"
            aria-invalid={Boolean(errors.permanentAddress)}
            aria-describedby={
              errors.permanentAddress ? 'permanentAddress-hint' : undefined
            }
            className={`w-full rounded-md border bg-white px-3 py-2.5 text-base text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-2 ${
              errors.permanentAddress
                ? 'border-error focus:border-error focus:ring-error-light'
                : 'border-gray-300 focus:border-primary-light focus:ring-primary-light'
            }`}
            {...register('permanentAddress')}
          />
        </Field>
      )}
    </div>
  );
});

export default Step4Address;
