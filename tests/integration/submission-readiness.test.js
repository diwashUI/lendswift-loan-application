import { test } from 'node:test';
import assert from 'node:assert/strict';
import { requiredDocumentTypes, emiOverIncomeLimit } from '../../src/services/submission.js';

test('salaried Personal applicant needs salary slips, not ITR', () => {
  const docs = requiredDocumentTypes({ step1: { loanType: 'personal' }, step5: { employmentType: 'salaried' }, step3: {} });
  assert.ok(docs.includes('salarySlips'));
  assert.ok(!docs.includes('itr'));
});
test('verified PAN makes the PAN copy optional', () => {
  const docs = requiredDocumentTypes({ step1: { loanType: 'personal' }, step5: { employmentType: 'salaried' }, step3: { panVerified: true } });
  assert.ok(!docs.includes('panCopy'));
});
test('EMI over 50% of income is flagged', () => {
  const base = { step1: { loanType: 'personal', loanAmount: 500000, loanTenure: 36 } };
  assert.equal(emiOverIncomeLimit({ ...base, step5: { monthlySalary: 20000 } }), true);
  assert.equal(emiOverIncomeLimit({ ...base, step5: { monthlySalary: 60000 } }), false);
});
