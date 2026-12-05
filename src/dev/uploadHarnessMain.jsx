/**
 * Dev-only harness for the DocumentUploader, so Cypress can exercise
 * uploads before Step 7 lands (Days 9-11). Served by the Vite dev
 * server at /dev-uploads.html; it is NOT an entry point of the
 * production build, so it never ships. Remove this file and
 * dev-uploads.html when Step 7 wires the real uploader into the
 * wizard.
 */

import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../index.css';
import DocumentUploader from '../components/forms/DocumentUploader.jsx';

export function Harness() {
  const [photoFiles, setPhotoFiles] = useState([]);
  const [panFiles, setPanFiles] = useState([]);
  const [slipFiles, setSlipFiles] = useState([]);
  return (
    <main className="mx-auto max-w-[720px] px-4 py-8">
      <h1 className="mb-6 text-xl font-semibold">Upload harness (dev only)</h1>
      <DocumentUploader docType="photo" files={photoFiles} onChange={setPhotoFiles} />
      <DocumentUploader docType="panCopy" files={panFiles} onChange={setPanFiles} />
      <DocumentUploader docType="salarySlips" files={slipFiles} onChange={setSlipFiles} />
    </main>
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Harness />
  </StrictMode>,
);
