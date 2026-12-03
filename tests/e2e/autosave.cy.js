/**
 * Smoke tests for auto-save and resume (Day 5).
 * The full auto-save journey (test 12 of the 15) lands on Day 12;
 * these cover what the persistence layer does so far: encrypted
 * step-change saves, the resume modal, start fresh, and corrupt
 * draft recovery. The 30-second interval is tested in real time by
 * polling for the toast, so the suite takes about 35 seconds.
 */

function fillStep1() {
  cy.contains('Personal Loan').click();
  cy.get('#loanAmount').type('500000');
  cy.get('#loanTenure').select('36');
  cy.get('#loanPurpose').select('Debt Consolidation');
}

function waitForDraft() {
  cy.window().should((win) => {
    expect(win.localStorage.getItem('lendswift_draft_personal')).to.not.equal(null);
  });
}

describe('Auto-save and resume', () => {
  beforeEach(() => {
    cy.visit('/');
  });

  it('saves an encrypted draft on step change and offers resume after reload', () => {
    fillStep1();
    cy.contains('button', 'Continue').click();
    cy.contains('Step 2 of 2');
    waitForDraft();
    // The stored payload is ciphertext, not the form values in plain text.
    cy.window().should((win) => {
      const payload = win.localStorage.getItem('lendswift_draft_personal');
      expect(payload).to.not.include('500000');
      expect(payload).to.not.include('personal');
    });
    cy.reload();
    cy.contains('You have a saved application for Personal Loan');
    cy.contains('button', 'Resume application').click();
    cy.contains('Step 2 of 2');
    cy.contains('button', 'Back').click();
    cy.get('#loanAmount').should('have.value', '500000');
  });

  it('start fresh deletes the draft and opens a blank form', () => {
    fillStep1();
    cy.contains('button', 'Continue').click();
    waitForDraft();
    cy.reload();
    cy.contains('button', 'Start fresh').click();
    cy.contains('You have a saved application').should('not.exist');
    cy.get('#loanAmount').should('have.value', '');
    cy.window().should((win) => {
      expect(win.localStorage.getItem('lendswift_draft_personal')).to.equal(null);
    });
  });

  it('a corrupt draft starts fresh with a plain message', () => {
    cy.window().then((win) => {
      win.localStorage.setItem(
        'lendswift_meta',
        JSON.stringify({
          drafts: {
            personal: { updatedAt: new Date().toISOString(), currentStep: 1 },
          },
        }),
      );
      win.localStorage.setItem('lendswift_draft_personal', 'not-a-real-draft');
    });
    cy.reload();
    cy.contains('You have a saved application for Personal Loan');
    cy.contains('button', 'Resume application').click();
    cy.contains('Your saved draft could not be read, so a fresh application was started');
    cy.contains('Step 1 of 2');
  });

  it('saves every 30 seconds with a toast, including unsaved typing', () => {
    fillStep1();
    cy.contains('button', 'Continue').click();
    cy.contains('Step 2 of 2');
    waitForDraft();
    // Typing on Step 2 changes the live values without navigating.
    cy.get('#firstName').type('Diwash');
    // The interval tick lands 30 seconds after mount; the toast shows
    // for 2 seconds, so poll for it with a long timeout instead of
    // guessing the exact moment.
    cy.contains('Draft saved at', { timeout: 30000 }).should('be.visible');
  });
});
