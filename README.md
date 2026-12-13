# LendSwift — Multi-Step Loan Application Form

A production-grade, client-side multi-step loan application form for LendSwift,
a fictional Indian digital lending startup. 50+ fields across 8 steps, conditional
logic, real-time validation, document uploads, auto-save with recovery, progress
tracking, WCAG 2.1 AA accessibility, digital signature capture, and offer selection.

Built for Zetheta Project 493560A (Full Stack Engineer role).

**Problem:** LendSwift's current form has a 45% abandonment rate.
**Goal:** lift completion from 55% to 85%+.

## Current status (Day 15, Dec 13, 2026)

All 8 steps are built end to end, with the simulated services (encrypted
auto-save, PAN/Aadhaar verification, uploads with Canvas compression,
e-signature, submission) wired in. Day 15 final verification (Dec 13):
95/95 Cypress E2E tests pass against the production build, including the
brief's 15 required journeys; 11/11 unit and integration tests pass
(`npm run test:unit`); lint is clean (0 warnings, 0 errors); no TODOs or
console.logs in `src/`; the deployed URL below returns 200 and loads the
app. Build: main bundle 107.23 KB gzipped (cap 300 KB).

Deployed: https://loan-application-lac-beta.vercel.app (production, Vercel
CLI, Dec 11, 2026; the Day 13 MCP deploy was refused with a 403 because
the Vercel connection was not authorised for the `noobug138-6131s-projects`
scope, and a "Muse LendSwift" token for that team was created the same day
to unblock it). API docs (`docs/api.md`), user guide
(`docs/user-guide.md`), and step screenshots (`docs/screenshots/`) are
done, along with the presentation (`docs/presentation.pdf`), the video
demo (`docs/video-demo.mp4`), and unit/integration tests
(`tests/unit/`, `tests/integration/`, run with `npm run test:unit`).
The submission package (technical spec, architecture and UI/UX design,
this repo, deployed URL, test plan and results, 8-minute video demo,
presentation) is assembled for the Day 15 submission on the Zetheta
course page.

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
`docs/technical-spec.md` for the submission technical specification (Day 13),
`docs/api.md` for the client-side service API (Day 14), and
`docs/user-guide.md` for the applicant walkthrough (Day 14).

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

Captured Dec 11, 2026 (Day 14) with the Cypress spec
`tests/screenshots/screenshots.cy.js`: a Personal loan of Rs 8,00,000,
which is over the Rs 5,00,000 Step 6 threshold, so all 8 steps appear.
Each shot shows the step filled in.

- Step 1 — Loan Selection: `docs/screenshots/step-1-loan-selection.png`
- Step 2 — Personal Information: `docs/screenshots/step-2-personal-info.png`
- Step 3 — KYC: `docs/screenshots/step-3-kyc-verification.png`
- Step 4 — Address: `docs/screenshots/step-4-address.png`
- Step 5 — Employment & Income: `docs/screenshots/step-5-employment-income.png`
- Step 6 — Co-Applicant: `docs/screenshots/step-6-co-applicant.png`
- Step 7 — Documents: `docs/screenshots/step-7-documents.png`
- Step 8 — Review & Consent: `docs/screenshots/step-8-review-consent.png`

## Deployed Link

https://loan-application-lac-beta.vercel.app (production, deployed Dec 11,
2026 via the Vercel CLI).

## Testing

15 Cypress E2E journeys (see `docs/requirements.md` §9), plus unit and integration
tests in `tests/unit/` and `tests/integration/`.

## Submission

Project 1A submission package (technical specification, architecture and UI/UX
design docs, test plan and results, user guide, API doc, presentation, video
demo, and step screenshots) is uploaded on the Zetheta project page. Final
checks on Dec 13, 2026: build passes, ESLint clean, 95/95 Cypress tests green
including all 15 required journeys, 11/11 unit and integration tests green,
deployed app live at the link above.

## License

Built as a Zetheta internship project. LendSwift is a fictional client.
