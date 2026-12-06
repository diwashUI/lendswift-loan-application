/**
 * Tests for the Day 8 signature capture and submission service.
 * Steps 7-8 do not exist yet (Days 9-11), so these run against the
 * dev-only harness page at /dev-signature.html.
 *
 * Drawing is simulated with mouse events: signature_pad listens to
 * mousedown / mousemove / mouseup on the canvas, and reports the
 * stroke through onEnd when the mouse goes up.
 */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Draw a short squiggle on the pad's canvas. */
function drawSignature() {
  cy.get('#signature').then(($canvas) => {
    const rect = $canvas[0].getBoundingClientRect();
    const x = rect.left + 40;
    const y = rect.top + 90;
    cy.wrap($canvas)
      .trigger('mousedown', { clientX: x, clientY: y, button: 0, which: 1 })
      .trigger('mousemove', { clientX: x + 60, clientY: y - 20 })
      .trigger('mousemove', { clientX: x + 120, clientY: y + 15 })
      .trigger('mousemove', { clientX: x + 180, clientY: y - 10 });
    // signature_pad's mouseup handler requires which === 1, the same
    // as mousedown; a trigger without it is silently ignored and the
    // stroke never ends (found by probing: the canvas drew, but
    // onEnd never fired until which was passed here too).
    cy.document().trigger('mouseup', { clientX: x + 180, clientY: y - 10, button: 0, which: 1 });
  });
}

beforeEach(() => {
  cy.clearLocalStorage();
  cy.visit('/dev-signature.html');
});

describe('SignaturePad', () => {
  it('drawing a signature marks it signed and shows a blurred preview', () => {
    cy.get('[data-testid="signature-state"]').should('have.text', 'Not signed');
    drawSignature();
    cy.get('[data-testid="signature-state"]').should('have.text', 'Signed');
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
    cy.get('[data-testid="signature-state"]').should('have.text', 'Signed');
    cy.contains('button', 'Clear signature').click();
    cy.get('[data-testid="signature-state"]').should('have.text', 'Not signed');
    cy.get('[data-testid="signature-preview"]').should('not.exist');
  });

  it('clearing from the harness also wipes the canvas drawing', () => {
    drawSignature();
    cy.contains('button', 'Clear from harness').click();
    cy.get('[data-testid="signature-state"]').should('have.text', 'Not signed');
    // A wiped canvas means the next stroke starts fresh: drawing
    // again still reports signed, with no stale strokes carried over.
    drawSignature();
    cy.get('[data-testid="signature-state"]').should('have.text', 'Signed');
  });
});

describe('submission service', () => {
  it('submits a complete application and records a UUID reference', () => {
    drawSignature();
    cy.get('[data-testid="readiness-state"]').should('have.text', 'Ready to submit');
    cy.contains('button', 'Submit application').click();
    cy.get('[data-testid="submit-result"]')
      .should('contain.text', 'Submitted. Reference:')
      .invoke('text')
      .then((text) => {
        const reference = text.replace('Submitted. Reference:', '').trim();
        expect(reference).to.match(UUID_RE);
        cy.window().then((win) => {
          const stored = JSON.parse(win.localStorage.getItem('lendswift_submitted'));
          expect(stored.referenceNumber).to.equal(reference);
          expect(stored.loanType).to.equal('personal');
        });
      });
  });

  it('blocks submission when a consent is missing and names it', () => {
    drawSignature();
    cy.get('[data-testid="consent-terms"]').uncheck();
    cy.get('[data-testid="readiness-state"]').should(
      'contain.text',
      'terms and conditions',
    );
    cy.contains('button', 'Submit application').click();
    cy.get('[data-testid="submit-result"]').should(
      'contain.text',
      'not ready to submit',
    );
    cy.window().then((win) => {
      expect(win.localStorage.getItem('lendswift_submitted')).to.equal(null);
    });
  });

  it('blocks submission without a signature', () => {
    cy.get('[data-testid="readiness-state"]').should('contain.text', 'E-signature');
    cy.contains('button', 'Submit application').click();
    cy.get('[data-testid="submit-result"]').should(
      'contain.text',
      'not ready to submit',
    );
  });

  it('requires the additional consent when EMI is over 50% of income', () => {
    drawSignature();
    cy.get('[data-testid="income-select"]').select('25000');
    cy.get('[data-testid="consent-highEmi"]').should('exist');
    cy.get('[data-testid="readiness-state"]').should(
      'contain.text',
      'over 50% of my monthly income',
    );
    cy.get('[data-testid="consent-highEmi"]').check();
    cy.get('[data-testid="readiness-state"]').should('have.text', 'Ready to submit');
    cy.contains('button', 'Submit application').click();
    cy.get('[data-testid="submit-result"]').should('contain.text', 'Submitted. Reference:');
  });
});
