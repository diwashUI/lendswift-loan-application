/**
 * Radio group: a vertical list, or selectable cards (Loan Type on Step 1).
 * Arrow-key navigation comes free from the native radio behaviour.
 */

export default function RadioGroup({
  name,
  legend,
  options,
  value,
  onChange,
  error,
  variant = 'list',
  required,
}) {
  return (
    <fieldset className="mb-6">
      <legend className="mb-1.5 block text-sm font-medium text-gray-800">
        {legend}
        {required ? (
          <span className="ml-0.5 text-error-dark" aria-hidden="true">
            *
          </span>
        ) : null}
      </legend>
      <div className={variant === 'card' ? 'grid gap-3 sm:grid-cols-3' : 'space-y-2'}>
        {options.map((option) => {
          const checked = value === option.value;
          const inputId = `${name}-${option.value}`;
          return (
            <label
              key={option.value}
              htmlFor={inputId}
              className={`flex cursor-pointer items-start gap-3 rounded-md border px-3 py-3 text-base ${
                checked
                  ? 'border-primary bg-primary/5 ring-1 ring-primary'
                  : 'border-gray-300 bg-white hover:border-primary-light'
              }`}
            >
              <input
                id={inputId}
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                className="mt-1 h-5 w-5 shrink-0 accent-primary"
              />
              <span>
                <span className="block font-medium text-gray-800">{option.label}</span>
                {option.description ? (
                  <span className="mt-0.5 block text-sm text-gray-500">
                    {option.description}
                  </span>
                ) : null}
                {option.meta ? (
                  <span className="mt-0.5 block text-sm font-medium text-primary">
                    {option.meta}
                  </span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 flex items-start gap-1.5 text-[13px] text-error-dark">
          <span aria-hidden="true">⚠</span>
          <span>{error}</span>
        </p>
      ) : null}
    </fieldset>
  );
}
