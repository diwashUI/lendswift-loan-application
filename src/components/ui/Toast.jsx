/**
 * Toast: a small status message at the bottom of the screen.
 * Used for the auto-save confirmation ("Draft saved at 10:32 AM") and
 * for the storage-full warning. Auto-dismiss is the parent's job.
 * Warning copy is dark text on a pale amber background: the brief's
 * amber (#F39C12) is 2.2:1 on white and fails AA for text.
 */

export default function Toast({ message, kind = 'saved' }) {
  if (!message) return null;
  const styles =
    kind === 'warning'
      ? 'border-amber-600/40 bg-amber-50 text-gray-900'
      : 'border-accent/40 bg-green-50 text-gray-900';
  return (
    <p
      role="status"
      className={`fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-md border px-4 py-2 text-sm shadow-md ${styles}`}
    >
      {message}
    </p>
  );
}
