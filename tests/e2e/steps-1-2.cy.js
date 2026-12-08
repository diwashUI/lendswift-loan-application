/**
 * Smoke tests for Steps 1 and 2 (Day 4).
 * The full 15-journey E2E suite lands on Day 12; these cover what
 * exists so far: validation, the Step 1 to Step 2 flow, back-nav
 * persistence and Aadhaar masking.
 */

const VALID_AADHAAR = '234567890124';

function fillStep1() {
  cy.contains('Personal Loan').click();
  cy.get('#loanAmount').type('500000');
  cy.get('#loanTenure').select('36');
  cy.get('#loanPurpose').select('Debt Consolidation');
}

function fillStep2() {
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
}

describe('Step 1 - Loan Selection', () => {
  beforeEach(() => {
    cy.visit('/');
  });

  it('shows the loan type cards and the summary placeholder', () => {
    cy.contains('Step 1 of 5');
    cy.contains('Personal Loan');
    cy.contains('Home Loan');
    cy.contains('Business Loan');
    cy.contains('Choose a loan type, amount and tenure to see your EMI');
  });

  it('shows validation errors when continued empty', () => {
    cy.contains('button', 'Continue').should('be.enabled').click();
    cy.contains('Please choose a loan type');
    cy.contains('Loan amount is required');
    cy.contains('Please choose a tenure');
    cy.contains('Please choose a loan purpose');
  });

  it('shows the live EMI summary and advances to Step 2', () => {
    fillStep1();
    cy.contains('Monthly EMI');
    cy.contains('Rs 16,251');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 2 of 5');
    cy.contains('Personal Info');
  });

  it('rejects an amount above the Personal limit', () => {
    cy.contains('Personal Loan').click();
    cy.get('#loanAmount').type('2000000');
    cy.get('#loanTenure').select('36');
    cy.get('#loanPurpose').select('Debt Consolidation');
    cy.contains('button', 'Continue').click();
    cy.contains('Maximum loan amount for a Personal Loan is Rs 10,00,000');
  });
});

describe('Step 2 - Personal Info', () => {
  beforeEach(() => {
    cy.visit('/');
    fillStep1();
    cy.contains('button', 'Continue').click();
  });

  it('shows validation errors when continued empty', () => {
    cy.contains('button', 'Continue').should('be.enabled').click();
    cy.contains('First name is required');
    cy.contains('Date of birth is required');
    cy.contains('Mobile number is required');
  });

  it('blocks an applicant under 21', () => {
    const twentyYearsAgo = new Date();
    twentyYearsAgo.setFullYear(twentyYearsAgo.getFullYear() - 20);
    const dob = twentyYearsAgo.toISOString().slice(0, 10);
    cy.get('#dob').type(dob);
    cy.contains('button', 'Continue').click();
    cy.contains('You must be at least 21 years old to apply');
  });

  it('masks Aadhaar to its last 4 digits on blur', () => {
    cy.get('#aadhaar').type(VALID_AADHAAR);
    cy.get('#email').click();
    cy.get('#aadhaar').should('have.value', '•••• •••• 0124');
  });

  it('accepts a valid Step 2 and advances to Step 3', () => {
    fillStep2();
    cy.contains('button', 'Continue').click();
    cy.contains('Step 3 of 5');
    cy.contains('KYC & Verification');
  });

  it('keeps Step 1 data when going back', () => {
    cy.contains('button', 'Back').click();
    cy.get('#loanAmount').should('have.value', '500000');
    cy.contains('Personal Loan');
  });
});
