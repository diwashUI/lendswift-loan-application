/**
 * ResumeModal: offered on load when a saved draft under 72 hours old
 * exists. The brief's exact wording: "You have a saved application
 * for [Loan Type]. Resume or Start Fresh?"
 */

import { LOAN_TYPES } from '../../constants/loan.js';
import Button from '../ui/Button.jsx';

function savedTimeLabel(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function ResumeModal({ draft, onResume, onStartFresh }) {
  if (!draft) return null;
  const loanLabel = LOAN_TYPES[draft.loanType]?.label ?? draft.loanType;
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-gray-900/50 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="resume-title"
    >
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-lg">
        <h2 id="resume-title" className="text-xl font-semibold text-primary">
          Welcome back
        </h2>
        <p className="mt-2 text-base text-gray-700">
          You have a saved application for {loanLabel}, last saved{' '}
          {savedTimeLabel(draft.updatedAt)}.
        </p>
        <p className="mt-1 text-base text-gray-700">
          Resume or start fresh?
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onStartFresh}>
            Start fresh
          </Button>
          <Button variant="primary" onClick={onResume} autoFocus>
            Resume application
          </Button>
        </div>
      </div>
    </div>
  );
}
