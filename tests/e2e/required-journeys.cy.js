/**
 * The 15 required E2E journeys, Part E of the brief (Day 12).
 * Each journey is one test, numbered as in the brief, with its
 * priority. Journeys 1-8 live here; 9-15 in required-journeys-2.cy.js.
 * These are end-to-end flows through the real wizard, not the
 * per-step specs in steps-*.cy.js, which test one step at a time.
 *
 * (1) Personal happy path P0 — full submit, UUID reference.
 * (2) Home with co-applicant P0 — property details, Step 6, docs.
 * (3) Business full flow P0 — business owner, GST, Step 6, docs.
 * (4) Validation errors P0 — empty Step 2 shows all 10 errors.
 * (5) Back nav P1 — change type to Home, Step 2 data persists.
 * (6) PAN/Aadhaar validation P1 — bad 4th char, bad checksum.
 * (7) PIN 110001 lookup P1 — city and state auto-fill.
 * (8) Employment switching P1 — Salaried to Self-Employed clears.
 */

const MB = 1024 * 1024;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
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

function fillStep5Salaried({ salary = '60000' } = {}) {
  cy.contains('Salaried').click();
  cy.get('#employerName').type('Himalayan Bank Ltd');
  cy.get('#designation').type('Software Engineer');
  cy.get('#workExperience').type('3');
  cy.get('#monthlySalary').type(salary);
  cy.get('#salaryAccountBank').select('State Bank of India');
  cy.get('#officeAddress').type('Durbar Marg, Kathmandu');
}

function fillStep5SelfEmployed({ income = '80000', turnover = '1200000' } = {}) {
  cy.contains('Self-Employed').click();
  cy.get('#businessName').type('Shrestha Traders');
  cy.get('#businessType').select('soleProprietorship');
  cy.get('#annualTurnover').type(turnover);
  cy.get('#yearsInBusiness').type('4');
  cy.get('#monthlyIncome').type(income);
  cy.get('#officeAddress').type('Durbar Marg, Kathmandu');
}

function fillStep5BusinessOwner({ income = '150000', turnover = '5000000' } = {}) {
  cy.contains('Business Owner').click();
  cy.get('#businessName').type('Shrestha Enterprises');
  cy.get('#businessType').select('privateLimited');
  cy.get('#annualTurnover').type(turnover);
  cy.get('#yearsInBusiness').type('6');
  cy.get('#monthlyIncome').type(income);
  cy.get('#gstNumber').type('22ABCPD1234F1Z5');
  cy.get('#officeAddress').type('Durbar Marg, Kathmandu');
}

function fillStep6() {
  cy.get('#name').type('Anisha Shrestha');
  cy.contains('Parent').click();
  cy.get('#pan').type('ABCPD1234F');
  cy.get('#income').type('40000');
  cy.get('input[type="checkbox"]').check();
  drawSignature('#coApplicantSignature');
}

/** Draw a short squiggle on a signature canvas. */
function drawSignature(selector) {
  cy.get(selector).then(($canvas) => {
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

function toFileSpec(buffer, name, mimeType) {
  return { contents: Cypress.Buffer.from(buffer), fileName: name, mimeType };
}

function makeSmallImage(win, name) {
  return new Promise((resolve) => {
    const canvas = win.document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(0, 0, 800, 600);
    canvas.toBlob(
      async (blob) => resolve(toFileSpec(await blob.arrayBuffer(), name, 'image/jpeg')),
      'image/jpeg',
      0.9,
    );
  });
}

function uploadSmallImage(docType, name) {
  cy.window().then((win) => makeSmallImage(win, name)).then((file) => {
    cy.get(`[data-testid="uploader-${docType}"] input[type="file"]`).selectFile(file, { force: true });
  });
  cy.get(`[data-testid="uploader-${docType}"]`).contains(name);
}

function uploadPdf(docType, name) {
  cy.window()
    .then((win) => toFileSpec(Cypress.Buffer.from('%PDF-1.4 fake content'), name, 'application/pdf'))
    .then((file) => {
      cy.get(`[data-testid="uploader-${docType}"] input[type="file"]`).selectFile(file, { force: true });
    });
  cy.get(`[data-testid="uploader-${docType}"]`).contains(name);
}

/** Reach Step 7 for the given loan, filling Steps 1-6 on the way. */
function goToStep7({ loan = 'personal', salary = '60000' } = {}) {
  cy.visit('/');
  if (loan === 'home') fillStep1Home();
  else if (loan === 'business') fillStep1Business();
  else fillStep1Personal();
  cy.contains('button', 'Continue').click();
  fillStep2();
  cy.contains('button', 'Continue').click();
  fillStep3();
  cy.contains('button', 'Continue').click();
  fillStep4();
  cy.contains('button', 'Continue').click();
  if (loan === 'business') {
    fillStep5BusinessOwner();
    cy.get('#industry').select('Retail');
    cy.get('#numberOfEmployees').type('12');
  } else if (loan === 'home') {
    fillStep5Salaried({ salary: '150000' });
    cy.get('#propertyType').select('apartment');
    cy.get('#propertyValue').type('7500000');
    cy.get('#propertyAddress').type('Plot 7, Sunrise Enclave, Bhaktapur');
  } else {
    fillStep5Salaried({ salary });
  }
  cy.contains('button', 'Continue').click();
  if (loan !== 'personal') {
    cy.contains('Step 6 of 8');
    fillStep6();
    cy.contains('button', 'Continue').click();
    cy.contains('Step 7 of 8');
  } else {
    cy.contains('Step 6 of 7');
  }
}

/** Submit from Step 8 and assert the success panel with a UUID. */
function submitAndCheckReference() {
  cy.get('input[type="checkbox"]').check();
  cy.contains('button', 'Submit application').click();
  cy.contains('Application submitted');
  cy.get('p.font-mono')
    .invoke('text')
    .then((text) => {
      expect(text.trim(), 'reference number is a UUID').to.match(UUID_RE);
    });
}

describe('Required journeys 1-3 - full flows', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
  });

  it('1 (P0) Personal happy path submits with a UUID reference', () => {
    goToStep7({ loan: 'personal' });
    uploadSmallImage('panCopy', 'pan.jpg');
    uploadSmallImage('aadhaarFront', 'aadhaar-front.jpg');
    uploadSmallImage('aadhaarBack', 'aadhaar-back.jpg');
    uploadPdf('salarySlips', 'salary-slip.pdf');
    uploadPdf('bankStatements', 'bank-statement.pdf');
    uploadSmallImage('photo', 'photo.jpg');
    drawSignature('#signature');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 7 of 7');
    cy.contains('Rs 16,251');
    submitAndCheckReference();
  });

  it('2 (P0) Home loan with co-applicant submits, property docs included', () => {
    goToStep7({ loan: 'home' });
    cy.get('[data-testid="uploader-propertyDocuments"]').should('exist');
    uploadSmallImage('panCopy', 'pan.jpg');
    uploadSmallImage('aadhaarFront', 'aadhaar-front.jpg');
    uploadSmallImage('aadhaarBack', 'aadhaar-back.jpg');
    uploadPdf('salarySlips', 'salary-slip.pdf');
    uploadPdf('bankStatements', 'bank-statement.pdf');
    uploadPdf('propertyDocuments', 'property-deed.pdf');
    uploadSmallImage('photo', 'photo.jpg');
    drawSignature('#signature');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 8 of 8');
    cy.contains('Anisha Shrestha');
    submitAndCheckReference();
  });

  it('3 (P0) Business full flow submits, GST and business docs included', () => {
    goToStep7({ loan: 'business' });
    cy.get('[data-testid="uploader-businessRegistration"]').should('exist');
    cy.get('[data-testid="uploader-gstReturns"]').should('exist');
    cy.get('[data-testid="uploader-itr"]').should('exist');
    uploadSmallImage('panCopy', 'pan.jpg');
    uploadSmallImage('aadhaarFront', 'aadhaar-front.jpg');
    uploadSmallImage('aadhaarBack', 'aadhaar-back.jpg');
    uploadPdf('bankStatements', 'bank-statement.pdf');
    uploadPdf('itr', 'itr-2024.pdf');
    uploadPdf('businessRegistration', 'registration.pdf');
    uploadPdf('gstReturns', 'gst-return.pdf');
    uploadSmallImage('photo', 'photo.jpg');
    drawSignature('#signature');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 8 of 8');
    cy.contains('Shrestha Enterprises');
    submitAndCheckReference();
  });
});

describe('Required journeys 4-8 - validation and navigation', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
  });

  it('4 (P0) empty Step 2 shows all 10 errors and stays put', () => {
    cy.visit('/');
    fillStep1Personal();
    cy.contains('button', 'Continue').click();
    cy.contains('button', 'Continue').click();
    cy.get('[role="alert"]').should('have.length', 10);
    cy.contains('First name is required');
    cy.contains('Last name is required');
    cy.contains('Date of birth is required');
    cy.contains('Please select your gender');
    cy.contains('Please select your marital status');
    cy.contains("Father's name is required");
    cy.contains("Mother's name is required");
    cy.contains('Mobile number is required');
    cy.contains('Email is required');
    cy.contains('Aadhaar number is required');
    cy.contains('Step 2 of 7');
  });

  it('5 (P1) changing the loan type to Home keeps Step 2 data', () => {
    cy.visit('/');
    fillStep1Personal();
    cy.contains('button', 'Continue').click();
    fillStep2();
    cy.contains('button', 'Back').click();
    cy.contains('Home Loan').click();
    cy.get('#loanTenure').select('120');
    cy.get('#loanPurpose').select('Purchase of Ready Property');
    cy.contains('button', 'Continue').click();
    cy.get('#firstName').should('have.value', 'Diwash');
    cy.get('#lastName').should('have.value', 'Shrestha');
    cy.get('#mobile').should('have.value', '9876543210');
    cy.get('#email').should('have.value', 'diwash@example.com');
    cy.contains('Step 2 of 8');
  });

  it('6 (P1) a bad PAN 4th character and a bad Aadhaar checksum are rejected', () => {
    cy.visit('/');
    fillStep1Personal();
    cy.contains('button', 'Continue').click();
    fillStep2();
    cy.contains('button', 'Continue').click();
    // 4th character X is neither P (individual) nor C (company).
    cy.get('#pan').type('ABCXD1234F');
    cy.get('#voterId').click();
    cy.contains('button', 'Continue').click();
    cy.contains('Enter a valid PAN (AAAAA9999A, 4th character P or C)');
    cy.get('#pan').clear().type(VALID_PAN);
    // Aadhaar with a wrong last digit fails the Verhoeff checksum.
    cy.get('#aadhaar').clear().type('234567890125');
    cy.contains('button', 'Continue').click();
    cy.contains('Enter a valid 12-digit Aadhaar number');
  });

  it('7 (P1) PIN 110001 fills New Delhi and Delhi', () => {
    cy.visit('/');
    fillStep1Personal();
    cy.contains('button', 'Continue').click();
    fillStep2();
    cy.contains('button', 'Continue').click();
    fillStep3();
    cy.contains('button', 'Continue').click();
    cy.get('#addressLine1').type('House no. 12, Sunrise Marg');
    cy.get('#pin').type('110001');
    cy.get('#city').should('have.value', 'New Delhi');
    cy.get('#state').should('have.value', 'Delhi');
  });

  it('8 (P1) switching Salaried to Self-Employed clears the salaried fields', () => {
    cy.visit('/');
    fillStep1Personal();
    cy.contains('button', 'Continue').click();
    fillStep2();
    cy.contains('button', 'Continue').click();
    fillStep3();
    cy.contains('button', 'Continue').click();
    fillStep4();
    cy.contains('button', 'Continue').click();
    fillStep5Salaried();
    cy.contains('Self-Employed').click();
    cy.get('#employerName').should('not.exist');
    cy.get('#monthlySalary').should('not.exist');
    fillStep5SelfEmployed();
    cy.contains('button', 'Continue').click();
    cy.contains('Step 6 of 7');
    cy.contains('button', 'Back').click();
    cy.contains('Self-Employed');
    cy.get('#businessName').should('have.value', 'Shrestha Traders');
  });
});
