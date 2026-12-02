/**
 * Live loan summary card (Step 1, reused on Step 8).
 * Same numbers everywhere: amount, tenure, indicative rate, EMI,
 * total cost and processing fee, updating as the user types.
 */

import { formatINR, formatINRWithPaise, loanSummary } from '../../utils/money.js';

export default function LoanSummary({ loanType, amount, tenureMonths }) {
  const numericAmount = Number(amount);
  const numericTenure = Number(tenureMonths);
  const complete =
    loanType && numericAmount > 0 && numericTenure > 0 && !Number.isNaN(numericAmount);
  const summary = complete
    ? loanSummary(loanType, numericAmount, numericTenure)
    : null;

  return (
    <aside
      aria-label="Loan summary"
      className="rounded-lg border border-gray-200 bg-white p-6"
    >
      <h2 className="text-lg font-semibold text-primary">Your loan summary</h2>
      {summary ? (
        <dl className="mt-4 space-y-3 text-base">
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">Loan amount</dt>
            <dd className="font-medium text-gray-800">{formatINR(numericAmount)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">Tenure</dt>
            <dd className="font-medium text-gray-800">{numericTenure} months</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">Indicative rate</dt>
            <dd className="font-medium text-gray-800">{summary.rate}% p.a.</dd>
          </div>
          <div className="flex justify-between gap-4 border-t border-gray-200 pt-3">
            <dt className="text-gray-500">Monthly EMI</dt>
            <dd className="text-lg font-semibold text-primary">
              {formatINRWithPaise(summary.emi)}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">Total interest</dt>
            <dd className="font-medium text-gray-800">
              {formatINRWithPaise(summary.totalCost)}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-gray-500">Processing fee</dt>
            <dd className="font-medium text-gray-800">
              {formatINR(summary.processingFee)}
            </dd>
          </div>
        </dl>
      ) : (
        <p className="mt-4 text-base text-gray-500">
          Choose a loan type, amount and tenure to see your EMI and fees here.
        </p>
      )}
      <p className="mt-4 text-[13px] text-gray-500">
        Indicative only. The final rate and EMI are confirmed after verification.
      </p>
    </aside>
  );
}
