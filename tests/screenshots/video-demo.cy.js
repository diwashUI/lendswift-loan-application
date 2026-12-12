/**
 * Video demonstration walkthrough (submission package, 5-10 minutes).
 * Records against the live deployment. Silent, with on-screen captions.
 * Not part of the regular suite and not committed with the video file.
 */

const TYPE = { delay: 55 };

function caption(text, holdMs = 8500) {
  cy.document().then((doc) => {
    let el = doc.getElementById('demo-caption');
    if (!el) {
      el = doc.createElement('div');
      el.id = 'demo-caption';
      el.style.cssText = [
        'position:fixed', 'left:50%', 'bottom:22px', 'transform:translateX(-50%)',
        'z-index:99999', 'max-width:88%', 'padding:14px 22px', 'border-radius:12px',
        'background:rgba(15,23,42,0.92)', 'color:#fff', 'font:600 20px/1.35 system-ui,sans-serif',
        'text-align:center', 'box-shadow:0 10px 30px rgba(0,0,0,.35)', 'pointer-events:none',
      ].join(';');
      doc.body.appendChild(el);
    }
    el.textContent = text;
  });
  cy.wait(holdMs);
}


function nextStep(label) {
  cy.document().then((doc) => doc.getElementById('demo-caption')?.remove());
  cy.wait(700);
  cy.contains('button', 'Continue').click();
  cy.contains(label);
  cy.wait(800);
}

function scrollTour() {
  cy.scrollTo('bottom', { duration: 1800 });
  cy.wait(2500);
  cy.scrollTo('top', { duration: 1200 });
  cy.wait(1200);
}

function drawOn(canvasSelector) {
  cy.get(canvasSelector).scrollIntoView();
  cy.wait(800);
  cy.get(canvasSelector).then(($canvas) => {
    const rect = $canvas[0].getBoundingClientRect();
    const x = rect.left + 40;
    const y = rect.top + Math.min(90, rect.height - 20);
    let chain = cy.wrap($canvas).trigger('mousedown', { clientX: x, clientY: y, button: 0, which: 1 });
    const points = [[50, -28], [100, 12], [150, -22], [200, 8], [250, -14], [300, 4]];
    points.forEach(([dx, dy]) => {
      chain = chain.trigger('mousemove', { clientX: x + dx, clientY: y + dy });
    });
    cy.document().trigger('mouseup', { clientX: x + 300, clientY: y + 4, button: 0, which: 1 });
  });
  cy.wait(1500);
}

function toFileSpec(buffer, name, mimeType) {
  return { contents: Cypress.Buffer.from(buffer), fileName: name, mimeType };
}
function makeSmallImage(win, name) {
  return new Promise((resolve) => {
    const canvas = win.document.createElement('canvas');
    canvas.width = 800; canvas.height = 600;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#3b82f6'; ctx.fillRect(0, 0, 800, 600);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 42px sans-serif';
    ctx.fillText('Sample document', 180, 300);
    canvas.toBlob(async (blob) => resolve(toFileSpec(await blob.arrayBuffer(), name, 'image/jpeg')), 'image/jpeg', 0.9);
  });
}
function selectFor(docType, file) {
  cy.get(`[data-testid="uploader-${docType}"]`).scrollIntoView();
  cy.get(`[data-testid="uploader-${docType}"] input[type="file"]`).selectFile(file, { force: true });
}
function uploadSmallImage(docType, name) {
  cy.window().then((win) => makeSmallImage(win, name)).then((file) => selectFor(docType, file));
  cy.get(`[data-testid="uploader-${docType}"]`).contains(name);
  cy.wait(1800);
}
function uploadPdf(docType, name) {
  cy.window().then(() => toFileSpec(Cypress.Buffer.from('%PDF-1.4 fake content'), name, 'application/pdf'))
    .then((file) => selectFor(docType, file));
  cy.get(`[data-testid="uploader-${docType}"]`).contains(name);
  cy.wait(1800);
}

describe('LendSwift video demonstration', () => {
  it('walks through the full application', () => {
    cy.viewport(1000, 760);
    cy.clearLocalStorage();
    cy.visit('/');
    cy.contains('Loan Selection');
    caption('LendSwift: multi-step loan application. Live demo, all 8 steps.', 8000);

    // Step 1
    caption('Step 1 of 8: Loan Selection. Personal loan, Rs 8,00,000, 36 months.');
    cy.contains('Personal Loan').click();
    cy.wait(1200);
    cy.get('#loanAmount').type('800000', TYPE);
    cy.wait(1000);
    cy.get('#loanTenure').select('36');
    cy.wait(1000);
    cy.get('#loanPurpose').select('Debt Consolidation');
    cy.contains('Monthly EMI');
    caption('The monthly EMI is calculated live as amount and tenure change.');
    scrollTour();
    nextStep('Step 2 of 8');

    // Auto-save and resume, shown right after the step-change save.
    caption('Drafts auto-save, encrypted, on every step change. Reloading the page now.');
    cy.reload();
    cy.contains('You have a saved application for Personal Loan');
    caption('On return, LendSwift offers to resume the saved application.');
    cy.contains('button', 'Resume application').click();
    cy.contains('Step 2 of 8');
    caption('Resumed exactly where we left off. Checking Step 1 values survived.');
    cy.contains('button', 'Back').click();
    cy.get('#loanAmount').should('have.value', '800000');
    caption('Amount, tenure, and purpose restored from the encrypted draft.');
    scrollTour();
    cy.clearLocalStorage();
    cy.reload();
    cy.contains('Loan Selection');
    caption('Now the complete application, start to submission. Step 1 again, briefly.');
    cy.contains('Personal Loan').click();
    cy.wait(1000);
    cy.get('#loanAmount').type('800000', TYPE);
    cy.get('#loanTenure').select('36');
    cy.get('#loanPurpose').select('Debt Consolidation');
    cy.contains('Monthly EMI');
    cy.wait(2000);
    nextStep('Step 2 of 8');
    caption('Step 2 of 8: Personal Information.');

    cy.get('#firstName').type('Diwash', TYPE);
    cy.get('#lastName').type('Shrestha', TYPE);
    cy.get('#dob').type('1998-05-15');
    cy.contains('Male').click();
    cy.get('#maritalStatus').select('single');
    cy.get('#fatherName').type('Ramesh Shrestha', TYPE);
    cy.get('#motherName').type('Sita Shrestha', TYPE);
    cy.get('#mobile').type('9876543210', TYPE);
    cy.get('#email').type('diwash@example.com', TYPE);
    cy.get('#aadhaar').type('234567890124', TYPE);
    caption('Personal details, contact, and Aadhaar, validated as you type.');
    scrollTour();
    nextStep('Step 3 of 8');

    // Step 3 KYC
    caption('Step 3 of 8: KYC Verification. PAN is verified before continuing.');
    cy.get('#pan').type('ABCPD1234F', TYPE);
    cy.get('#aadhaar').then(($el) => {
      if (!$el.val()) cy.wrap($el).type('234567890124', TYPE);
    });
    cy.get('#voterId').click();
    cy.get('input[type="checkbox"]', { timeout: 8000 }).check();
    cy.contains('Verified ABCPD••••F', { timeout: 8000 }).should('exist');
    caption('PAN verified, shown masked. Identity checks gate the next step.');
    scrollTour();
    nextStep('Step 4 of 8');

    // Step 4 Address
    caption('Step 4 of 8: Address. PIN code fills in the city automatically.');
    cy.get('#addressLine1').type('House no. 12, Sunrise Marg', TYPE);
    cy.get('#pin').type('110001', TYPE);
    cy.get('#city').should('have.value', 'New Delhi');
    cy.wait(1500);
    cy.contains(/^Owned$/).click();
    cy.get('#yearsAtAddress').type('3', TYPE);
    cy.get('input[type="checkbox"]').check();
    caption('Current address, residence type, and years at this address.');
    scrollTour();
    nextStep('Step 5 of 8');

    // Step 5 Employment
    caption('Step 5 of 8: Employment and Income.');
    cy.contains('Salaried').click();
    cy.wait(1000);
    cy.get('#employerName').type('Himalayan Bank Ltd', TYPE);
    cy.get('#designation').type('Software Engineer', TYPE);
    cy.get('#workExperience').type('3', TYPE);
    cy.get('#monthlySalary').type('60000', TYPE);
    cy.get('#salaryAccountBank').select('State Bank of India');
    cy.get('#officeAddress').type('Durbar Marg, Kathmandu', TYPE);
    caption('Income is checked against the EMI for affordability.');
    scrollTour();
    nextStep('Step 6 of 8');

    // Step 6 Co-applicant (triggered above Rs 5,00,000)
    caption('Step 6 of 8: Co-Applicant. Loans over Rs 5,00,000 need one, with signature.');
    cy.get('#name').type('Anisha Shrestha', TYPE);
    cy.contains('Parent').click();
    cy.get('#pan').type('ABCPD1234F', TYPE);
    cy.get('#income').type('40000', TYPE);
    cy.get('input[type="checkbox"]').check();
    drawOn('#coApplicantSignature');
    cy.get('[data-testid="signature-preview"]').should('be.visible');
    caption('Co-applicant details, consent, and e-signature captured on canvas.');
    scrollTour();
    nextStep('Step 7 of 8');

    // Step 7 Documents + signature
    caption('Step 7 of 8: Documents. Uploads are type and size checked.');
    uploadSmallImage('panCopy', 'pan.jpg');
    uploadSmallImage('aadhaarFront', 'aadhaar-front.jpg');
    uploadSmallImage('aadhaarBack', 'aadhaar-back.jpg');
    uploadPdf('salarySlips', 'salary-slip.pdf');
    uploadPdf('bankStatements', 'bank-statement.pdf');
    uploadSmallImage('photo', 'photo.jpg');
    caption('All documents uploaded. Now the applicant e-signature.');
    drawOn('#signature');
    cy.get('[data-testid="signature-preview"]').should('be.visible');
    caption('Signature captured with a live preview before continuing.');
    scrollTour();
    nextStep('Step 8 of 8');

    // Step 8 Review, consent, submit
    caption('Step 8 of 8: Review and Consent. Full summary, masked IDs, edit buttons.');
    cy.contains('Personal Loan');
    cy.contains('Rs 8,00,000');
    cy.scrollTo('bottom', { duration: 2500 });
    cy.wait(3000);
    cy.scrollTo('top', { duration: 1500 });
    cy.wait(1500);
    caption('Four consents are required. Submission is blocked until all are ticked.');
    cy.get('input[type="checkbox"]').check();
    cy.wait(2500);
    scrollTour();
    caption('Submitting the completed application now.');
    cy.document().then((doc) => doc.getElementById('demo-caption')?.remove());
    cy.wait(700);
    cy.contains('button', 'Submit application').click();
    cy.contains('Application submitted');
    cy.contains('Reference number');
    caption('Submitted. A unique reference number is issued and the draft is cleared.', 9000);
    cy.scrollTo('top');
    cy.wait(4000);
  });
});
