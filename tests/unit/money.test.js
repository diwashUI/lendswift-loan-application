import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateEMI, calculateProcessingFee, formatINR, loanSummary } from '../../src/utils/money.js';

test('EMI matches the brief example: 5L at 10.5% for 36 months', () => {
  assert.equal(Math.round(calculateEMI(500000, 10.5, 36)), 16251);
});
test('processing fee is 1% with min 2000 and max 25000', () => {
  assert.equal(calculateProcessingFee(500000), 5000);
  assert.equal(calculateProcessingFee(100000), 2000);
  assert.equal(calculateProcessingFee(10000000), 25000);
});
test('Indian number formatting', () => {
  assert.equal(formatINR(1050000), 'Rs 10,50,000');
});
test('loan summary uses the Personal rate', () => {
  const s = loanSummary('personal', 500000, 36);
  assert.equal(s.rate, 10.5);
  assert.equal(Math.round(s.emi), 16251);
});
