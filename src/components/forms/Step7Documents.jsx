/**
 * Step 7 — Documents & E-Signature.
 *
 * One DocumentUploader card per document type this application
 * needs (from the submission service's mandatory list, which is
 * the brief's Step 7 table read through the applicant's own
 * answers), plus the PAN copy card even when the PAN was verified
 * in Step 3 — then it is labelled optional, per the brief's rule
 * "PAN verified makes PAN copy optional". Every other shown card
 * is mandatory. The e-signature pad is the same SignaturePad Step
 * 6 reuses; its PNG data URL is a normal form field through a
 * hidden registered input, so the Zod schema is the single
 * validation path for the whole step.
 *
 * Which cards show, by loan and employment (the table's
 * appliesTo): PAN copy, Aadhaar front and back, bank statements
 * and photo for everyone; salary slips for Salaried; ITR for
 * Self-Employed and Business Owner; property documents for Home;
 * business registration for Business; GST returns for Business
 * Owner. The upload service owns validation, compression and
 * progress (Day 7); this step only owns which cards exist and
 * whether each one has a file.
 */

import { forwardRef, useImperativeHandle, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { DOCUMENT_TYPE_KEYS } from '../../constants/documents.js';
import { createStep7Schema } from '../../schemas/step7Schema.js';
import { requiredDocumentTypes } from '../../services/submission.js';
import { useFocusFirstField } from '../../hooks/useFocusFirstField.js';
import DocumentUploader from './DocumentUploader.jsx';
import SignaturePad from './SignaturePad.jsx';

const Step7Documents = forwardRef(function Step7Documents(
  { defaultValues, onValid, allValues },
  ref,
) {
  // The mandatory list is the submission service's, so Step 7 and
  // Step 8 can never disagree about which documents are required.
  const requiredTypes = useMemo(
    () => requiredDocumentTypes(allValues ?? {}),
    // allValues is the store snapshot at mount; the step's own
    // edits live in the form, not in it, so it never changes here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const panVerified = Boolean(allValues?.step3?.panVerified);
  // The PAN copy card is always shown (the table lists it for all
  // applicants); when the PAN was verified it is optional, and
  // requiredDocumentTypes already left it out of the mandatory list.
  const visibleTypes = useMemo(() => {
    const shown = new Set([...requiredTypes, 'panCopy']);
    return DOCUMENT_TYPE_KEYS.filter((key) => shown.has(key));
  }, [requiredTypes]);

  const schema = useMemo(
    () => createStep7Schema(requiredTypes),
    [requiredTypes],
  );

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues,
    mode: 'onBlur',
  });

  const containerRef = useFocusFirstField();
  const documents = watch('documents') ?? {};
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
      <p className="mb-6 text-base text-gray-600">
        Upload the documents below. Images are compressed on your device
        before they are saved, and PDFs are kept as they are.
        {panVerified
          ? ' Your PAN was verified in the KYC step, so the PAN copy is optional.'
          : null}
      </p>

      {visibleTypes.map((key) => {
        const isOptional = key === 'panCopy' && panVerified;
        const error = errors.documents?.[key]?.message;
        return (
          <div key={key}>
            <DocumentUploader
              docType={key}
              files={documents[key] ?? []}
              onChange={(entries) =>
                setValue(`documents.${key}`, entries, {
                  shouldValidate: true,
                })
              }
            />
            {isOptional ? (
              <p className="-mt-3 mb-6 text-[13px] text-gray-500">
                Optional: your PAN was already verified.
              </p>
            ) : null}
            {error ? (
              <p role="alert" className="-mt-3 mb-6 flex items-start gap-1.5 text-[13px] text-error-dark">
                <span aria-hidden="true">⚠</span>
                <span>{error}</span>
              </p>
            ) : null}
          </div>
        );
      })}

      <div className="mb-6">
        <span className="mb-1.5 block text-sm font-medium text-gray-800">
          Your signature
          <span className="ml-0.5 text-error-dark" aria-hidden="true">
            *
          </span>
        </span>
        <input type="hidden" {...register('signature')} />
        <SignaturePad
          id="signature"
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

export default Step7Documents;
