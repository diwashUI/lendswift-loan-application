/**
 * Step screenshots for the submission package (Day 14).
 *
 * Walks all 8 steps of a Personal loan of Rs 8,00,000 (over the
 * Rs 5,00,000 Step 6 threshold, so all 8 steps appear) and takes one
 * screenshot per step, filled in. Run on its own, not as part of the
 * regular suite:
 *
 *   npm run dev  (in another terminal, port 5173)
 *   npx cypress run --spec tests/screenshots/screenshots.cy.js \
 *     --config screenshotsFolder=docs/screenshots
 *
 * Files are built in the app window (canvas needs the browser) and
 * handed to selectFile as { contents, fileName, mimeType }.
 */

const VALID_AADHAAR = '234567890124';
const VALID_PAN = 'ABCPD1234F';

function fillStep1() {
  cy.contains('Personal Loan').click();
  cy.get('#loanAmount').type('800000');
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

function fillStep3Verified() {
  cy.get('#pan').type(VALID_PAN);
  cy.get('#voterId').click();
  cy.get('input[type="checkbox"]').check();
  cy.contains('Verified ABCPD••••F', { timeout: 8000 }).should('exist');
}

function fillStep4() {
  cy.get('#addressLine1').type('House no. 12, Sunrise Marg');
  cy.get('#pin').type('110001');
  cy.get('#city').should('have.value', 'New Delhi');
  cy.contains(/^Owned$/).click();
  cy.get('#yearsAtAddress').type('3');
  cy.get('input[type="checkbox"]').check();
}

function fillStep5() {
  cy.contains('Salaried').click();
  cy.get('#employerName').type('Himalayan Bank Ltd');
  cy.get('#designation').type('Software Engineer');
  cy.get('#workExperience').type('3');
  cy.get('#monthlySalary').type('60000');
  cy.get('#salaryAccountBank').select('State Bank of India');
  cy.get('#officeAddress').type('Durbar Marg, Kathmandu');
}

function drawOn(canvasSelector) {
  cy.get(canvasSelector).then(($canvas) => {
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
  drawOn('#coApplicantSignature');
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

function makeFile(win, name, type, content) {
  return toFileSpec(Cypress.Buffer.from(content), name, type);
}

function selectFor(docType, file) {
  cy.get(`[data-testid="uploader-${docType}"] input[type="file"]`).selectFile(file, { force: true });
}

function uploadSmallImage(docType, name) {
  cy.window().then((win) => makeSmallImage(win, name)).then((file) => {
    selectFor(docType, file);
  });
  cy.get(`[data-testid="uploader-${docType}"]`).contains(name);
}

function uploadPdf(docType, name) {
  cy.window().then((win) => makeFile(win, name, 'application/pdf', '%PDF-1.4 fake content')).then((file) => {
    selectFor(docType, file);
  });
  cy.get(`[data-testid="uploader-${docType}"]`).contains(name);
}

describe('Step screenshots', () => {
  it('captures all 8 steps, filled in', () => {
    cy.viewport(1280, 900);
    cy.clearLocalStorage();
    cy.visit('/');

    fillStep1();
    cy.contains('Monthly EMI');
    cy.screenshot('step-1-loan-selection');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 2 of 8');

    fillStep2();
    cy.screenshot('step-2-personal-info');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 3 of 8');

    fillStep3Verified();
    cy.screenshot('step-3-kyc-verification');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 4 of 8');

    fillStep4();
    cy.screenshot('step-4-address');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 5 of 8');

    fillStep5();
    cy.screenshot('step-5-employment-income');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 6 of 8');

    fillStep6();
    cy.get('[data-testid="signature-preview"]').should('be.visible');
    cy.screenshot('step-6-co-applicant');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 7 of 8');

    uploadSmallImage('panCopy', 'pan.jpg');
    uploadSmallImage('aadhaarFront', 'aadhaar-front.jpg');
    uploadSmallImage('aadhaarBack', 'aadhaar-back.jpg');
    uploadPdf('salarySlips', 'salary-slip.pdf');
    uploadPdf('bankStatements', 'bank-statement.pdf');
    uploadSmallImage('photo', 'photo.jpg');
    drawOn('#signature');
    cy.get('[data-testid="signature-preview"]').should('be.visible');
    cy.screenshot('step-7-documents');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 8 of 8');

    cy.contains('Personal Loan');
    cy.contains('Rs 8,00,000');
    cy.screenshot('step-8-review-consent');
  });
});
