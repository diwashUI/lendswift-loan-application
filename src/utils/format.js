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
