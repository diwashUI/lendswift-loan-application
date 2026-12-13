# LendSwift — Test Plan & Results

How the loan application form is tested, what the 15 required E2E
journeys cover, the WCAG 2.1 AA checklist, and the QA stress tests.
Part E of the brief. Written on Day 12 (Dec 10 2026); updated as
results change.

## How to run

```bash
npm run dev        # the app must be up at http://localhost:5173
npm run test:e2e   # cypress run, all specs
npm run build      # must pass; main bundle under 300 KB gzipped
npm run lint       # oxlint, 0 warnings, 0 errors
```

Cypress config is `cypress.config.js` (`baseUrl` localhost:5173,
`specPattern` tests/e2e). No support file. Specs are grouped by the
day that built the feature, plus the Day 12 journey and stress specs.

## The 15 required E2E journeys (Part E)

Each journey is one test in `tests/e2e/required-journeys.cy.js`
(1-8) or `tests/e2e/required-journeys-2.cy.js` (9-15). The per-step
specs (`steps-*.cy.js`, `verification.cy.js`, `autosave.cy.js`) test
one step at a time; these fifteen test whole flows.

| # | Journey (priority) | Spec file | Status |
| --- | --- | --- | --- |
| 1 | Personal happy path (P0): 5L Personal, salaried, all docs, submit, UUID reference | required-journeys.cy.js | Pass |
| 2 | Home with co-applicant (P0): 60L Home, property details, Step 6, property docs, submit | required-journeys.cy.js | Pass |
| 3 | Business full flow (P0): 30L Business, Business Owner, GST, Step 6, business docs, submit | required-journeys.cy.js | Pass |
| 4 | Validation errors (P0): empty Step 2 shows all 10 errors, stays on Step 2 | required-journeys.cy.js | Pass |
| 5 | Back nav (P1): change type to Home, Step 2 data persists, total grows to 8 steps | required-journeys.cy.js | Pass |
| 6 | PAN/Aadhaar validation (P1): bad PAN 4th char, bad Aadhaar checksum rejected | required-journeys.cy.js | Pass |
| 7 | PIN 110001 lookup (P1): New Delhi + Delhi auto-fill | required-journeys.cy.js | Pass |
| 8 | Employment switching (P1): Salaried to Self-Employed clears salaried fields | required-journeys.cy.js | Pass |
| 9 | Step 6 visibility (P0): Personal 4L hides it, 8L shows it | required-journeys-2.cy.js | Pass |
| 10 | Upload + compression (P1): 3 MB image lands under 2 MB, both sizes shown | required-journeys-2.cy.js | Pass |
| 11 | E-signature (P1): drawing marks the step signed, survives back-nav | required-journeys-2.cy.js | Pass |
| 12 | Auto-save + resume (P0): reload mid-flow, resume, data kept | required-journeys-2.cy.js | Pass |
| 13 | Keyboard nav (P1): arrows move the radio, Tab moves focus, Enter advances | required-journeys-2.cy.js | Pass |
| 14 | Rapid nav stress (P1): 10 fast Continues advance exactly once | required-journeys-2.cy.js | Pass |
| 15 | Cross-step dependency (P0): raising 3L to 8L inserts Step 6, total 7 to 8 | required-journeys-2.cy.js | Pass |

All 15 pass. P0 missing would be -30 each, P1 -15 each; none missing.

### Journey 13 note — why it needs real key events

Plain Cypress `cy.type()` sends synthetic key events. On the native
radio inputs those toggle the DOM `checked` state but fire no `click`
event, so React's `onChange` never runs and the form state never
updates (the tenure list stayed empty after a synthetic Space, and
ArrowDown never moved the radio at all). This is a test-tool limit,
not an app bug: the radios are native inputs. Journey 13 therefore
uses `cypress-real-events` (`realPress`), which sends trusted events
through CDP: ArrowDown moves the radio and the form state follows
(Home tenures appear), Tab moves focus, Enter on the focused
Continue advances. Verified with a scratch spec on Dec 10 before the
journey was written; the scratch spec was deleted.

## Full suite results

- Final full run, Dec 10: **94 of 94 pass**, run against the
  production build (`npm run build`, served with `vite preview` on
  port 4173, Cypress `baseUrl` pointed at it). All 15 required
  journeys pass; every spec green.
- Two earlier full runs against the Vite dev server scored 92/94,
  both times with the failures in the timing-sensitive specs
  (autosave's 30-second toast poll, qa-stress reload flows). Both
  specs pass 4/4 and 6/6 in isolation, and the same suite goes
  94/94 against the lighter preview server, so the dev-server
  failures were load flakes on this VM, not app bugs. No app bug
  was found in any full run.
- Build: passes; main bundle 107.22 KB gzipped (cap 300 KB).
- Lint: 0 warnings, 0 errors.

## WCAG 2.1 AA checklist (Part E2)

Checked against the built app, Dec 10 2026.

| Check | How it is verified | Result |
| --- | --- | --- |
| Labels on every field | Journey 13 asserts a `label[for]` for every Step 1 and Step 2 field; the Field component renders a label for every input | Pass |
| Error announcements | Errors render in `role="alert"` (Field.jsx); journey 4 counts 10 alerts on empty Step 2 | Pass |
| Focus moves to the first field of each step | `useFocusFirstField` hook; journey 13 asserts `document.activeElement` on load and after advancing | Pass |
| Keyboard-only navigation | Journey 13 (arrows, Tab, Enter with real key events) | Pass |
| Contrast 4.5:1 normal text, 3:1 large | Computed Dec 1 (docs/ui-ux-design.md): primary 8.7:1, body 14.7:1 pass. The brief's error red #E74C3C is 3.8:1 on white and FAILS for small text, so error copy uses dark #C0392B (5.4:1); warning amber is never used for text, only icons beside dark copy | Pass, with the documented colour change |
| No keyboard trap in the signature pad | Known gap, recorded Day 8: a drawn signature has no keyboard equivalent; the pad is mouse/touch only. No keyboard-only path to sign exists yet | Open |
| PII masked | PAN and Aadhaar shown masked (last 4 digits) on Step 8 and on blur | Pass |
| Reduced motion | Step fade honours `prefers-reduced-motion` (wizard shell) | Pass |

No automated axe scan is run: `cypress-axe` is not installed and the
brief does not require it. The checklist above is manual plus the
journey-13 assertions. A real-browser pass over the deployed URL is
still due on Days 13-14 (screen reader spot-check, Tab order by hand).

## QA stress tests (Part E3)

`tests/e2e/qa-stress.cy.js`, all passing Dec 10.

- **Corrupt LocalStorage:** a draft written at Step 5, then
  corrupted, reloads to the resume modal and, on Resume, shows the
  plain message "Your saved draft could not be read, so a fresh
  application was started" and opens a blank Step 1. No crash.
- **Same draft in two tabs:** Cypress drives one tab, so the second
  tab is simulated through the real UI: reload, resume, change the
  amount on Step 1, continue, reload, resume again. The newest draft
  wins (Rs 4,00,000 replaces Rs 5,00,000) and the app never crashes.
  True three-tab concurrency (two tabs open at once, both saving) is
  a manual check on the deployed URL; the storage layer has no
  locking, last write wins by design (docs/database-design.md).
- **120wpm typing:** a 60-character address typed with no delay
  (faster than 120wpm, about 10 chars/second) loses no characters
  and the step validates.
- **Edge cases:** DOB exactly 21 years ago today is accepted; DOB 20
  years 364 days old is rejected with the under-21 message; loan
  amount at the Rs 50,000 minimum is accepted, Rs 49,999 is rejected
  with "Minimum loan amount is Rs 50,000".

## Bugs found by testing on Day 12

- Step 7 is titled "Documents", not "Documents & Signature", and
  Step 2 is "Personal Info", not "Personal Information": two journey
  assertions used the wrong titles (test bugs, app correct).
- The journey helper asserted "Step 7 of 8" for a Personal 5L loan,
  which has 7 steps total (test bug, app correct).
- Journey 11 tried to continue from Step 7 with only a signature:
  Step 7 validation correctly blocks until the mandatory documents
  are uploaded too (test bug, app correct).
- A 6L amount in the two-tab test crossed the Step 6 threshold, so
  the step total grew from 7 to 8 and the "Step 2 of 7" assertion
  failed (test bug, app correct: the threshold rule working).
- Journey 13 exposed the Cypress synthetic-key limit above; the app
  is correct, the journey now uses real key events.

## Open items for Days 13-15

- Manual real-browser pass on the deployed URL: Tab order by hand,
  arrow-key radio navigation by hand, screen reader spot-check.
- True three-tab concurrency check (two tabs open, both saving).
- Keyboard equivalent for the signature pad (open since Day 8).

## Final results (Day 15, Dec 13 2026)

Full verification run against the production build (`vite preview`):

- Cypress E2E: 95/95 passing, 0 failing, across 10 specs, including
  all 15 required journeys above (8 min 41 s).
- Unit and integration: 11/11 passing (`npm run test:unit`).
- Build: passes, main bundle 107.23 KB gzipped (cap 300 KB),
  steps lazy-loaded.
- Lint: 0 warnings, 0 errors.
- Deployed URL https://loan-application-lac-beta.vercel.app returns
  200 with the app title "LendSwift — Loan Application".
- No TODOs or console.logs in `src/`.
