/**
 * VerificationBadge: the brief's "1.5s spinner, green Verified badge".
 *
 * Renders nothing while idle (or when the number was malformed; the
 * field's own error covers that). While the simulated check runs it
 * shows a spinner with "Verifying..."; once verified, a green badge
 * with the masked number, so the user can see exactly what passed.
 * aria-live announces the change to screen readers.
 */

export default function VerificationBadge({ status, maskedValue }) {
  if (status === 'idle' || status === 'invalid') return null;
  return (
    <p aria-live="polite" className="mt-1.5 flex items-center gap-1.5 text-[13px]">
      {status === 'checking' ? (
        <>
          <span
            className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary-light border-t-transparent"
            aria-hidden="true"
          />
          <span className="text-gray-600">Verifying...</span>
        </>
      ) : (
        <>
          <span
            className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-white"
            aria-hidden="true"
          >
            ✓
          </span>
          <span className="font-medium text-accent-dark">
            Verified{maskedValue ? ` ${maskedValue}` : ''}
          </span>
        </>
      )}
    </p>
  );
}
