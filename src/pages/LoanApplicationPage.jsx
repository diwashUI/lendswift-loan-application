/**
 * The loan application page: the form store wrapped around the wizard.
 */

import { FormProvider } from '../store/formStore.jsx';
import Wizard from '../components/wizard/Wizard.jsx';

export default function LoanApplicationPage() {
  return (
    <FormProvider>
      <Wizard />
    </FormProvider>
  );
}
