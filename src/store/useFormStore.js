import { useContext } from 'react';
import { FormStoreContext } from './formContext.js';

export function useFormStore() {
  const context = useContext(FormStoreContext);
  if (!context) throw new Error('useFormStore must be used inside FormProvider');
  return context;
}
