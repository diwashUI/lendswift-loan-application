/**
 * Tests for Steps 7 (Documents & E-Signature) and 8 (Review & Consent),
 * Day 11. The Day 7 upload and Day 8 signature harness specs are gone
 * with the harnesses; their coverage lives here now, exercised through
 * the real wizard instead of a dev page.
 *
 * Step 7: the right document cards for the applicant's loan and
 * employment, the PAN copy optional once Step 3 verified the PAN,
 * uploads with compression, validation, removal and drag-drop, the
 * signature pad, and empty-submit errors. Step 8: the review summary
 * with Edit buttons, the four consents, the additional high-EMI
 * consent, and a full submit that records a UUID reference and clears
 * the draft.
 *
 * Files are built in the app window (canvas needs the browser) and
 * handed to selectFile as { contents, fileName, mimeType }: a File
 * object created in the app window does not survive the trip to
 * selectFile, it arrives as {}.
 *
 * Drawing is simulated with mouse events, as in steps-5-6.cy.js:
 * signature_pad needs mousedown / mousemove / mouseup with
 * which === 1, or the stroke never ends and onEnd never fires.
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

/** Fill Step 3; the PAN check is still running when this returns. */
function fillStep3() {
  cy.get('#pan').type(VALID_PAN);
  cy.get('#voterId').click();
  cy.get('input[type="checkbox"]').check();
}

/**
 * Fill Step 3 and wait until the PAN check has finished: only then
 * is panVerified stored, and only then is the PAN copy optional on
 * Step 7. A fast Continue would leave the check unfinished and the
 * copy mandatory, which is honest, but not what this test needs.
 */
function fillStep3Verified() {
  fillStep3();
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

/** Fill Step 5 as Salaried; salary defaults above every EMI used here. */
function fillStep5Salaried({ salary = '60000' } = {}) {
  cy.contains('Salaried').click();
  cy.get('#employerName').type('Himalayan Bank Ltd');
  cy.get('#designation').type('Software Engineer');
  cy.get('#workExperience').type('3');
  cy.get('#monthlySalary').type(salary);
  cy.get('#salaryAccountBank').select('State Bank of India');
  cy.get('#officeAddress').type('Durbar Marg, Kathmandu');
}

function goToStep7({ salary = '60000', verifiedPan = false } = {}) {
  cy.visit('/');
  fillStep1Personal();
  cy.contains('button', 'Continue').click();
  fillStep2();
  cy.contains('button', 'Continue').click();
  if (verifiedPan) fillStep3Verified();
  else fillStep3();
  cy.contains('button', 'Continue').click();
  fillStep4();
  cy.contains('button', 'Continue').click();
  fillStep5Salaried({ salary });
  cy.contains('button', 'Continue').click();
  // Personal Rs 5,00,000 has no Step 6, so 7 steps in all and
  // Documents is the 6th.
  cy.contains('Step 6 of 7');
}

function toFileSpec(buffer, name, mimeType) {
  return { contents: Cypress.Buffer.from(buffer), fileName: name, mimeType };
}

/** A small solid-colour JPEG: under 2 MB and under 1200 px wide, so no compression. */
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

/**
 * A large noise PNG: random pixels barely compress, so the file lands
 * between 2 MB and 5 MB. Tries 1200x900 first, then 1400x1050, and
 * fails loudly if neither lands in range.
 */
function makeLargeImage(win, name) {
  const sizes = [
    [1200, 900],
    [1400, 1050],
  ];
  const trySize = ([width, height]) =>
    new Promise((resolve) => {
      const canvas = win.document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      const imageData = ctx.createImageData(width, height);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        data[i] = Math.floor(Math.random() * 256);
        data[i + 1] = Math.floor(Math.random() * 256);
        data[i + 2] = Math.floor(Math.random() * 256);
        data[i + 3] = 255;
      }
      ctx.putImageData(imageData, 0, 0);
      canvas.toBlob(
        async (blob) => resolve(toFileSpec(await blob.arrayBuffer(), name, 'image/png')),
        'image/png',
      );
    });
  return trySize(sizes[0]).then((file) => {
    if (file.contents.length > 2 * MB && file.contents.length < 4.8 * MB) return file;
    return trySize(sizes[1]).then((bigger) => {
      if (bigger.contents.length > 2 * MB && bigger.contents.length < 4.8 * MB) return bigger;
      throw new Error(
        `large test image landed at ${file.contents.length} / ${bigger.contents.length} bytes, expected 2-4.8 MB`,
      );
    });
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

/** Draw a short squiggle on the pad's canvas. */
function drawSignature(canvasSelector = '#signature') {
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

/** Upload every mandatory document for a Personal Salaried loan. */
function fillStep7Documents({ withPanCopy = true } = {}) {
  if (withPanCopy) uploadSmallImage('panCopy', 'pan.jpg');
  uploadSmallImage('aadhaarFront', 'aadhaar-front.jpg');
  uploadSmallImage('aadhaarBack', 'aadhaar-back.jpg');
  uploadPdf('salarySlips', 'salary-slip.pdf');
  uploadPdf('bankStatements', 'bank-statement.pdf');
  uploadSmallImage('photo', 'photo.jpg');
  drawSignature();
}

/** Fill Step 7 and continue to Step 8. */
function goToStep8(options = {}) {
  goToStep7(options);
  fillStep7Documents(options);
  cy.contains('button', 'Continue').click();
  cy.contains('Step 7 of 7');
}

describe('Step 7 - Documents', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    goToStep7();
  });

  it('shows the right document cards for a Personal Salaried loan', () => {
    cy.get('[data-testid="uploader-panCopy"]').should('exist');
    cy.get('[data-testid="uploader-aadhaarFront"]').should('exist');
    cy.get('[data-testid="uploader-aadhaarBack"]').should('exist');
    cy.get('[data-testid="uploader-salarySlips"]').should('exist');
    cy.get('[data-testid="uploader-bankStatements"]').should('exist');
    cy.get('[data-testid="uploader-photo"]').should('exist');
    cy.get('[data-testid="uploader-itr"]').should('not.exist');
    cy.get('[data-testid="uploader-propertyDocuments"]').should('not.exist');
    cy.get('[data-testid="uploader-businessRegistration"]').should('not.exist');
    cy.get('[data-testid="uploader-gstReturns"]').should('not.exist');
  });

  it('shows validation errors when continued empty', () => {
    cy.contains('button', 'Continue').click();
    cy.contains('PAN Card Copy is required');
    cy.contains('Aadhaar Card Front is required');
    cy.contains('Aadhaar Card Back is required');
    cy.contains('Salary Slips is required');
    cy.contains('Bank Statements is required');
    cy.contains('Photograph is required');
    cy.contains('Sign in the box above to continue.');
  });

  it('uploads a small photo with a thumbnail and no compression note', () => {
    uploadSmallImage('photo', 'small-photo.jpg');
    cy.get('[data-testid="uploader-photo"]').within(() => {
      cy.get('img[alt="small-photo.jpg"]').should('exist');
      cy.contains('Compressed from').should('not.exist');
      cy.contains('Uploaded · 1 file');
    });
  });

  it('compresses a 3 MB image under 2 MB and shows both sizes', () => {
    cy.window().then((win) => makeLargeImage(win, 'big-scan.png')).then((file) => {
      expect(file.contents.length).to.be.greaterThan(2 * MB);
      selectFor('panCopy', file);
    });
    cy.get('[data-testid="uploader-panCopy"]').within(() => {
      cy.contains('big-scan.png');
      cy.contains('Compressed from').invoke('text').then((text) => {
        const from = /from ([\d.]+) (KB|MB)/.exec(text);
        const to = /to ([\d.]+) (KB|MB)/.exec(text);
        assert.isNotNull(from, 'original size shown');
        assert.isNotNull(to, 'compressed size shown');
        const bytes = (m) => parseFloat(m[1]) * (m[2] === 'MB' ? MB : 1024);
        expect(bytes(from)).to.be.greaterThan(2 * MB);
        expect(bytes(to)).to.be.lessThan(2 * MB);
      });
    });
  });

  it('shows a progress bar while the upload runs', () => {
    cy.window().then((win) => makeLargeImage(win, 'progress.png')).then((file) => {
      selectFor('panCopy', file);
    });
    cy.get('[data-testid="uploader-panCopy"] [role="progressbar"]').should('exist');
    cy.get('[data-testid="uploader-panCopy"]').contains('progress.png');
  });

  it('uploads a PDF with a PDF badge and filename, never compressed', () => {
    uploadPdf('salarySlips', 'salary-slip.pdf');
    cy.get('[data-testid="uploader-salarySlips"]').within(() => {
      cy.contains('PDF');
      cy.get('img').should('not.exist');
      cy.contains('Compressed from').should('not.exist');
    });
  });

  it('rejects a text file with the accepted-formats message', () => {
    cy.window().then((win) => makeFile(win, 'notes.txt', 'text/plain', 'hello')).then((file) => {
      selectFor('panCopy', file);
    });
    cy.get('[data-testid="uploader-panCopy"]').within(() => {
      cy.get('[role="alert"]').contains('Only PDF, JPG, PNG files are allowed for PAN Card Copy.');
      cy.contains('notes.txt').should('not.exist');
    });
  });

  it('rejects an image for salary slips, which take PDF only', () => {
    cy.window().then((win) => makeSmallImage(win, 'slip.jpg')).then((file) => {
      selectFor('salarySlips', file);
    });
    cy.get('[data-testid="uploader-salarySlips"]').within(() => {
      cy.get('[role="alert"]').contains('Only PDF files are allowed for Salary Slips.');
    });
  });

  it('rejects a photo over the 2 MB photo limit', () => {
    cy.window().then((win) => makeLargeImage(win, 'huge-photo.png')).then((file) => {
      expect(file.contents.length).to.be.greaterThan(2 * MB);
      selectFor('photo', file);
    });
    cy.get('[data-testid="uploader-photo"]').within(() => {
      cy.get('[role="alert"]').contains('the limit for Photograph is 2.0 MB');
      cy.contains('Not uploaded');
      cy.get('ul').should('not.exist');
    });
  });

  it('allows 3 files per type and rejects a fourth', () => {
    cy.window().then((win) =>
      Promise.all([
        makeSmallImage(win, 'one.jpg'),
        makeSmallImage(win, 'two.jpg'),
        makeSmallImage(win, 'three.jpg'),
        makeSmallImage(win, 'four.jpg'),
      ]),
    ).then(([one, two, three, four]) => {
      selectFor('photo', one);
      cy.contains('one.jpg');
      selectFor('photo', two);
      cy.contains('two.jpg');
      selectFor('photo', three);
      cy.contains('three.jpg');
      selectFor('photo', four);
    });
    cy.get('[data-testid="uploader-photo"]').within(() => {
      cy.get('[role="alert"]').contains('You can upload at most 3 files for Photograph.');
      cy.contains('four.jpg').should('not.exist');
    });
  });

  it('removes a file when Remove is clicked', () => {
    uploadSmallImage('photo', 'remove-me.jpg');
    cy.get('[data-testid="uploader-photo"]').within(() => {
      cy.contains('button', 'Remove').click();
      cy.contains('remove-me.jpg').should('not.exist');
      cy.contains('Not uploaded');
    });
  });

  it('accepts a file dropped onto the dropzone', () => {
    cy.window().then((win) => makeSmallImage(win, 'dropped.jpg')).then((file) => {
      cy.get('[data-testid="uploader-photo-dropzone"]').selectFile(file, {
        action: 'drag-drop',
        force: true,
      });
    });
    cy.get('[data-testid="uploader-photo"]').contains('dropped.jpg');
  });

  it('drawing a signature marks it signed and shows a blurred preview', () => {
    drawSignature();
    cy.get('[data-testid="signature-preview"]')
      .should('be.visible')
      .and('have.class', 'blur-md');
  });

  it('revealing the preview removes the blur, hiding restores it', () => {
    drawSignature();
    cy.contains('button', 'Show signature').click();
    cy.get('[data-testid="signature-preview"]').should('not.have.class', 'blur-md');
    cy.contains('button', 'Hide signature').click();
    cy.get('[data-testid="signature-preview"]').should('have.class', 'blur-md');
  });

  it('Clear signature wipes the pad and the stored value', () => {
    drawSignature();
    cy.get('[data-testid="signature-preview"]').should('exist');
    cy.contains('button', 'Clear signature').click();
    cy.get('[data-testid="signature-preview"]').should('not.exist');
    cy.contains('button', 'Continue').click();
    cy.contains('Sign in the box above to continue.');
  });

  it('accepts a complete Step 7 and advances to Review', () => {
    fillStep7Documents();
    cy.contains('button', 'Continue').click();
    cy.contains('Step 7 of 7');
    cy.contains('Review & Consent');
  });
});

describe('Step 7 - PAN copy optional when the PAN was verified', () => {
  it('labels the PAN copy optional and lets Step 7 pass without it', () => {
    cy.clearLocalStorage();
    goToStep7({ verifiedPan: true });
    cy.contains('Your PAN was verified in the KYC step, so the PAN copy is optional.');
    cy.contains('Optional: your PAN was already verified.');
    fillStep7Documents({ withPanCopy: false });
    cy.contains('button', 'Continue').click();
    cy.contains('Step 7 of 7');
  });
});

describe('Step 8 - Review & Consent', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    goToStep8();
  });

  it('shows the review summary with masked PAN and Aadhaar', () => {
    cy.contains('Personal Loan');
    cy.contains('Rs 5,00,000');
    cy.contains('Diwash Shrestha');
    cy.contains('•••• •••• 0124');
    cy.contains('ABCPD••••F');
    cy.contains('Himalayan Bank Ltd');
    cy.contains('Rs 60,000');
    cy.contains('Rs 16,251');
    cy.get('[data-testid="review-signature"]').should('be.visible');
  });

  it('Edit jumps back to that step and back again', () => {
    cy.get('section[aria-label="Loan Selection summary"]')
      .contains('button', 'Edit')
      .click();
    cy.contains('Step 1 of 7');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 2 of 7');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 3 of 7');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 4 of 7');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 5 of 7');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 6 of 7');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 7 of 7');
  });

  it('blocks submit until all four consents are ticked', () => {
    cy.contains('button', 'Submit application').click();
    cy.contains('Please confirm: I confirm the information I have given is accurate');
    cy.contains('Please confirm: I consent to a CIBIL / Equifax credit check');
    cy.contains('Please confirm: I agree to the loan terms and conditions');
    cy.contains('Please confirm: I agree to be contacted by SMS, email and WhatsApp');
    cy.contains('Application submitted').should('not.exist');
  });

  it('submits a complete application, records a UUID reference and clears the draft', () => {
    // The draft exists before submitting: the step-change save wrote it.
    cy.wait(500);
    cy.window().then((win) => {
      expect(win.localStorage.getItem('lendswift_draft_personal')).to.not.equal(null);
    });
    cy.get('input[type="checkbox"]').check();
    cy.contains('button', 'Submit application').click();
    cy.contains('Application submitted');
    cy.contains('Reference number');
    // The reference lives in its own mono element; read it directly
    // rather than matching against the whole panel's text.
    cy.get('p.font-mono')
      .invoke('text')
      .then((text) => {
        const reference = text.trim();
        expect(reference, 'reference number is a UUID').to.match(UUID_RE);
        cy.window().then((win) => {
          const stored = JSON.parse(win.localStorage.getItem('lendswift_submitted'));
          expect(stored.referenceNumber).to.equal(reference);
          expect(stored.loanType).to.equal('personal');
          expect(win.localStorage.getItem('lendswift_draft_personal')).to.equal(null);
        });
      });
    // Reloading starts fresh: the submitted draft is gone for good.
    cy.reload();
    cy.contains('Loan Selection');
    cy.contains('You have a saved application').should('not.exist');
  });
});

describe('Step 8 - EMI over 50% of income needs the additional consent', () => {
  it('shows the extra consent, blocks without it, submits with it', () => {
    cy.clearLocalStorage();
    // Salary Rs 20,000 against an EMI of Rs 16,251: 81% of income.
    goToStep8({ salary: '20000' });
    cy.contains('over half of your monthly income');
    cy.contains('I understand my EMI is over 50% of my monthly income and still want to apply');
    // Tick only the four mandatory consents, not the extra one.
    cy.contains('label', 'I confirm the information I have given is accurate')
      .find('input[type="checkbox"]')
      .check();
    cy.contains('label', 'I consent to a CIBIL / Equifax credit check')
      .find('input[type="checkbox"]')
      .check();
    cy.contains('label', 'I agree to the loan terms and conditions')
      .find('input[type="checkbox"]')
      .check();
    cy.contains('label', 'I agree to be contacted by SMS, email and WhatsApp')
      .find('input[type="checkbox"]')
      .check();
    cy.contains('button', 'Submit application').click();
    cy.contains('Please confirm: I understand my EMI is over 50%');
    cy.contains('Application submitted').should('not.exist');
    cy.contains('label', 'I understand my EMI is over 50% of my monthly income')
      .find('input[type="checkbox"]')
      .check();
    cy.contains('button', 'Submit application').click();
    cy.contains('Application submitted');
  });
});
