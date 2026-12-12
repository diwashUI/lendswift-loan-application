import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isValidPAN, isValidMobile, maskAadhaar } from '../../src/utils/validators.js';
import { isCoApplicantRequired } from '../../src/utils/conditionalRules.js';

test('PAN needs a P or C as the fourth character', () => {
  assert.equal(isValidPAN('ABCPD1234F'), true);
  assert.equal(isValidPAN('ABCXD1234F'), false);
});
test('mobile must be 10 digits starting 6-9', () => {
  assert.equal(isValidMobile('9876543210'), true);
  assert.equal(isValidMobile('5876543210'), false);
});
test('Aadhaar is masked to the last 4 digits', () => {
  assert.equal(maskAadhaar('123456780124'), '•••• •••• 0124');
});
test('co-applicant thresholds: exactly at the limit does not trigger', () => {
  assert.equal(isCoApplicantRequired({ loanType: 'personal', loanAmount: 500000 }), false);
  assert.equal(isCoApplicantRequired({ loanType: 'personal', loanAmount: 500001 }), true);
  assert.equal(isCoApplicantRequired({ loanType: 'home', loanAmount: 100000 }), true);
  assert.equal(isCoApplicantRequired({ loanType: 'business', loanAmount: 2000000 }), false);
  assert.equal(isCoApplicantRequired({ loanType: 'business', loanAmount: 2000001 }), true);
});
