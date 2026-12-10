import 'cypress-real-events';

/**
 * The 15 required E2E journeys, Part E of the brief (Day 12).
 * Journeys 9-15; 1-8 live in required-journeys.cy.js.
 *
 * (9) Step 6 visibility P0 — Personal 4L hides it, 8L shows it.
 * (10) Upload + compression P1 — a 3 MB image lands under 2 MB.
 * (11) E-signature P1 — drawing marks the step signed.
 * (12) Auto-save + resume P0 — reload mid-flow, resume, data kept.
 * (13) Keyboard nav P1 — real trusted key events (cypress-real-events):
 *       arrows move the radio cards, Tab moves focus, Enter on the
 *       focused Continue advances, focus follows each new step.
 *       Plain Cypress synthetic keys cannot drive this: they toggle
 *       the DOM radio without firing the click React listens for,
 *       so form state never updates (found Dec 10, scratch spec).
 * (14) Rapid nav stress P1 — 10 fast Continues, no duplicates.
 * (15) Cross-step dependency P0 — raising the amount 3L to 8L
 *       inserts Step 6 and the step count grows from 7 to 8.
 */

const MB = 1024 * 1024;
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

function fillStep5Salaried() {
  cy.contains('Salaried').click();
  cy.get('#employerName').type('Himalayan Bank Ltd');
  cy.get('#designation').type('Software Engineer');
  cy.get('#workExperience').type('3');
  cy.get('#monthlySalary').type('60000');
  cy.get('#salaryAccountBank').select('State Bank of India');
  cy.get('#officeAddress').type('Durbar Marg, Kathmandu');
}

/** Reach Step 7 for a Personal loan of the given amount. */
function goToStep7(amount = '500000') {
  cy.visit('/');
  fillStep1Personal(amount);
  cy.contains('button', 'Continue').click();
  fillStep2();
  cy.contains('button', 'Continue').click();
  fillStep3();
  cy.contains('button', 'Continue').click();
  fillStep4();
  cy.contains('button', 'Continue').click();
  fillStep5Salaried();
  cy.contains('button', 'Continue').click();
  if (Number(amount) > 500000) {
    cy.contains('Step 6 of 8');
    cy.get('#name').type('Anisha Shrestha');
    cy.contains('Parent').click();
    cy.get('#pan').type('ABCPD1234F');
    cy.get('#income').type('40000');
    cy.get('input[type="checkbox"]').check();
    drawSignature('#coApplicantSignature');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 7 of 8');
  } else {
    cy.contains('Step 6 of 7');
  }
}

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

/**
 * A large noise PNG: random pixels barely compress, so the file lands
 * between 2 MB and 5 MB. Tries 1200x900 first, then 1400x1050.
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

describe('Required journeys 9-12', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
  });

  it('9 (P0) Step 6 is hidden at 4L and visible at 8L for a Personal loan', () => {
    cy.visit('/');
    fillStep1Personal('400000');
    cy.contains('button', 'Continue').click();
    fillStep2();
    cy.contains('button', 'Continue').click();
    fillStep3();
    cy.contains('button', 'Continue').click();
    fillStep4();
    cy.contains('button', 'Continue').click();
    fillStep5Salaried();
    cy.contains('button', 'Continue').click();
    cy.contains('Step 6 of 7');
    cy.contains('Documents');
    cy.contains('Co-Applicant').should('not.exist');

    cy.clearLocalStorage();
    goToStep7('800000');
    cy.contains('Step 7 of 8');
    cy.contains('Documents');
  });

  it('10 (P1) a 3 MB image uploads compressed under 2 MB with both sizes shown', () => {
    goToStep7();
    cy.window().then((win) => makeLargeImage(win, 'big-scan.png')).then((file) => {
      expect(file.contents.length).to.be.greaterThan(2 * MB);
      cy.get('[data-testid="uploader-panCopy"] input[type="file"]').selectFile(file, { force: true });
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

  it('11 (P1) drawing a signature marks it signed and it survives back-nav', () => {
    goToStep7();
    uploadSmallImage('panCopy', 'pan.jpg');
    uploadSmallImage('aadhaarFront', 'aadhaar-front.jpg');
    uploadSmallImage('aadhaarBack', 'aadhaar-back.jpg');
    uploadPdf('salarySlips', 'salary-slip.pdf');
    uploadPdf('bankStatements', 'bank-statement.pdf');
    uploadSmallImage('photo', 'photo.jpg');
    drawSignature('#signature');
    cy.get('[data-testid="signature-preview"]').should('be.visible');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 7 of 7');
    cy.contains('button', 'Back').click();
    cy.get('[data-testid="signature-preview"]').should('exist');
  });

  it('12 (P0) auto-save survives a reload and resumes mid-flow with data kept', () => {
    cy.visit('/');
    fillStep1Personal();
    cy.contains('button', 'Continue').click();
    fillStep2();
    cy.contains('button', 'Continue').click();
    cy.contains('Step 3 of 7');
    cy.window().should((win) => {
      expect(win.localStorage.getItem('lendswift_draft_personal')).to.not.equal(null);
    });
    cy.reload();
    cy.contains('You have a saved application for Personal Loan');
    cy.contains('button', 'Resume application').click();
    cy.contains('Step 3 of 7');
    cy.contains('button', 'Back').click();
    cy.get('#firstName').should('have.value', 'Diwash');
    cy.get('#email').should('have.value', 'diwash@example.com');
  });
});

describe('Required journey 13 - keyboard navigation', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
    cy.visit('/');
  });

  it('13 (P1) arrows move the loan-type radio, Tab moves focus, Enter advances', () => {
    // The first field is focused on load (useFocusFirstField hook).
    cy.focused().should('have.id', 'loanType-personal');
    cy.get('#loanType-personal').click();
    // ArrowDown moves the radio selection to Home Loan natively and
    // the form state follows: Home tenures (60+) appear.
    cy.get('#loanType-personal').realPress('ArrowDown');
    cy.get('#loanType-home').should('be.checked');
    cy.get('#loanTenure')
      .find('option')
      .then(($options) => {
        const values = [...$options].map((o) => o.value);
        expect(values, 'Home tenures listed').to.include('60');
      });
    // ArrowUp back to Personal restores the Personal tenures.
    cy.get('#loanType-home').realPress('ArrowUp');
    cy.get('#loanType-personal').should('be.checked');
    cy.get('#loanTenure')
      .find('option')
      .then(($options) => {
        const values = [...$options].map((o) => o.value);
        expect(values, 'Personal tenures listed').to.include('36');
      });
    cy.get('#loanAmount').type('500000');
    cy.get('#loanTenure').select('36');
    cy.get('#loanPurpose').select('Debt Consolidation');
    // Enter on the focused Continue advances the step.
    cy.contains('button', 'Continue').focus().realPress('Enter');
    cy.contains('Step 2 of 7');
    // Focus moves to the first field of the new step, Tab to the next.
    cy.focused().should('have.id', 'firstName');
    cy.realPress('Tab');
    cy.focused().should('have.id', 'lastName');
  });

  it('13 (P1) every Step 1 and Step 2 field has a visible label', () => {
    ['loanAmount', 'loanTenure', 'loanPurpose', 'referralCode'].forEach((id) => {
      cy.get(`label[for="${id}"]`).should('exist');
    });
    fillStep1Personal();
    cy.contains('button', 'Continue').click();
    ['firstName', 'lastName', 'dob', 'fatherName', 'motherName', 'mobile', 'email', 'aadhaar'].forEach(
      (id) => {
        cy.get(`label[for="${id}"]`).should('exist');
      },
    );
    cy.get('fieldset').contains('Gender');
    cy.get('label[for="maritalStatus"]').should('exist');
  });
});

describe('Required journeys 14-15 - stress and cross-step', () => {
  beforeEach(() => {
    cy.clearLocalStorage();
  });

  it('14 (P1) ten fast Continues advance exactly once, no duplicate steps', () => {
    cy.visit('/');
    fillStep1Personal();
    const button = cy.contains('button', 'Continue');
    for (let i = 0; i < 10; i += 1) {
      button.click({ force: true });
    }
    cy.contains('Step 2 of 7');
    cy.get('#firstName').should('exist');
    // No second copy of the step rendered, no crash banner.
    cy.get('h1').filter(':contains("Personal Info")').should('have.length', 1);
    // Rapid Back then Continue also lands cleanly.
    for (let i = 0; i < 5; i += 1) {
      cy.contains('button', 'Back').click({ force: true });
      cy.contains('button', 'Continue').click({ force: true });
    }
    cy.contains('Step 2 of 7');
  });

  it('15 (P0) raising the amount from 3L to 8L inserts Step 6 and grows the total to 8', () => {
    cy.visit('/');
    fillStep1Personal('300000');
    cy.contains('button', 'Continue').click();
    fillStep2();
    cy.contains('button', 'Continue').click();
    fillStep3();
    cy.contains('button', 'Continue').click();
    fillStep4();
    cy.contains('button', 'Continue').click();
    fillStep5Salaried();
    cy.contains('button', 'Continue').click();
    cy.contains('Step 6 of 7');
    cy.contains('Documents');
    // Go back to Step 1 and raise the amount past the threshold.
    cy.contains('button', 'Back').click();
    cy.contains('button', 'Back').click();
    cy.contains('button', 'Back').click();
    cy.contains('button', 'Back').click();
    cy.contains('button', 'Back').click();
    cy.contains('Step 1 of 7');
    cy.get('#loanAmount').clear().type('800000');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 2 of 8');
    // Step 2 kept its values across the amount change.
    cy.get('#firstName').should('have.value', 'Diwash');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 3 of 8');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 4 of 8');
    cy.contains('button', 'Continue').click();
    cy.contains('Step 5 of 8');
    cy.contains('button', 'Continue').click();
    // Step 6 is now inserted between Employment and Documents.
    cy.contains('Step 6 of 8');
    cy.contains('Co-Applicant');
  });
});
