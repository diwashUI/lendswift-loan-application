/**
 * Small display formatters shared by the UI.
 */

/** Human-readable file size: 182400 -> "178 KB", 3250586 -> "3.1 MB". */
export function formatFileSize(bytes) {
  const size = Number(bytes) || 0;
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * The permanent address copied from the current one, one line:
 * "House no. 12, Sunrise Marg, Near the hall, New Delhi, Delhi 110001".
 * Step 4 uses this when same-as-permanent is ticked.
 */
export function composeAddress(values) {
  const parts = [values.addressLine1];
  if (values.addressLine2?.trim()) parts.push(values.addressLine2.trim());
  parts.push(`${values.city}, ${values.state} ${values.pin}`);
  return parts.join(', ');
}

/**
 * Empty number inputs become undefined, never NaN, so a Zod
 * optional number stays optional. Used as a React Hook Form
 * `setValueAs` for optional number fields (Steps 4-5).
 */
export function emptyToUndefined(value) {
  return value === '' || value == null ? undefined : Number(value);
}
