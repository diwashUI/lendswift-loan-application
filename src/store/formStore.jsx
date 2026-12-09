/**
 * Central form store: the wizard's single source of truth.
 *
 * Each step owns its own React Hook Form while it is on screen; when a
 * step is submitted (or left via Back), its values are saved here keyed
 * by step id. The store also tracks how far the user has reached, so
 * the step indicator can offer completed steps for editing.
 * Auto-save (Days 5-8) will read this state and persist it encrypted.
 */

import { useMemo, useReducer } from 'react';
import { FormStoreContext } from './formContext.js';
import { isCoApplicantRequired } from '../utils/conditionalRules.js';

const initialState = {
  /** Index into the visible-steps list. */
  currentStep: 0,
  /** Furthest visible-step index reached (for clickable history). */
  maxReached: 0,
  /** Saved values per step id, e.g. { step1: {...}, step2: {...} }. */
  values: {},
  /** True once Step 8 has submitted: auto-save stops, so the
   * submitted draft is never written back to LocalStorage. */
  submitted: false,
};

function reducer(state, action) {
  switch (action.type) {
    case 'save-step': {
      const values = { ...state.values, [action.stepId]: action.values };
      // A loan-type or amount change that drops Step 6 must not
      // leave a stale co-applicant in the stored values: the
      // submission payload and the EMI rule read them, and the brief
      // forbids stale leaks. The Step 6 income guard in the
      // submission service already ignores it; this keeps the store
      // honest too.
      if (
        action.stepId === 'step1' &&
        !isCoApplicantRequired(action.values)
      ) {
        delete values.step6;
      }
      return { ...state, values };
    }
    case 'go-to-step':
      return {
        ...state,
        currentStep: action.index,
        maxReached: Math.max(state.maxReached, action.index),
      };
    case 'restore-draft':
      return {
        ...state,
        values: action.draft.steps,
        currentStep: action.draft.currentStep,
        maxReached: action.draft.currentStep,
        submitted: false,
      };
    case 'submitted':
      return { ...state, submitted: true };
    case 'reset':
      return initialState;
    default:
      return state;
  }
}

export function FormProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <FormStoreContext.Provider value={value}>{children}</FormStoreContext.Provider>;
}
