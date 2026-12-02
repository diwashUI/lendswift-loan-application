/**
 * The wizard shell: step indicator, the current step (lazy-loaded),
 * and Back / Continue navigation.
 *
 * Each step validates only itself on Continue. Back never validates
 * and never loses data: the step's current values are saved to the
 * store first. Steps are lazy-loaded so the first bundle stays small.
 * Only steps with a built component are shown, so the indicator never
 * shows a phantom step; Steps 3-8 join the list as they are built.
 */

import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { STEP_METADATA } from '../../constants/steps.js';
import { visibleStepIds } from '../../utils/conditionalRules.js';
import { useFormStore } from '../../store/useFormStore.js';
import { STEP_DEFAULTS } from '../../store/stepDefaults.js';
import StepIndicator from './StepIndicator.jsx';
import Button from '../ui/Button.jsx';

const STEP_COMPONENTS = {
  step1: {
    component: lazy(() => import('../forms/Step1LoanType.jsx')),
    wide: true,
  },
  step2: {
    component: lazy(() => import('../forms/Step2PersonalInfo.jsx')),
    wide: false,
  },
};

const IMPLEMENTED_IDS = Object.keys(STEP_COMPONENTS);

/** Saved values for a step, or its empty defaults when untouched. */
function stepValues(state, stepId) {
  return state.values[stepId] ?? STEP_DEFAULTS[stepId] ?? {};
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
  const [showBuiltSoFar, setShowBuiltSoFar] = useState(false);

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
    setShowBuiltSoFar(false);
    dispatch({ type: 'go-to-step', index });
  }

  async function handleContinue() {
    if (!stepRef.current) return;
    const ok = await stepRef.current.submit?.();
    if (!ok) return;
    if (isLastBuilt) {
      setShowBuiltSoFar(true);
      return;
    }
    setShowBuiltSoFar(false);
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

  return (
    <div>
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
            onValid={handleValid}
          />
        </Suspense>
      </div>

      {showBuiltSoFar ? (
        <p role="status" className="mt-6 rounded-md border border-primary/30 bg-primary/5 px-4 py-3 text-base text-gray-800">
          Saved. Your answers so far are kept, and the next step will appear
          here once it is built.
        </p>
      ) : null}

      <div className="mt-12 flex items-center justify-between gap-4">
        <Button variant="secondary" onClick={handleBack} disabled={isFirst || !stepReady}>
          Back
        </Button>
        <Button variant="primary" onClick={handleContinue} disabled={!stepReady}>
          Continue
        </Button>
      </div>
    </div>
  );
}
