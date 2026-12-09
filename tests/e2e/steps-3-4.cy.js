/**
 * Tests for Steps 3 (KYC) and 4 (Address), Day 9.
 * Step 3: PAN/Aadhaar simulated verification, the Aadhaar consent
 * box, Voter ID, and the Home-over-50L Passport rule. Step 4: the
 * PIN 110001 lookup, the state-mismatch warning, Rent Amount,
 * same-as-permanent, and the previous-address rule.
 */

const VALID_AADHAAR = '234567890124';
const VALID_PAN = 'ABCPD1234F';

function fillStep1Personal() {
  cy.contains('Personal Loan').click();
  cy.get('#loanAmount').type('500000');
  cy.get('#loanTenure').select('36');
  cy.get('#loanPurpose').select('Debt Consolidation');
}

function fillStep1HomeOver50L() {
  cy.contains('Home Loan').click();
  cy.get('#loanAmount').type('6000000');
  cy.get('#loanTenure').select('60');
  cy.get('#loanPurpose').select('Purchase of Ready Property');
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

function goToStep3({ home = false } = {}) {
  cy.visit('/');
  if (home) fillStep1HomeOver50L();
  else fillStep1Personal();
  cy.contains('button', 'Continue').click();
  fillStep2();
  cy.contains('button', 'Continue').click();
  // A Home Loan shows 8 steps (Step 6 applies); Personal at
  // Rs 5,00,000 shows 7.
  cy.contains(home ? 'Step 3 of 8' : 'Step 3 of 7');
}

/** Fill Step 3: a valid PAN, then tick the Aadhaar consent box. */
function fillStep3() {
  cy.get('#pan').type(VALID_PAN);
  cy.get('#voterId').click();
  cy.get('input[type="checkbox"]').check();
}

function goToStep4() {
  goToStep3();
  fillStep3();
  cy.contains('button', 'Continue').click();
  cy.contains('Step 4 of 7');
}

/** Fill Step 4 up to the point named by the options. */
function fillStep4({
  residence = 'owned',
  years = '3',
  sameAs = true,
  rent,
  previousAddress,
} = {}) {
  cy.get('#addressLine1').type('House no. 12, Sunrise Marg');
  cy.get('#addressLine2').type('Near the community hall');
  cy.get('#pin').type('110001');
  cy.get('#city').should('have.value', 'New Delhi');
  cy.get('#state').should('have.value', 'Delhi');
  if (residence === 'rented') cy.contains('Rented').click();
  else if (residence === 'family') cy.contains('Family Owned').click();
  else cy.contains(/^Owned$/).click();
  if (rent) cy.get('#rentAmount').type(rent);
  cy.get('#yearsAtAddress').type(years);
  if (previousAddress) cy.get('#previousAddressLine1').type(previousAddress);
  if (sameAs) cy.get('input[type="checkbox"]').check();
  else cy.get('#permanentAddress').type('House no. 8, Lakeside Road');
}

describe('Step 3 - KYC', () => {
  it('shows the Aadhaar pre-filled from Step 2 and verifies it', () => {
    goToStep3();
    cy.get('#aadhaar').should('have.value', '•••• •••• 0124');
    cy.contains('Verified •••• •••• 0124', { timeout: 5000 });
  });

  it('shows Verifying then a Verified badge for a valid PAN', () => {
    goToStep3();
    cy.get('#pan').type(VALID_PAN);
    cy.get('#voterId').click();
    cy.contains('Verifying...');
    cy.contains('Verified ABCPD••••F', { timeout: 5000 });
  });

  it('rejects a PAN with the wrong 4th character', () => {
    goToStep3();
    cy.get('#pan').type('ABCDE1234F');
    cy.get('#voterId').click();
    cy.contains('Enter a valid PAN (AAAAA9999A, 4th character P or C)');
    cy.contains('Verifying...').should('not.exist');
  });

  it('requires the Aadhaar consent box, then advances to Step 4', () => {
    goToStep3();
    cy.get('#pan').type(VALID_PAN);
    cy.contains('button', 'Continue').click();
    cy.contains('Please tick the Aadhaar consent box to continue');
    cy.get('input[type="checkbox"]').check();
    cy.contains('button', 'Continue').click();
    cy.contains('Step 4 of 7');
  });

  it('rejects a bad Voter ID format', () => {
    goToStep3();
    cy.get('#voterId').type('AB123');
    cy.get('#pan').click();
    cy.contains('Enter a valid Voter ID (ABC1234567)');
  });

  it('hides Passport for a Personal loan', () => {
    goToStep3();
    cy.get('#passport').should('not.exist');
  });

  it('shows Passport for a Home Loan over Rs 50,00,000', () => {
    goToStep3({ home: true });
    cy.get('#passport').should('exist');
    cy.get('#passport').type('A1234567');
    cy.get('#pan').click();
    cy.contains('Enter a valid passport number').should('not.exist');
  });
});

describe('Step 4 - Address', () => {
  beforeEach(() => {
    goToStep4();
  });

  it('fills city and state from PIN 110001', () => {
    cy.get('#pin').type('110001');
    cy.get('#city').should('have.value', 'New Delhi');
    cy.get('#state').should('have.value', 'Delhi');
  });

  it('warns when the state is edited away from the PIN lookup', () => {
    cy.get('#pin').type('110001');
    cy.get('#state').should('have.value', 'Delhi');
    cy.get('#state').select('Maharashtra');
    cy.contains('The state for PIN 110001 is Delhi');
  });

  it('says so when the PIN is not in the lookup', () => {
    cy.get('#pin').type('999999');
    cy.contains('This PIN is not in our lookup');
    cy.get('#city').type('Jaipur');
    cy.get('#state').select('Rajasthan');
    cy.get('#city').should('have.value', 'Jaipur');
  });

  it('shows validation errors when continued empty', () => {
    // The permanent-address requirement is a cross-field rule, so it
    // appears once the other fields are valid (Zod skips object-level
    // refinements while the base fields fail); it has its own test below.
    cy.contains('button', 'Continue').click();
    cy.contains('Current address is required');
    cy.contains('PIN code is required');
    cy.contains('City is required');
    cy.contains('Please choose your state');
    cy.contains('Please choose your residence type');
    cy.contains('Years at current address is required');
  });

  it('requires the permanent address when same-as is not ticked', () => {
    cy.get('#addressLine1').type('House no. 12, Sunrise Marg');
    cy.get('#pin').type('110001');
    cy.get('#city').should('have.value', 'New Delhi');
    cy.contains(/^Owned$/).click();
    cy.get('#yearsAtAddress').type('3');
    cy.contains('button', 'Continue').click();
    cy.contains('Permanent address is required');
  });

  it('requires rent amount when Rented', () => {
    fillStep4({ residence: 'rented' });
    cy.contains('button', 'Continue').click();
    cy.contains('Enter your monthly rent amount');
    cy.get('#rentAmount').type('15000');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 5 of 7');
  });

  it('hides the permanent address when same-as is ticked', () => {
    cy.get('#permanentAddress').should('exist');
    cy.get('input[type="checkbox"]').check();
    cy.get('#permanentAddress').should('not.exist');
    cy.get('input[type="checkbox"]').uncheck();
    cy.get('#permanentAddress').should('exist');
  });

  it('asks for the previous address when under a year at the address', () => {
    fillStep4({ years: '0' });
    cy.get('#previousAddressLine1').should('exist');
    cy.contains('button', 'Continue').click();
    cy.contains('Please add your previous address');
    cy.get('#previousAddressLine1').type('Flat 4, Green Apartments');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 5 of 7');
  });

  it('accepts a complete Step 4 and advances to Step 5', () => {
    fillStep4();
    cy.contains('button', 'Continue').click();
    cy.contains('Step 5 of 7');
  });
});
