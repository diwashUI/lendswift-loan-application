/**
 * Metadata for the 8 wizard steps: id, title and the one-line
 * description shown under the step heading (from docs/ui-ux-design.md).
 * The wizard renders only the steps whose component exists so far;
 * this list grows to all 8 as the steps are built (Days 4, 9-11).
 */

export const STEP_METADATA = [
  {
    id: 'step1',
    title: 'Loan Selection',
    description: 'Choose your loan type, amount and tenure.',
  },
  {
    id: 'step2',
    title: 'Personal Info',
    description: 'Tell us about yourself.',
  },
  {
    id: 'step3',
    title: 'KYC & Verification',
    description: 'Verify your identity documents.',
  },
  {
    id: 'step4',
    title: 'Address',
    description: 'Where do you currently live?',
  },
  {
    id: 'step5',
    title: 'Employment & Income',
    description: 'Tell us about your work and income.',
  },
  {
    id: 'step6',
    title: 'Co-Applicant',
    description: 'Details of the person applying with you.',
  },
  {
    id: 'step7',
    title: 'Documents',
    description: 'Upload the documents we need.',
  },
  {
    id: 'step8',
    title: 'Review & Consent',
    description: 'Check everything, then submit.',
  },
];

export function stepTitle(stepId) {
  return STEP_METADATA.find((step) => step.id === stepId)?.title ?? stepId;
}
