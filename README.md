# LendSwift — Multi-Step Loan Application Form

A production-grade, client-side multi-step loan application form for LendSwift,
a fictional Indian digital lending startup. 50+ fields across 8 steps, conditional
logic, real-time validation, document uploads, auto-save with recovery, progress
tracking, WCAG 2.1 AA accessibility, digital signature capture, and offer selection.

Built for Zetheta Project 493560A (Full Stack Engineer role).

**Problem:** LendSwift's current form has a 45% abandonment rate.
**Goal:** lift completion from 55% to 85%+.

## Current status (Day 13, Dec 11, 2026)

All 8 steps are built end to end, with the simulated services (encrypted
auto-save, PAN/Aadhaar verification, uploads with Canvas compression,
e-signature, submission) wired in. 94 Cypress E2E tests pass against the
production build, including the brief's 15 required journeys, and lint is
clean. Build: main bundle 107.22 KB gzipped (cap 300 KB).

Deployment is attempted but blocked: the Vercel connection is not authorised
for the `noobug138-6131s-projects` scope and the team-access approval has to
come from Diwash. See `docs/technical-spec.md` §13. Remaining before
submission (Day 15, Dec 13): deploy, `docs/api.md` and `docs/user-guide.md`,
step screenshots, video demo, presentation.

## Tech Stack

- React 18 + Vite
- React Hook Form + Zod (via @hookform/resolvers)
- Tailwind CSS (LendSwift theme: primary `#1F4E79`, accent `#27AE60`, error `#E74C3C`, warning `#F39C12`)
- react-dropzone for document uploads, react-signature-canvas for e-signature
- Web Crypto AES-256-GCM for encrypted auto-save to LocalStorage
- Cypress for end-to-end tests

Client-side only: no backend, database, or API. PAN/Aadhaar verification and
upload progress are simulated.

## Setup

```bash
npm install
npm run dev        # start the dev server
npm run build      # production build
npm run test:e2e   # run Cypress end-to-end tests
```

## Architecture Decisions

- **Multi-step wizard:** one step component per step (`src/components/forms/Step1LoanType.jsx`, …),
  orchestrated by a wizard shell in `src/components/wizard/`.
- **Validation:** one Zod schema per step in `src/schemas/` (e.g. `step1Schema.js`),
  wired to React Hook Form through `@hookform/resolvers`.
- **State:** form state lives in a central store (`src/store/`) so every step, the
  review screen, and the pre-approval summary read the same source of truth.
- **Auto-save:** the `useAutoSave` hook serialises state every 30s, encrypts it with
  AES-256-GCM, and persists it to LocalStorage under `lendswift_draft_[loanType]`;
  drafts older than 72 hours are purged.
- **Conditional logic:** step visibility and document requirements are derived from
  loan type, amount, employment type, and residence type (see `docs/requirements.md`).
- **Uploads:** images are compressed client-side with the Canvas API (max 1200px,
  JPEG quality 0.7 down to 0.3) before storage; PDFs are not compressed.
- **Accessibility:** labels on every field, `aria-live` error announcements, focus
  management per step, keyboard-only navigation, WCAG 2.1 AA contrast.
- **Performance:** steps are lazy-loaded to keep the main bundle under 300 KB gzipped.

See `docs/requirements.md` for the full requirements, `docs/architecture.md`
for the full system design (Day 2), `docs/database-design.md` plus
`docs/ui-ux-design.md` for the Day 3 data model and screen designs,
`docs/test-plan.md` for the test plan and results (Day 12), and
`docs/technical-spec.md` for the submission technical specification (Day 13).

## Project Structure

```
src/
  components/ui/        # reusable UI primitives (inputs, buttons, modals)
  components/forms/     # one component per form step
  components/wizard/    # wizard shell, progress tracker, navigation
  pages/                # top-level pages
  hooks/                # useAutoSave, useLoanCalculator, …
  utils/                # validators, formatters, crypto helpers
  schemas/              # one Zod schema per step
  constants/            # loan types, rates, document rules
  services/             # simulated verification, PIN lookup, uploads
  store/                # central form state
public/assets/images/
public/assets/documents/
tests/e2e/ tests/unit/ tests/integration/
docs/
```

## Screenshots

<!-- Step screenshots to be added on Day 13-14 -->

- Step 1 — Loan Selection: _coming soon_
- Step 2 — Personal Information: _coming soon_
- Step 3 — KYC: _coming soon_
- Step 4 — Address: _coming soon_
- Step 5 — Employment & Income: _coming soon_
- Step 6 — Co-Applicant: _coming soon_
- Step 7 — Documents: _coming soon_
- Step 8 — Review & Consent: _coming soon_

## Deployed Link

<!-- Deployed application URL to be added once the Day 13 deployment lands -->

_Not deployed yet. The Vercel deploy is blocked on team-access approval
(see Current status above); the URL goes here as soon as it is live._

## Testing

15 Cypress E2E journeys (see `docs/requirements.md` §9), plus unit and integration
tests in `tests/unit/` and `tests/integration/`.

## License

Built as a Zetheta internship project. LendSwift is a fictional client.
