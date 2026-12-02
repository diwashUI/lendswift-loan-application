/**
 * Field wrapper: visible label, the input, helper text and the error.
 * The error uses the dark error red (#C0392B, 5.4:1 on white) because
 * the brief's bright red fails AA for small text (see docs/ui-ux-design.md).
 */

export default function Field({ label, htmlFor, required, helper, error, children }) {
  const hintId = helper || error ? `${htmlFor}-hint` : undefined;
  return (
    <div className="mb-6">
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-sm font-medium text-gray-800"
      >
        {label}
        {required ? (
          <span className="ml-0.5 text-error-dark" aria-hidden="true">
            *
          </span>
        ) : (
          <span className="ml-1 font-normal text-gray-500">(optional)</span>
        )}
      </label>
      {children}
      {error ? (
        <p id={hintId} role="alert" className="mt-1.5 flex items-start gap-1.5 text-[13px] text-error-dark">
          <span aria-hidden="true">⚠</span>
          <span>{error}</span>
        </p>
      ) : helper ? (
        <p id={hintId} className="mt-1.5 text-[13px] text-gray-500">
          {helper}
        </p>
      ) : null}
    </div>
  );
}
