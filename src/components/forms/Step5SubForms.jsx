/**
 * The two loan-type sub-forms of Step 5, kept apart so the step
 * component stays under the brief's 500-line commit rule.
 *
 * PropertyDetails (Home Loan) and BusinessInformation (Business
 * Loan) are plain field groups: `register` and `errors` come from
 * the step's form, and the step decides when each box shows.
 */

import Field from '../ui/Field.jsx';
import TextInput from '../ui/TextInput.jsx';
import Select from '../ui/Select.jsx';
import {
  INDUSTRIES,
  PROPERTY_TYPES,
  PROPERTY_TYPE_LABELS,
} from '../../constants/employment.js';
import { emptyToUndefined } from '../../utils/format.js';

export function PropertyDetails({ register, errors }) {
  return (
    <div className="mb-6 rounded-md border border-gray-200 bg-gray-50 p-4">
      <p className="mb-4 text-base font-medium text-gray-800">
        Property details
      </p>
      <Field
        label="Property type"
        htmlFor="propertyType"
        required
        error={errors.propertyType?.message}
      >
        <Select
          id="propertyType"
          error={errors.propertyType?.message}
          {...register('propertyType')}
        >
          <option value="">Select property type</option>
          {PROPERTY_TYPES.map((type) => (
            <option key={type} value={type}>
              {PROPERTY_TYPE_LABELS[type]}
            </option>
          ))}
        </Select>
      </Field>

      <Field
        label="Property value"
        htmlFor="propertyValue"
        required
        helper="In rupees."
        error={errors.propertyValue?.message}
      >
        <TextInput
          id="propertyValue"
          type="number"
          inputMode="numeric"
          placeholder="e.g. 7500000"
          min={1}
          error={errors.propertyValue?.message}
          {...register('propertyValue', { setValueAs: emptyToUndefined })}
        />
      </Field>

      <Field
        label="Property address"
        htmlFor="propertyAddress"
        required
        error={errors.propertyAddress?.message}
      >
        <TextInput
          id="propertyAddress"
          placeholder="e.g. Plot 7, Sunrise Enclave, Bhaktapur"
          error={errors.propertyAddress?.message}
          {...register('propertyAddress')}
        />
      </Field>
    </div>
  );
}

export function BusinessInformation({ register, errors }) {
  return (
    <div className="mb-6 rounded-md border border-gray-200 bg-gray-50 p-4">
      <p className="mb-4 text-base font-medium text-gray-800">
        Business information
      </p>
      <Field
        label="Industry"
        htmlFor="industry"
        required
        error={errors.industry?.message}
      >
        <Select
          id="industry"
          error={errors.industry?.message}
          {...register('industry')}
        >
          <option value="">Select industry</option>
          {INDUSTRIES.map((industry) => (
            <option key={industry} value={industry}>
              {industry}
            </option>
          ))}
        </Select>
      </Field>

      <Field
        label="Number of employees"
        htmlFor="numberOfEmployees"
        required
        helper="0 to 100,000."
        error={errors.numberOfEmployees?.message}
      >
        <TextInput
          id="numberOfEmployees"
          type="number"
          inputMode="numeric"
          placeholder="e.g. 12"
          min={0}
          max={100000}
          error={errors.numberOfEmployees?.message}
          {...register('numberOfEmployees', { setValueAs: emptyToUndefined })}
        />
      </Field>
    </div>
  );
}
