/**
 * Conditional rules engine (pure functions, from the brief).
 * The wizard asks these to decide which steps exist and what to show.
 * Only the Step 6 rule is needed on Day 4; the rest arrive with the
 * steps they govern (Days 9-11).
 */

/**
 * Step 6 (Co-Applicant) is required when:
 * - Personal loan over Rs 5,00,000 (exactly 5,00,000 does NOT trigger),
 * - any Home loan,
 * - Business loan over Rs 20,00,000.
 */
export function isCoApplicantRequired(step1Values) {
  if (!step1Values) return false;
  const { loanType, loanAmount } = step1Values;
  const amount = Number(loanAmount);
  if (!loanType || !amount) return false;
  if (loanType === 'home') return true;
  if (loanType === 'personal') return amount > 500000;
  if (loanType === 'business') return amount > 2000000;
  return false;
}

/**
 * Step ids in order, with Step 6 inserted only when it applies.
 * `implementedIds` is the set of steps built so far; the wizard shows
 * only those, so the indicator never shows a phantom step.
 */
export function visibleStepIds(step1Values, implementedIds) {
  const order = [
    'step1',
    'step2',
    'step3',
    'step4',
    'step5',
    'step6',
    'step7',
    'step8',
  ];
  return order.filter((id) => {
    if (!implementedIds.includes(id)) return false;
    if (id === 'step6') return isCoApplicantRequired(step1Values);
    return true;
  });
}

/**
 * Passport is only asked for a Home Loan over Rs 50,00,000
 * (Step 3 conditional rule from the brief).
 */
export function isPassportRequired(step1Values) {
  return (
    step1Values?.loanType === 'home' && Number(step1Values?.loanAmount) > 5000000
  );
}
