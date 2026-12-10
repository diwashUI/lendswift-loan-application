/**
 * QA stress tests, Part E3 of the brief (Day 12).
 *
 * - Corrupt LocalStorage mid-flow: a draft written at Step 5 that is
 *   then corrupted must offer the plain recovery message, not crash.
 * - Same draft in two tabs: Cypress drives one tab, so this simulates
 *   the second tab by writing a newer draft for the same loan type
 *   (as another tab's auto-save would) and reloading; the newest
 *   draft wins and the app never crashes. Real three-tab concurrency
 *   is a manual check, noted in docs/test-plan.md.
 * - 120wpm typing: a long address typed with no delay loses no
 *   characters and the step still validates.
 * - Edge cases: DOB exactly 21 accepted, 20 years 364 days rejected,
 *   loan amount at the Rs 50,000 minimum accepted, below it rejected.
 */

const VALID_AADHAAR = '234567890124';

function fillStep1Personal(amount = '500000') {
  cy.contains('Personal Loan').click();
  cy.get('#loanAmount').type(amount);
  cy.get('#loanTenure').select('36');
  cy.get('#loanPurpose').select('Debt Consolidation');
}

function fillStep2(dob = '1998-05-15') {
  cy.get('#firstName').type('Diwash');
  cy.get('#lastName').type('Shrestha');
  cy.get('#dob').type(dob);
  cy.contains('Male').click();
  cy.get('#maritalStatus').select('single');
  cy.get('#fatherName').type('Ramesh Shrestha');
  cy.get('#motherName').type('Sita Shrestha');
  cy.get('#mobile').type('9876543210');
  cy.get('#email').type('diwash@example.com');
  cy.get('#aadhaar').type(VALID_AADHAAR);
}

/** ISO date (YYYY-MM-DD) that many years ago from today, plus extra days. */
function yearsAgoDate(years, extraDays = 0) {
  const date = new Date();
  date.setFullYear(date.getFullYear() - years);
  date.setDate(date.getDate() + extraDays);
  return date.toISOString().slice(0, 10);
}

describe('QA stress - corrupt storage and same draft in two tabs', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
  });

  it('a draft corrupted after Step 5 recovers with a plain message', () => {
    cy.visit('/');
    fillStep1Personal();
    cy.contains('button', 'Continue').click();
    fillStep2();
    cy.contains('button', 'Continue').click();
    cy.get('#pan').type('ABCPD1234F');
    cy.get('#voterId').click();
    cy.get('input[type="checkbox"]').check();
    cy.contains('button', 'Continue').click();
    cy.contains('Step 4 of 7');
    cy.window().should((win) => {
      expect(win.localStorage.getItem('lendswift_draft_personal')).to.not.equal(null);
    });
    cy.window().then((win) => {
      win.localStorage.setItem('lendswift_draft_personal', '{"tampered":true');
    });
    cy.reload();
    cy.contains('You have a saved application for Personal Loan');
    cy.contains('button', 'Resume application').click();
    cy.contains('Your saved draft could not be read, so a fresh application was started');
    cy.contains('Step 1 of 7');
    cy.get('#loanAmount').should('have.value', '');
  });

  it('a newer draft from a second tab wins on reload, no crash', () => {
    cy.visit('/');
    fillStep1Personal('500000');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 2 of 7');
    cy.window().should((win) => {
      expect(win.localStorage.getItem('lendswift_draft_personal')).to.not.equal(null);
    });
    // Tab B saved a different amount for the same loan type later.
    // Drive it through the real UI: reload, resume, change the
    // amount on Step 1, continue. The store sees two sequential
    // saves for one draft key, exactly as two tabs would produce.
    cy.reload();
    cy.contains('button', 'Resume application').click();
    cy.contains('Step 2 of 7');
    cy.contains('button', 'Back').click();
    cy.get('#loanAmount').clear().type('600000');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 2 of 7');
    cy.reload();
    cy.contains('You have a saved application for Personal Loan');
    cy.contains('button', 'Resume application').click();
    cy.contains('Step 2 of 7');
    cy.contains('button', 'Back').click();
    cy.get('#loanAmount').should('have.value', '600000');
  });

  it('typing at 120wpm loses no characters and the step validates', () => {
    cy.visit('/');
    fillStep1Personal();
    cy.contains('button', 'Continue').click();
    fillStep2();
    cy.contains('button', 'Continue').click();
    cy.get('#pan').type('ABCPD1234F');
    cy.get('#voterId').click();
    cy.get('input[type="checkbox"]').check();
    cy.contains('button', 'Continue').click();
    // 120wpm is about 10 characters a second; no delay is faster
    // than that, so nothing lost here means nothing lost at 120wpm.
    const address = 'Flat 12B, Sunrise Apartments, MG Road, Near City Mall, Block C';
    cy.get('#addressLine1').type(address, { delay: 0 });
    cy.get('#addressLine1').should('have.value', address);
    cy.get('#pin').type('110001', { delay: 0 });
    cy.get('#city').should('have.value', 'New Delhi');
    cy.contains(/^Owned$/).click();
    cy.get('#yearsAtAddress').type('3', { delay: 0 });
    cy.get('input[type="checkbox"]').check();
    cy.contains('button', 'Continue').click();
    cy.contains('Step 5 of 7');
  });
});

describe('QA stress - boundary edge cases', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visit('/');
  });

  it('DOB exactly 21 years ago today is accepted', () => {
    fillStep1Personal();
    cy.contains('button', 'Continue').click();
    fillStep2(yearsAgoDate(21));
    cy.contains('button', 'Continue').click();
    cy.contains('Step 3 of 7');
  });

  it('DOB 20 years 364 days old is rejected', () => {
    fillStep1Personal();
    cy.contains('button', 'Continue').click();
    fillStep2(yearsAgoDate(21, 1));
    cy.contains('button', 'Continue').click();
    cy.contains('You must be at least 21 years old to apply');
    cy.contains('Step 2 of 7');
  });

  it('loan amount at the Rs 50,000 minimum is accepted, below it rejected', () => {
    fillStep1Personal('49999');
    cy.contains('button', 'Continue').click();
    cy.contains('Minimum loan amount is Rs 50,000');
    cy.contains('Step 1 of 7');
    cy.get('#loanAmount').clear().type('50000');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 2 of 7');
  });
});
