/**
 * The wizard shell: step indicator, the current step (lazy-loaded),
 * and Back / Continue navigation.
 *
 * Each step validates only itself on Continue. Back never validates
 * and never loses data: the step's current values are saved to the
 * store first. Steps are lazy-loaded so the first bundle stays small.
 * All 8 steps are built; the indicator shows Step 6 only when the
 * co-applicant thresholds apply.
 */

import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { STEP_METADATA } from '../../constants/steps.js';
import { visibleStepIds } from '../../utils/conditionalRules.js';
import { useFormStore } from '../../store/useFormStore.js';
import { STEP_DEFAULTS } from '../../store/stepDefaults.js';
import { useAutoSave } from '../../hooks/useAutoSave.js';
import {
  deleteDraft,
  findDrafts,
  loadDraft,
} from '../../services/draftStorage.js';
import StepIndicator from './StepIndicator.jsx';
import ResumeModal from './ResumeModal.jsx';
import Button from '../ui/Button.jsx';
import Toast from '../ui/Toast.jsx';

const STEP_COMPONENTS = {
  step1: {
    component: lazy(() => import('../forms/Step1LoanType.jsx')),
    wide: true,
  },
  step2: {
    component: lazy(() => import('../forms/Step2PersonalInfo.jsx')),
    wide: false,
  },
  step3: {
    component: lazy(() => import('../forms/Step3Kyc.jsx')),
    wide: false,
  },
  step4: {
    component: lazy(() => import('../forms/Step4Address.jsx')),
    wide: false,
  },
  step5: {
    component: lazy(() => import('../forms/Step5Employment.jsx')),
    wide: false,
  },
  step6: {
    component: lazy(() => import('../forms/Step6CoApplicant.jsx')),
    wide: false,
  },
  step7: {
    component: lazy(() => import('../forms/Step7Documents.jsx')),
    wide: false,
  },
  step8: {
    component: lazy(() => import('../forms/Step8Review.jsx')),
    wide: false,
  },
};

const IMPLEMENTED_IDS = Object.keys(STEP_COMPONENTS);

/**
 * Saved values for a step, merged over its empty defaults.
 *
 * The merge matters after a resume: the draft record pads every
 * untouched step with an empty object, so a step the applicant had
 * not reached yet comes back as {} rather than missing. Handing {}
 * to the step form drops the defaults, and fields that are only
 * rendered conditionally (Step 4's previous address, for example)
 * stay undefined and fail validation with no visible error, so
 * Continue silently does nothing. Defaults underneath, saved values
 * on top, keeps every field defined exactly as on a fresh visit.
 */
function stepValues(state, stepId) {
  const defaults = STEP_DEFAULTS[stepId] ?? {};
  const saved = state.values[stepId] ?? {};
  const values = { ...defaults, ...saved };
  // KYC re-verifies the Aadhaar entered in Step 2, so it arrives
  // pre-filled rather than asking the applicant to type the same
  // 12 digits twice. A saved Step 3 keeps its own entry.
  if (stepId === 'step3' && !values.aadhaar && state.values.step2?.aadhaar) {
    values.aadhaar = state.values.step2.aadhaar;
  }
  // The brief defaults the co-applicant's relationship to Spouse
  // when the applicant is Married; a saved Step 6 keeps its own
  // choice, this only fills a fresh one.
  if (
    stepId === 'step6' &&
    !values.relationship &&
    state.values.step2?.maritalStatus === 'married'
  ) {
    values.relationship = 'spouse';
  }
  return values;
}

export default function Wizard() {
  const { state, dispatch } = useFormStore();
  const stepRef = useRef(null);
  // Ready only when the lazy step has mounted and attached its handle.
  // The boolean (not the handle object) lives in state: the step's
  // imperative handle is a new object on some renders, and storing it
  // in state re-rendered the wizard into an update loop. A boolean
  // set to the same value bails out, so the loop cannot happen.
  // Continue stays disabled until the step is ready, so a fast click
  // can never hit a step that has not loaded yet.
  const [stepReady, setStepReady] = useState(false);
  const attachStep = useCallback((handle) => {
    stepRef.current = handle;
    setStepReady(Boolean(handle));
  }, []);
  const [resumeDraft, setResumeDraft] = useState(null);
  const [resumeNotice, setResumeNotice] = useState('');
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  function showToast(message, kind = 'saved', durationMs = 2000) {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ message, kind });
    toastTimerRef.current = window.setTimeout(() => setToast(null), durationMs);
  }

  useEffect(() => () => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
  }, []);

  // On load: offer the most recently saved draft, if one is under 72h old.
  // Expired drafts are purged inside findDrafts before any modal shows.
  useEffect(() => {
    let cancelled = false;
    findDrafts().then(({ drafts }) => {
      if (!cancelled && drafts.length > 0) setResumeDraft(drafts[0]);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleResume() {
    if (!resumeDraft) return;
    const { draft, error } = await loadDraft(resumeDraft.loanType);
    setResumeDraft(null);
    if (draft) {
      dispatch({ type: 'restore-draft', draft });
    } else if (error === 'corrupt') {
      setResumeNotice(
        'Your saved draft could not be read, so a fresh application was started. No data was lost from any submitted application.',
      );
    }
  }

  function handleStartFresh() {
    if (!resumeDraft) return;
    deleteDraft(resumeDraft.loanType);
    setResumeDraft(null);
  }

  const step1Values = state.values.step1 ?? null;
  const visibleIds = visibleStepIds(step1Values, IMPLEMENTED_IDS);
  const steps = visibleIds.map((id) => ({
    ...STEP_METADATA.find((step) => step.id === id),
    ...STEP_COMPONENTS[id],
  }));
  const currentIndex = Math.min(state.currentStep, steps.length - 1);
  const currentStep = steps[currentIndex];
  const StepComponent = currentStep.component;
  const isFirst = currentIndex === 0;
  const isLastBuilt = currentIndex === steps.length - 1;

  // The snapshot auto-save persists: stored values plus the live values
  // of the step on screen, which the store only learns on navigation.
  // Once the application is submitted there is nothing left to save:
  // the draft was cleared by the submission, and saving again would
  // offer a stale resume on the next load.
  const getSnapshot = useCallback(() => {
    if (state.submitted) return null;
    const loanType = state.values.step1?.loanType;
    if (!loanType) return null;
    const liveValues = stepRef.current?.getValues?.();
    const values = { ...state.values };
    if (liveValues) values[currentStep.id] = liveValues;
    return { loanType, currentStep: state.currentStep, values };
  }, [state.values, state.currentStep, state.submitted, currentStep.id]);

  const { saveNow } = useAutoSave({
    getSnapshot,
    onSaved: (savedAt) => {
      const time = new Date(savedAt).toLocaleTimeString('en-IN', {
        hour: 'numeric',
        minute: '2-digit',
      });
      showToast(`Draft saved at ${time}`);
    },
    onError: (error) => {
      if (error === 'quota') {
        showToast(
          'Your draft could not be saved: browser storage is full. Remove a large upload and keep going.',
          'warning',
          6000,
        );
      }
    },
  });

  // Step changes save silently (the 30-second toast is the only one).
  useEffect(() => {
    saveNow({ silent: true });
  }, [state.currentStep, saveNow]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentIndex]);

  function saveCurrentDraft() {
    const values = stepRef.current?.getValues?.();
    if (values) {
      dispatch({ type: 'save-step', stepId: currentStep.id, values });
    }
  }

  function goTo(index) {
    saveCurrentDraft();
    dispatch({ type: 'go-to-step', index });
  }

  async function handleContinue() {
    if (!stepRef.current) return;
    const ok = await stepRef.current.submit?.();
    if (!ok) return;
    if (isLastBuilt) {
      // The last step is Step 8, and its submit already ran the
      // submission service and showed the success panel. Mark the
      // store submitted so auto-save stops; there is no next step
      // and no "built so far" note left to show.
      dispatch({ type: 'submitted' });
      return;
    }
    dispatch({ type: 'go-to-step', index: currentIndex + 1 });
  }

  function handleBack() {
    if (isFirst) return;
    goTo(currentIndex - 1);
  }

  const handleValid = useCallback(
    (data) => {
      dispatch({ type: 'save-step', stepId: currentStep.id, values: data });
    },
    [currentStep.id, dispatch],
  );

  // Step 8's Edit buttons jump back by step id; the wizard resolves
  // the id to its visible index (Step 6 may not exist for this loan).
  function handleEditStep(stepId) {
    const index = visibleIds.indexOf(stepId);
    if (index >= 0) goTo(index);
  }

  return (
    <div>
      <ResumeModal
        draft={resumeDraft}
        onResume={handleResume}
        onStartFresh={handleStartFresh}
      />
      {resumeNotice ? (
        <p role="status" className="mb-6 rounded-md border border-warning/40 bg-amber-50 px-4 py-3 text-base text-gray-800">
          {resumeNotice}
        </p>
      ) : null}

      <StepIndicator
        steps={steps}
        currentIndex={currentIndex}
        maxReached={state.maxReached}
        onSelect={goTo}
      />

      <h1 className="text-2xl font-semibold text-primary">{currentStep.title}</h1>
      <p className="mt-1 text-base text-gray-600">{currentStep.description}</p>

      <div
        className={`step-fade mt-6 rounded-lg border border-gray-200 bg-white p-6 sm:p-8 ${
          currentStep.wide ? '' : 'mx-auto max-w-[720px]'
        }`}
      >
        <Suspense fallback={<p className="text-gray-500">Loading this step…</p>}>
          <StepComponent
            key={currentStep.id}
            ref={attachStep}
            defaultValues={stepValues(state, currentStep.id)}
            step1Values={step1Values}
            allValues={state.values}
            onValid={handleValid}
            onEditStep={handleEditStep}
          />
        </Suspense>
      </div>

      <div className="mt-12 flex items-center justify-between gap-4">
        <Button variant="secondary" onClick={handleBack} disabled={isFirst || !stepReady}>
          Back
        </Button>
        <Button variant="primary" onClick={handleContinue} disabled={!stepReady}>
          {currentStep.id === 'step8' ? 'Submit application' : 'Continue'}
        </Button>
      </div>

      {toast ? <Toast message={toast.message} kind={toast.kind} /> : null}
    </div>
  );
}
