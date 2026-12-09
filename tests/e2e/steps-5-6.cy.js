/**
 * Tests for Steps 5 (Employment & Income) and 6 (Co-Applicant), Day 10.
 * Step 5: the three employment branches, the salary/income minimums
 * and the must-beat-EMI rule, employment switching clearing the
 * other branch, GST for Business Owner, and the Property Details /
 * Business Information sub-forms. Step 6: the visibility thresholds
 * (exactly Rs 5,00,000 Personal hides it, Rs 8,00,000 shows it,
 * Home always shows it), the Spouse default for married applicants,
 * and the co-applicant signature.
 *
 * Drawing is simulated with mouse events, as in signature.cy.js:
 * signature_pad needs mousedown / mousemove / mouseup with
 * which === 1, or the stroke never ends and onEnd never fires.
 */

const VALID_AADHAAR = '234567890124';
const VALID_PAN = 'ABCPD1234F';

function fillStep1Personal(amount = '500000') {
  cy.contains('Personal Loan').click();
  cy.get('#loanAmount').type(amount);
  cy.get('#loanTenure').select('36');
  cy.get('#loanPurpose').select('Debt Consolidation');
}

function fillStep1Home() {
  cy.contains('Home Loan').click();
  cy.get('#loanAmount').type('6000000');
  cy.get('#loanTenure').select('60');
  cy.get('#loanPurpose').select('Purchase of Ready Property');
}

function fillStep1Business() {
  cy.contains('Business Loan').click();
  cy.get('#loanAmount').type('3000000');
  cy.get('#loanTenure').select('36');
  cy.get('#loanPurpose').select('Working Capital');
}

function fillStep2(marital = 'single') {
  cy.get('#firstName').type('Diwash');
  cy.get('#lastName').type('Shrestha');
  cy.get('#dob').type('1998-05-15');
  cy.contains('Male').click();
  cy.get('#maritalStatus').select(marital);
  cy.get('#fatherName').type('Ramesh Shrestha');
  cy.get('#motherName').type('Sita Shrestha');
  cy.get('#mobile').type('9876543210');
  cy.get('#email').type('diwash@example.com');
  cy.get('#aadhaar').type(VALID_AADHAAR);
}

function fillStep3() {
  cy.get('#pan').type(VALID_PAN);
  cy.get('#voterId').click();
  cy.get('input[type="checkbox"]').check();
}

function fillStep4() {
  cy.get('#addressLine1').type('House no. 12, Sunrise Marg');
  cy.get('#pin').type('110001');
  cy.get('#city').should('have.value', 'New Delhi');
  cy.contains(/^Owned$/).click();
  cy.get('#yearsAtAddress').type('3');
  cy.get('input[type="checkbox"]').check();
}

function goToStep5({ loan = 'personal', amount, marital = 'single', total } = {}) {
  cy.visit('/');
  if (loan === 'home') fillStep1Home();
  else if (loan === 'business') fillStep1Business();
  else fillStep1Personal(amount);
  cy.contains('button', 'Continue').click();
  fillStep2(marital);
  cy.contains('button', 'Continue').click();
  fillStep3();
  cy.contains('button', 'Continue').click();
  fillStep4();
  cy.contains('button', 'Continue').click();
  // Personal under the Step 6 threshold shows 7 steps; Home,
  // Business and Personal over Rs 5,00,000 show 8.
  cy.contains(`Step 5 of ${total ?? (loan === 'personal' ? 7 : 8)}`);
}

/** Fill Step 5 as Salaried; salary defaults above every EMI used here. */
function fillStep5Salaried({ salary = '60000', office = 'Durbar Marg, Kathmandu' } = {}) {
  cy.contains('Salaried').click();
  cy.get('#employerName').type('Himalayan Bank Ltd');
  cy.get('#designation').type('Software Engineer');
  cy.get('#workExperience').type('3');
  cy.get('#monthlySalary').type(salary);
  cy.get('#salaryAccountBank').select('State Bank of India');
  cy.get('#officeAddress').type(office);
}

/** Fill Step 5 as Self-Employed; income defaults above every EMI used here. */
function fillStep5SelfEmployed({ income = '80000', turnover = '1200000' } = {}) {
  cy.contains('Self-Employed').click();
  cy.get('#businessName').type('Shrestha Traders');
  cy.get('#businessType').select('soleProprietorship');
  cy.get('#annualTurnover').type(turnover);
  cy.get('#yearsInBusiness').type('4');
  cy.get('#monthlyIncome').type(income);
  cy.get('#officeAddress').type('Durbar Marg, Kathmandu');
}

function goToStep6({ loan = 'home', marital = 'single' } = {}) {
  goToStep5({ loan, marital });
  if (loan === 'home') fillStep5Salaried({ salary: '150000' });
  else fillStep5Salaried();
  cy.get('#propertyType').select('apartment');
  cy.get('#propertyValue').type('7500000');
  cy.get('#propertyAddress').type('Plot 7, Sunrise Enclave, Bhaktapur');
  cy.contains('button', 'Continue').click();
  cy.contains('Step 6 of 8');
}

/** Draw a short squiggle on the co-applicant signature pad. */
function drawCoApplicantSignature() {
  cy.get('#coApplicantSignature').then(($canvas) => {
    const rect = $canvas[0].getBoundingClientRect();
    const x = rect.left + 40;
    const y = rect.top + 90;
    cy.wrap($canvas)
      .trigger('mousedown', { clientX: x, clientY: y, button: 0, which: 1 })
      .trigger('mousemove', { clientX: x + 60, clientY: y - 20 })
      .trigger('mousemove', { clientX: x + 120, clientY: y + 15 })
      .trigger('mousemove', { clientX: x + 180, clientY: y - 10 });
    cy.document().trigger('mouseup', { clientX: x + 180, clientY: y - 10, button: 0, which: 1 });
  });
}

function fillStep6() {
  cy.get('#name').type('Anisha Shrestha');
  cy.contains('Parent').click();
  cy.get('#pan').type('ABCPD1234F');
  cy.get('#income').type('40000');
  cy.get('input[type="checkbox"]').check();
  drawCoApplicantSignature();
}

describe('Step 5 - Employment & Income', () => {
  beforeEach(() => {
    goToStep5();
  });

  it('shows validation errors when continued empty', () => {
    cy.contains('button', 'Continue').click();
    cy.contains('Please choose your employment type');
    cy.contains('Office address is required');
  });

  it('accepts a complete Salaried step', () => {
    fillStep5Salaried();
    cy.contains('button', 'Continue').click();
    // Personal Rs 5,00,000 has no Step 6, so Step 5 advances to
    // Documents, the 6th of 7 steps.
    cy.contains('Step 6 of 7');
  });

  it('rejects a monthly salary below Rs 15,000', () => {
    cy.contains('Salaried').click();
    cy.get('#employerName').type('Himalayan Bank Ltd');
    cy.get('#designation').type('Software Engineer');
    cy.get('#workExperience').type('3');
    cy.get('#monthlySalary').type('10000');
    cy.get('#salaryAccountBank').select('State Bank of India');
    cy.get('#officeAddress').type('Durbar Marg, Kathmandu');
    cy.contains('button', 'Continue').click();
    cy.contains('Monthly salary must be at least Rs 15,000');
  });

  it('rejects a salary below the EMI (Rs 16,251 for this loan)', () => {
    cy.contains('Salaried').click();
    cy.get('#monthlySalary').type('16000');
    cy.get('#employerName').type('Himalayan Bank Ltd');
    cy.get('#designation').type('Software Engineer');
    cy.get('#workExperience').type('3');
    cy.get('#salaryAccountBank').select('State Bank of India');
    cy.get('#officeAddress').type('Durbar Marg, Kathmandu');
    cy.contains('button', 'Continue').click();
    cy.contains('Monthly salary must be more than your EMI');
  });

  it('clears salaried data when switching to Self-Employed', () => {
    cy.contains('Salaried').click();
    cy.get('#employerName').type('Himalayan Bank Ltd');
    cy.get('#monthlySalary').type('60000');
    cy.contains('Self-Employed').click();
    cy.get('#employerName').should('not.exist');
    cy.contains('Salaried').click();
    cy.get('#employerName').should('have.value', '');
    cy.get('#monthlySalary').should('have.value', '');
  });

  it('accepts a complete Self-Employed step', () => {
    fillStep5SelfEmployed();
    cy.contains('button', 'Continue').click();
    cy.contains('Step 6 of 7');
  });

  it('rejects turnover below Rs 5,00,000 and income below Rs 25,000', () => {
    cy.contains('Self-Employed').click();
    cy.get('#businessName').type('Shrestha Traders');
    cy.get('#businessType').select('soleProprietorship');
    cy.get('#annualTurnover').type('400000');
    cy.get('#yearsInBusiness').type('4');
    cy.get('#monthlyIncome').type('20000');
    cy.get('#officeAddress').type('Durbar Marg, Kathmandu');
    cy.contains('button', 'Continue').click();
    cy.contains('Annual turnover must be at least Rs 5,00,000');
    cy.contains('Monthly income must be at least Rs 25,000');
  });

  it('requires a valid GST number for a Business Owner', () => {
    cy.contains('Business Owner').click();
    cy.get('#businessName').type('Shrestha Traders');
    cy.get('#businessType').select('privateLimited');
    cy.get('#annualTurnover').type('1200000');
    cy.get('#yearsInBusiness').type('4');
    cy.get('#monthlyIncome').type('80000');
    cy.get('#gstNumber').type('22AAA');
    cy.get('#officeAddress').type('Durbar Marg, Kathmandu');
    cy.contains('button', 'Continue').click();
    cy.contains('Enter a valid GST number (22AAAAA0000A1Z5)');
    cy.get('#gstNumber').clear().type('22AAAAA0000A1Z5');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 6 of 7');
  });
});

describe('Step 5 - loan-type sub-forms', () => {
  it('shows Property Details for a Home Loan', () => {
    goToStep5({ loan: 'home' });
    cy.get('#propertyType').should('exist');
    cy.get('#propertyValue').should('exist');
    cy.get('#propertyAddress').should('exist');
    cy.get('#industry').should('not.exist');
    fillStep5Salaried({ salary: '150000' });
    cy.get('#propertyType').select('apartment');
    cy.get('#propertyValue').type('7500000');
    cy.get('#propertyAddress').type('Plot 7, Sunrise Enclave, Bhaktapur');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 6 of 8');
  });

  it('shows Business Information for a Business Loan', () => {
    goToStep5({ loan: 'business' });
    cy.get('#industry').should('exist');
    cy.get('#numberOfEmployees').should('exist');
    cy.get('#propertyType').should('not.exist');
    fillStep5SelfEmployed({ income: '150000' });
    cy.get('#industry').select('Retail');
    cy.get('#numberOfEmployees').type('12');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 6 of 8');
  });
});

describe('Step 6 - Co-Applicant', () => {
  it('appears for a Home Loan and defaults the relationship to Spouse when married', () => {
    goToStep6({ marital: 'married' });
    cy.contains('Co-Applicant');
    cy.get('#relationship-spouse').should('be.checked');
  });

  it('does not appear for a Personal loan of exactly Rs 5,00,000', () => {
    goToStep5({ amount: '500000' });
    fillStep5Salaried();
    cy.contains('button', 'Continue').click();
    // No Step 6, so Step 5 advances to Documents, the 6th of 7.
    cy.contains('Step 6 of 7');
    cy.contains('Co-Applicant').should('not.exist');
  });

  it('appears for a Personal loan of Rs 8,00,000', () => {
    goToStep5({ amount: '800000', total: 8 });
    fillStep5Salaried();
    cy.contains('button', 'Continue').click();
    cy.contains('Step 6 of 8');
  });

  it('shows validation errors when continued empty', () => {
    goToStep6();
    cy.contains('button', 'Continue').click();
    cy.contains('Co-applicant name is required');
    cy.contains('Please choose the relationship');
    cy.contains('Co-applicant PAN is required');
    cy.contains('Co-applicant income is required');
    cy.contains('The co-applicant must consent to this application');
    cy.contains('Co-applicant signature is required');
  });

  it('rejects income below Rs 10,000 and a bad PAN', () => {
    goToStep6();
    cy.get('#name').type('Anisha Shrestha');
    cy.contains('Parent').click();
    cy.get('#pan').type('ABCDE1234F');
    cy.get('#income').type('5000');
    cy.get('input[type="checkbox"]').check();
    drawCoApplicantSignature();
    cy.contains('button', 'Continue').click();
    cy.contains('Enter a valid PAN (AAAAA9999A, 4th character P or C)');
    cy.contains('Co-applicant income must be at least Rs 10,000');
  });

  it('accepts a complete Step 6', () => {
    goToStep6();
    fillStep6();
    cy.get('[data-testid="signature-preview"]').should('be.visible');
    cy.contains('button', 'Continue').click();
    // Home has all 8 steps, so Step 6 advances to Documents, the 7th.
    cy.contains('Step 7 of 8');
  });

  it('drops Step 6 and its values when the loan amount falls back under the threshold', () => {
    goToStep5({ amount: '800000', total: 8 });
    fillStep5Salaried();
    cy.contains('button', 'Continue').click();
    cy.contains('Step 6 of 8');
    fillStep6();
    cy.contains('button', 'Continue').click();
    cy.contains('Step 7 of 8');
    // Back to Step 1 and lower the amount to Rs 5,00,000.
    cy.contains('button', 'Loan Selection').click();
    cy.get('#loanAmount').clear().type('500000');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 2 of 7');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 3 of 7');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 4 of 7');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 5 of 7');
    cy.contains('Co-Applicant').should('not.exist');
    // Raising the amount again brings Step 6 back, but empty: the
    // stored co-applicant was deleted with the threshold change.
    cy.contains('button', 'Loan Selection').click();
    cy.get('#loanAmount').clear().type('800000');
    cy.contains('button', 'Continue').click();
    cy.contains('button', 'Continue').click();
    cy.contains('button', 'Continue').click();
    cy.contains('button', 'Continue').click();
    cy.contains('Step 5 of 8');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 6 of 8');
    cy.get('#name').should('have.value', '');
  });
});
