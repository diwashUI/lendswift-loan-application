/**
 * Central form store: the wizard's single source of truth.
 *
 * Each step owns its own React Hook Form while it is on screen; when a
 * step is submitted (or left via Back), its values are saved here keyed
 * by step id. The store also tracks how far the user has reached, so
 * the step indicator can offer completed steps for editing.
 * Auto-save (Days 5-8) will read this state and persist it encrypted.
 */

import { createContext, useContext, useMemo, useReducer } from 'react';
import { step1Defaults } from '../schemas/step1Schema.js';
import { step2Defaults } from '../schemas/step2Schema.js';

export const STEP_DEFAULTS = {
  step1: step1Defaults,
  step2: step2Defaults,
};

const FormStoreContext = createContext(null);

const initialState = {
  /** Index into the visible-steps list. */
  currentStep: 0,
  /** Furthest visible-step index reached (for clickable history). */
  maxReached: 0,
  /** Saved values per step id, e.g. { step1: {...}, step2: {...} }. */
  values: {},
};

function reducer(state, action) {
  switch (action.type) {
    case 'save-step':
      return {
        ...state,
        values: { ...state.values, [action.stepId]: action.values },
      };
    case 'go-to-step':
      return {
        ...state,
        currentStep: action.index,
        maxReached: Math.max(state.maxReached, action.index),
      };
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

export function useFormStore() {
  const context = useContext(FormStoreContext);
  if (!context) throw new Error('useFormStore must be used inside FormProvider');
  return context;
}

/** Saved values for a step, or its empty defaults when untouched. */
export function stepValues(state, stepId) {
  return state.values[stepId] ?? STEP_DEFAULTS[stepId] ?? {};
}
