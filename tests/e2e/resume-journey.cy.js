/**
 * Regression test: resume a saved draft and complete the journey.
 *
 * Bug (found Dec 11 while recording the video demo): after reloading
 * and resuming a draft, Continue on Step 4 did nothing and showed no
 * error, even with every field filled. The draft record pads steps
 * the applicant had not reached yet with empty objects, and the
 * wizard handed that {} to the step form instead of its defaults.
 * Step 4 fields that render only conditionally (the previous
 * address) stayed undefined and failed validation invisibly.
 *
 * This walks the exact path: fill Steps 1-2, reload, resume at
 * Step 3, then finish all 8 steps to submission. Personal loan of
 * Rs 8,00,000 so Step 6 (Co-Applicant) is part of the journey.
 */

const VALID_AADHAAR = '234567890124';
const VALID_PAN = 'ABCPD1234F';

function continueTo(label) {
  cy.contains('button', 'Continue').click();
  cy.contains(label);
}

function drawOn(canvasSelector) {
  cy.get(canvasSelector).scrollIntoView();
  cy.get(canvasSelector).then(($canvas) => {
    const rect = $canvas[0].getBoundingClientRect();
    const x = rect.left + 40;
    const y = rect.top + Math.min(90, rect.height - 20);
    let chain = cy
      .wrap($canvas)
      .trigger('mousedown', { clientX: x, clientY: y, button: 0, which: 1 });
    const points = [
      [50, -28],
      [100, 12],
      [150, -22],
      [200, 8],
      [250, -14],
      [300, 4],
    ];
    points.forEach(([dx, dy]) => {
      chain = chain.trigger('mousemove', {
        clientX: x + dx,
        clientY: y + dy,
      });
    });
    cy.document().trigger('mouseup', {
      clientX: x + 300,
      clientY: y + 4,
      button: 0,
      which: 1,
    });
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
      async (blob) =>
        resolve(toFileSpec(await blob.arrayBuffer(), name, 'image/jpeg')),
      'image/jpeg',
      0.9,
    );
  });
}

function uploadImage(docType, name) {
  cy.window()
    .then((win) => makeSmallImage(win, name))
    .then((file) => {
      cy.get(`[data-testid="uploader-${docType}"] input[type="file"]`).selectFile(
        file,
        { force: true },
      );
    });
  cy.get(`[data-testid="uploader-${docType}"]`).contains(name);
}

function uploadPdf(docType, name) {
  cy.window()
    .then(() =>
      toFileSpec(
        Cypress.Buffer.from('%PDF-1.4 fake content'),
        name,
        'application/pdf',
      ),
    )
    .then((file) => {
      cy.get(`[data-testid="uploader-${docType}"] input[type="file"]`).selectFile(
        file,
        { force: true },
      );
    });
  cy.get(`[data-testid="uploader-${docType}"]`).contains(name);
}

describe('Resume a draft and complete the application', () => {
  it('resumes at Step 3 and submits through all 8 steps', () => {
    cy.visit('/');

    // Step 1: Personal loan above the co-applicant threshold.
    cy.contains('Personal Loan').click();
    cy.get('#loanAmount').type('800000');
    cy.get('#loanTenure').select('36');
    cy.get('#loanPurpose').select('Debt Consolidation');
    continueTo('Step 2 of 8');

    // Step 2: personal information.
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
    continueTo('Step 3 of 8');

    // The step change auto-saved the draft; Steps 4-8 are untouched
    // padding in that record, which is what triggered the bug.
    cy.window().should((win) => {
      expect(win.localStorage.getItem('lendswift_draft_personal')).to.not.equal(
        null,
      );
    });
    cy.reload();
    cy.contains('You have a saved application for Personal Loan');
    cy.contains('button', 'Resume application').click();
    cy.contains('Step 3 of 8');

    // Step 3: KYC, PAN verified.
    cy.get('#pan').type(VALID_PAN);
    // Pre-filled from Step 2 and shown masked.
    cy.get('#aadhaar').should('have.value', '•••• •••• 0124');
    cy.get('#voterId').click();
    cy.get('input[type="checkbox"]').check();
    cy.contains('Verified ABCPD••••F', { timeout: 8000 }).should('exist');
    continueTo('Step 4 of 8');

    // Step 4: Address. This Continue silently did nothing before
    // the fix, with no validation error anywhere on the page.
    cy.get('#addressLine1').type('House no. 12, Sunrise Marg');
    cy.get('#pin').type('110001');
    cy.get('#city').should('have.value', 'New Delhi');
    cy.contains(/^Owned$/).click();
    cy.get('#yearsAtAddress').type('3');
    cy.get('input[type="checkbox"]').check();
    continueTo('Step 5 of 8');

    // Step 5: Employment.
    cy.contains('Salaried').click();
    cy.get('#employerName').type('Himalayan Bank Ltd');
    cy.get('#designation').type('Software Engineer');
    cy.get('#workExperience').type('3');
    cy.get('#monthlySalary').type('60000');
    cy.get('#salaryAccountBank').select('State Bank of India');
    cy.get('#officeAddress').type('Durbar Marg, Kathmandu');
    continueTo('Step 6 of 8');

    // Step 6: Co-applicant with e-signature.
    cy.get('#name').type('Anisha Shrestha');
    cy.contains('Parent').click();
    cy.get('#pan').type(VALID_PAN);
    cy.get('#income').type('40000');
    cy.get('input[type="checkbox"]').check();
    drawOn('#coApplicantSignature');
    cy.get('[data-testid="signature-preview"]').should('be.visible');
    continueTo('Step 7 of 8');

    // Step 7: Documents and applicant e-signature.
    uploadImage('panCopy', 'pan.jpg');
    uploadImage('aadhaarFront', 'aadhaar-front.jpg');
    uploadImage('aadhaarBack', 'aadhaar-back.jpg');
    uploadPdf('salarySlips', 'salary-slip.pdf');
    uploadPdf('bankStatements', 'bank-statement.pdf');
    uploadImage('photo', 'photo.jpg');
    drawOn('#signature');
    cy.get('[data-testid="signature-preview"]').should('be.visible');
    continueTo('Step 8 of 8');

    // Step 8: Review, consents, submit.
    cy.contains('Rs 8,00,000');
    cy.get('input[type="checkbox"]').check();
    cy.contains('button', 'Submit application').click();
    cy.contains('Application submitted');
    cy.contains('Reference number');
  });
});
