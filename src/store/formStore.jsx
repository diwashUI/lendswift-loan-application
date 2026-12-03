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
    case 'restore-draft':
      return {
        ...state,
        values: action.draft.steps,
        currentStep: action.draft.currentStep,
        maxReached: action.draft.currentStep,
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
