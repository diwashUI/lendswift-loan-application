/**
 * Tests for the simulated identity verification (Day 6).
 * Aadhaar is the field that exists so far; the PAN path of the same
 * service is exercised directly in Node (no Step 3 UI yet) and gets
 * its UI tests when Step 3 lands. Verification never blocks
 * continuing: the wizard lets the user move on while a check runs.
 */

const VALID_AADHAAR = '234567890124';
const BAD_CHECKSUM_AADHAAR = '234567890123';

function goToStep2() {
  cy.visit('/');
  cy.contains('Personal Loan').click();
  cy.get('#loanAmount').type('500000');
  cy.get('#loanTenure').select('36');
  cy.get('#loanPurpose').select('Debt Consolidation');
  cy.contains('button', 'Continue').click();
  cy.contains('Step 2 of 2');
}

describe('Aadhaar verification', () => {
  beforeEach(() => {
    goToStep2();
  });

  it('shows Verifying then a green Verified badge for a valid Aadhaar', () => {
    cy.get('#aadhaar').type(VALID_AADHAAR);
    cy.get('#email').click();
    cy.contains('Verifying...');
    cy.contains('Verified •••• •••• 0124', { timeout: 5000 });
  });

  it('does not verify an Aadhaar with a bad checksum', () => {
    cy.get('#aadhaar').type(BAD_CHECKSUM_AADHAAR);
    cy.get('#email').click();
    cy.contains('Enter a valid 12-digit Aadhaar number');
    cy.contains('Verifying...').should('not.exist');
    cy.contains('Verified').should('not.exist');
  });

  it('clears the Verified badge when the number is edited', () => {
    cy.get('#aadhaar').type(VALID_AADHAAR);
    cy.get('#email').click();
    cy.contains('Verified', { timeout: 5000 });
    cy.get('#aadhaar').click().clear().type('1');
    cy.contains('Verified').should('not.exist');
    cy.contains('Verifying...').should('not.exist');
  });

  it('does not block continuing while a check is still running', () => {
    cy.get('#firstName').type('Diwash');
    cy.get('#lastName').type('Shrestha');
    cy.get('#dob').type('1998-05-15');
    cy.contains('Male').click();
    cy.get('#maritalStatus').select('single');
    cy.get('#fatherName').type('Ramesh Shrestha');
    cy.get('#motherName').type('Sita Shrestha');
    cy.get('#mobile').type('9876543210');
    cy.get('#email').type('diwash@example.com');
    cy.get('#aadhaar').type(VALID_AADHAAR);
    // Click Continue at once, before the 1.5s check can finish.
    cy.contains('button', 'Continue').click();
    cy.contains('Your answers so far are kept');
  });
});
