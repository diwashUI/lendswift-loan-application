/**
 * DocumentUploader: one upload card for a Step 7 document type.
 *
 * Drag-and-drop plus Browse (React Dropzone), a simulated progress
 * bar, image thumbnails, a PDF badge plus filename for PDFs, the
 * original and compressed sizes when an image was compressed, a
 * remove button per file, and at most 3 files per type.
 *
 * Validation runs in one place only, the upload service: the dropzone
 * accepts every file and the service rejects the wrong type, an
 * oversize file, or a fourth file, so the picker never filters and
 * the error message never disagrees with the rule. Step 7 (Days 9-11)
 * owns the `files` array per type and passes it in; this card only
 * reports the new array through `onChange`.
 */

import { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { DOCUMENT_TYPES, MAX_FILES_PER_TYPE } from '../../constants/documents.js';
import { formatFileSize } from '../../utils/format.js';
import { useDocumentUpload } from '../../hooks/useDocumentUpload.js';

export default function DocumentUploader({ docType, files, onChange }) {
  const type = DOCUMENT_TYPES[docType];
  const { status, progress, error, upload, clearError } = useDocumentUpload(docType);
  const busy = status === 'compressing' || status === 'uploading';

  const onDrop = useCallback(
    async (acceptedFiles) => {
      clearError();
      let added = [];
      for (const file of acceptedFiles) {
        const entry = await upload(file, files.length + added.length);
        if (entry) added.push(entry);
        else break;
      }
      if (added.length > 0) onChange([...files, ...added]);
    },
    [clearError, upload, files, onChange],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: true,
    disabled: busy,
  });

  const removeFile = (id) => {
    onChange(files.filter((entry) => entry.id !== id));
  };

  const statusText =
    files.length === 0
      ? 'Not uploaded'
      : `Uploaded · ${files.length} file${files.length === 1 ? '' : 's'}`;

  return (
    <section
      data-testid={`uploader-${docType}`}
      aria-label={`${type.label} upload`}
      className="mb-6 rounded-lg border border-gray-200 bg-white p-4"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-semibold text-gray-800">
          {type.label}
          {type.hint ? <span className="ml-2 text-sm font-normal text-gray-500">{type.hint}</span> : null}
        </h3>
        <p className="text-[13px] text-gray-500">{statusText}</p>
      </div>
      <p className="mt-1 text-[13px] text-gray-500">
        {type.appliesTo} · {type.formats.join(', ')} · up to {formatFileSize(type.maxSizeBytes)} · max{' '}
        {MAX_FILES_PER_TYPE} files
      </p>

      <div
        {...getRootProps()}
        data-testid={`uploader-${docType}-dropzone`}
        className={`mt-3 rounded-md border-2 border-dashed px-4 py-6 text-center ${
          isDragActive
            ? 'border-primary bg-blue-50'
            : busy
              ? 'border-gray-200 bg-gray-50'
              : 'border-gray-300 bg-white'
        }`}
      >
        <input {...getInputProps()} aria-label={`Upload ${type.label}`} />
        <p className="text-sm text-gray-700">
          {isDragActive ? 'Drop the files here' : 'Drag files here, or'}{' '}
          <span className="font-medium text-primary underline">Browse</span>
        </p>
        <p className="mt-1 text-[13px] text-gray-500">
          {type.formats.join(', ')} files up to {formatFileSize(type.maxSizeBytes)} each
        </p>
      </div>

      {busy ? (
        <div className="mt-3" role="status">
          <p className="text-sm text-gray-700">
            {status === 'compressing' ? 'Compressing image…' : `Uploading… ${progress}%`}
          </p>
          <div
            role="progressbar"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`Uploading ${type.label}`}
            className="mt-1.5 h-2 overflow-hidden rounded-full bg-gray-200"
          >
            <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="mt-3 flex items-start gap-1.5 text-[13px] text-error-dark">
          <span aria-hidden="true">⚠</span>
          <span>{error}</span>
        </p>
      ) : null}

      {files.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {files.map((entry) => (
            <li
              key={entry.id}
              className="flex items-center gap-3 rounded-md border border-gray-200 px-3 py-2"
            >
              {entry.type.startsWith('image/') ? (
                <img
                  src={entry.data}
                  alt={entry.name}
                  className="h-12 w-12 shrink-0 rounded object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-red-50 text-xs font-bold text-error-dark"
                >
                  PDF
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-gray-800">{entry.name}</p>
                <p className="text-[13px] text-gray-500">
                  {entry.compressedSize != null
                    ? `Compressed from ${formatFileSize(entry.size)} to ${formatFileSize(entry.compressedSize)}`
                    : formatFileSize(entry.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeFile(entry.id)}
                aria-label={`Remove ${entry.name}`}
                className="shrink-0 rounded px-2 py-1 text-[13px] font-medium text-error-dark hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-error"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
