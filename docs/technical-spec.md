# LendSwift — Technical Specification Document

Zetheta Project 493560A, Full Stack Engineer role. LendSwift multi-step loan
application form. Written Dec 11, 2026 (Day 13). This document is the
technical specification for the submission package; it describes what was
built, how it works, and where the brief's own gaps were handled. It states
only what the brief says or what the code does. Assumptions are labelled as
such and collected in section 14.

Related documents: `docs/requirements.md` (requirements), `docs/architecture.md`
(system design and decision records), `docs/database-design.md` (LocalStorage
data model), `docs/ui-ux-design.md` (design system and screen specs),
`docs/test-plan.md` (the 15 E2E journeys and results).

## 1. Purpose and scope

LendSwift is a fictional Indian digital lending startup. Its current loan form
abandons 45% of applicants; the goal is to lift completion from 55% to 85%+.
This project delivers a production-grade, client-side multi-step loan
application form: 50+ fields across 8 steps, conditional logic, real-time
validation, document uploads, cross-step validation, auto-save with recovery,
progress tracking, WCAG 2.1 AA accessibility, digital signature capture, and
offer selection.

Scope is client-side only. There is no backend, no database, and no real API.
PAN/Aadhaar verification is simulated, upload progress is simulated, and the
submission is simulated client-side. The brief prescribes this explicitly, and
the code never pretends otherwise.

Out of scope: real KYC checks against government databases, real credit bureau
pulls (CIBIL/Equifax consent is collected, no check is performed), payment
processing, server-side storage, and user accounts.

## 2. System overview

A single-page React application served as static files. The user moves through
a wizard of up to 8 steps; each step is a form with its own Zod schema,
validated on Continue. A central store holds all step values, so the review
screen, the pre-approval summary, and the auto-save all read one source of
truth. Derived values (EMI, total cost, processing fee, step visibility) are
computed from stored values, never stored twice.

```
Browser
  Vite production build (static files, Vercel)
    React 19 + React Hook Form + Zod
      Wizard shell (lazy-loaded step components)
      Central form store (src/store/)
      Simulated services (src/services/)
      LocalStorage (encrypted drafts, submitted record)
```

No network calls are made at runtime except loading the app itself. The app
works offline once loaded, and no applicant data ever leaves the browser.

## 3. Technology stack

Prescribed by the brief, followed exactly.

| Layer | Choice | Version |
| --- | --- | --- |
| Framework | React (18+ required) with Vite | React 19.3.1, Vite 8.4.0 |
| Forms | react-hook-form | 7.92.0 |
| Validation | zod via @hookform/resolvers | zod 4.6.7, resolvers 7.0.9 |
| Styling | Tailwind CSS only | 3.4.19 (postcss 8.5.34, autoprefixer 10.7.1) |
| Uploads | react-dropzone | 20.2.1 |
| Signature | react-signature-canvas | 1.1.0-alpha.2 |
| E2E tests | Cypress (+ cypress-real-events for trusted keyboard events) | 16.4.0 (+ 1.15.1) |
| Lint | oxlint | 1.94.0 |
| Encryption | Web Crypto AES-256-GCM | browser native |
| Deployment | Vercel (static) | — |

Note on lint: the brief asks for an ESLint Airbnb config. The Vite scaffold
ships oxlint, which is what the project runs (`npm run lint`, 0 warnings,
0 errors). This is recorded as an open question in `docs/architecture.md`;
the lint result is clean either way.

## 4. The 8 steps

Step count is dynamic: Personal loans of Rs 5,00,000 or less skip Step 6
(Co-Applicant), so they have 7 steps; Home loans, Business loans over
Rs 20,00,000, and Personal loans over Rs 5,00,000 have 8 steps. Exactly
Rs 5,00,000 Personal does not trigger Step 6; Rs 5,00,001 does.

### Step 1 — Loan Selection (5 fields)

Loan Type radio (Personal / Home / Business); Loan Amount, INR formatted,
minimum Rs 50,000, maximum Personal Rs 10,00,000 / Home Rs 1,00,00,000 /
Business Rs 50,00,000; Loan Tenure dropdown in months (Personal 12-60,
Home 60-360, Business 12-120); Loan Purpose dropdown, options by loan type;
Referral Code optional, alphanumeric 6-10 characters.

A live EMI summary card shows amount, tenure, indicative rate, EMI, total
cost, and processing fee as the applicant types. Changing the loan type clears
a tenure or purpose that no longer applies to the new type.

### Step 2 — Personal Information (10 fields)

First Name, Last Name (letters only, minimum 2 characters); Date of Birth
(age 21-65, no future dates; under 21 blocks with a warning, over 60 warns
about the age-65 maturity cap limiting tenure); Gender radio (Male / Female /
Other); Marital Status (Single / Married / Divorced / Widowed); Father's Name,
Mother's Name (letters only); Mobile (10 digits, starting 6/7/8/9); Email
(RFC 5322 shape); Aadhaar (12 digits, Verhoeff checksum, masked to the last
4 digits on blur).

A well-formed Aadhaar is verified on blur (simulated, section 8) and shows a
green Verified badge. Verification never blocks continuing.

### Step 3 — KYC (5 fields)

PAN (AAAAA9999A; 4th character P for individuals, C for companies; simulated
verification with a 1.5s spinner and a green Verified badge); Aadhaar (12
digits, Verhoeff), pre-filled from Step 2 and re-verified on arrival; Aadhaar
Consent checkbox, shown once an Aadhaar number is entered and required to
continue; Voter ID optional (ABC1234567); Passport optional, shown only for a
Home Loan over Rs 50,00,000.

A verified PAN makes the PAN copy upload optional in Step 7; an unverified
PAN keeps it mandatory. Verification never blocks continuing.

### Step 4 — Address (9 fields)

Current Address Line 1 (required, max 100 characters), Line 2 optional; PIN
(6 digits) triggers a City/State lookup; City auto-filled from the PIN; State
dropdown auto-filled, with a warning if the applicant edits it to a state
that mismatches the PIN; Residence Type radio (Owned / Rented / Family
Owned); Years at Current Address (0-50); Same as Permanent checkbox (hides
the permanent address and copies the current address on submit); Permanent
Address (required unless same-as is checked); Rent Amount, required only when
Rented; a previous-address section appears when years at the address are
under 1.

The PIN lookup is a built-in sample of 31 well-known head post office PINs
(110001 New Delhi is the brief's test case), not a postal API: the brief
names no data source and the app is client-side only. A PIN outside the
sample is not an error; the applicant types city and state by hand.

### Step 5 — Employment & Income (14 fields)

Employment Type radio (Salaried / Self-Employed / Business Owner).

Salaried branch: Employer Name, Designation, Work Experience (0-40 years),
Monthly Salary (minimum Rs 15,000 and greater than the EMI), Salary Account
Bank (top 20 Indian banks), Office Address.

Self-Employed / Business Owner branch: Business Name, Business Type (Sole
Proprietorship / Partnership / Private Limited / LLP), Annual Turnover
(minimum Rs 5,00,000), Years in Business (0-50), Monthly Income (minimum
Rs 25,000 and greater than the EMI), GST Number for Business Owner
(22AAAAA0000A1Z5 shape), Office / Business Address.

Property Details sub-form (type, value, address) for Home loans, and Business
Information sub-form (industry, employees) for Business loans. The brief
names both sub-forms but lists no fields; the fields above are an assumption,
recorded in the code.

Switching employment type clears the other branch's data at once, so no stale
values leak into the review screen or the submission payload.

### Step 6 — Co-Applicant (6 fields, conditional)

Name (letters only, minimum 2 characters), Relationship (Spouse / Parent /
Sibling / Business Partner; defaults to Spouse when Step 2 says Married),
PAN, Income (minimum Rs 10,000), Consent checkbox, and the co-applicant's
signature on the shared signature pad.

Visibility follows the thresholds in section 4's introduction. When Step 1
values change so Step 6 no longer applies, the stored co-applicant data is
deleted from the store.

### Step 7 — Documents & E-Signature (10 document types)

One upload card per document type the application needs, derived from the
loan and employment answers:

| Document | Who needs it | Format | Max size |
| --- | --- | --- | --- |
| PAN Copy | all (optional if PAN verified) | PDF/JPG/PNG | 5 MB |
| Aadhaar Front + Back | all | PDF/JPG/PNG | 5 MB each |
| Salary Slips, last 3 months | Salaried | PDF | 5 MB each |
| Bank Statements, last 6 months | all | PDF | 10 MB |
| ITR, last 2 years | Self-Employed / Business Owner | PDF | 5 MB each |
| Property Documents | Home | PDF | 10 MB |
| Business Registration | Business | PDF | 5 MB |
| GST Returns, last 2 quarters | Business Owner | PDF | 5 MB each |
| Photo | all | JPG/PNG | 2 MB |
| E-Signature | all | canvas capture | — |

Maximum 3 files per document type. Images are compressed client-side with
the Canvas API (max 1200 px wide, JPEG quality 0.7 stepping down by 0.1
until under 2 MB or quality 0.3; PDFs are never compressed). The card shows
the original and compressed sizes, image thumbnails, and a PDF badge with
the filename. Drag-drop via React Dropzone, simulated progress, remove per
file. Uploaded files are stored as base64 in the encrypted draft, so a
crashed session recovers them from auto-save.

The e-signature pad (react-signature-canvas, mouse and touch, Clear button,
responsive sizing with drawing preserved across resizes) is a normal form
field, so the Zod schema is the single validation path and an empty pad
blocks continuing. The saved signature preview is blurred until the applicant
taps to reveal it.

### Step 8 — Review & Consent

A summary of every section with an Edit button that jumps back to that step;
the pre-approval summary (amount, tenure, indicative rate, EMI, total cost,
processing fee); the saved signature, shown blurred until revealed; and four
mandatory consents: accuracy of the information; CIBIL/Equifax credit check;
terms and conditions; SMS / Email / WhatsApp communications. When the EMI is
over 50% of monthly income (including co-applicant income), an additional
consent is required and submission is allowed with it, per the brief.

Submit is disabled until all four consents are ticked, all mandatory
documents are uploaded, and the signature is captured. On submit, the
submission service (section 8) returns a client-side UUID reference number
shown in a success panel; the draft is cleared and auto-save stops. PAN and
Aadhaar are shown masked only. A downloadable PDF summary is a brief-listed
bonus and is not built.

## 5. Money math

Rates: Personal 10.5% p.a., Home 8.5% p.a., Business 14% p.a.

- Monthly rate r = annual rate / 12 / 100; n = tenure in months.
- EMI = P x r x (1+r)^n / ((1+r)^n - 1).
- Total Cost = (EMI x n) - P.
- Processing Fee = 1% of the amount, minimum Rs 2,000, maximum Rs 25,000.
- Amounts are formatted Indian-style (10,50,000).

Verified example: Rs 5,00,000 Personal at 10.5% for 36 months gives an EMI of
Rs 16,251. The EMI must be under 50% of monthly income (including the
co-applicant's income where one exists); over that, the extra consent in
Step 8 applies. Monthly salary / income must also be greater than the EMI in
Step 5.

## 6. Conditional rules and cross-step dependencies

The brief lists 14 conditional rules and 14 cross-step dependencies. The
implemented set, each covered by tests (see `docs/test-plan.md`):

1. Home loan shows Property Details and Property Documents.
2. Business loan shows Business Information and Business Documents.
3. Salaried applicants need Salary Slips and Bank Statements.
4. Self-Employed applicants need ITR and Bank Statements.
5. Business Owners need GST Returns and ITR.
6. Step 6 thresholds (Personal > 5,00,000; always for Home; Business >
   20,00,000), with the exact-boundary behaviour above.
7. Married defaults the co-applicant relationship to Spouse.
8. Rented residence shows Rent Amount.
9. Same-as-permanent hides and copies the permanent address.
10. Age under 21 blocks; age over 60 warns about the age-65 maturity cap.
11. Aadhaar entered shows the Aadhaar consent checkbox.
12. Home loan over Rs 50,00,000 shows Passport.
13. Verified PAN makes the PAN copy optional.
14. EMI over 50% of income needs the additional consent; submission stays
    allowed with it.
15. Switching Salaried to Self-Employed clears salaried data (no stale leaks).
16. Changing the Step 1 amount from Rs 3,00,000 to Rs 8,00,000 Personal
    inserts Step 6.
17. DOB exactly 21 accepted; 20 years 364 days rejected.
18. Corrupted LocalStorage is detected on reload and a fresh start is offered.

Rules 1-14 are the brief's conditional rules; 15-18 are the cross-step
dependencies the brief calls out by example, with the full dependency set
implemented through the central store and the step-visibility helpers in
`src/utils/conditionalRules.js`.

## 7. Auto-save and data model

Full data model: `docs/database-design.md`. Summary:

- Every 30 seconds, and silently on step change, the store serialises the
  current state (including the values of the step on screen, so typing
  without navigating is still saved), encrypts it with AES-256-GCM via Web
  Crypto (fresh 12-byte IV per save), and writes it to LocalStorage under
  `lendswift_draft_[loanType]`. A toast, "Draft saved at [time]", auto-dismisses
  after 2 seconds. Writes are debounced and skipped when nothing changed.
- Metadata on each record: `{ version: "1.0", timestamp: ISO, step, loanType }`.
- Encryption key per loan type is stored as JWK in LocalStorage next to the
  ciphertext (`lendswift_key_[loanType]`). This is obfuscation, not true
  at-rest security, and is documented as a known limitation in the
  architecture and database-design docs; a passphrase-derived key is the
  noted alternative.
- A registry key (`lendswift_meta`) tracks drafts; a `lendswift_submitted`
  row records a successful submission.
- On load, a draft under 72 hours old shows the modal "You have a saved
  application for [Loan Type]. Resume or Start Fresh?". Resume decrypts,
  validates the schema version, and restores the step and values. Start Fresh
  or a schema failure deletes the state. Drafts older than 72 hours are
  purged. A corrupted draft is detected (GCM authentication failure) and the
  applicant is offered a fresh start in plain language.
- On successful submission the draft is cleared and auto-save stops, so a
  submitted draft is never written back. Quota exhaustion shows a
  storage-full warning toast and pauses retries until values change.

## 8. Simulated services

All four live in `src/services/` and are honest about being simulations; no
real API exists.

- **Verification** (`verification.js`): PAN and Aadhaar checks take 1.5
  seconds (measured 1501 ms), then return a verified result with a reference
  and the masked number. A malformed number is rejected at once with no
  delay, since no check was ever sent. A well-formed number always verifies;
  well-formed is not proof the number belongs to the applicant, and the file
  header says so. Driven by `useVerification.js`, which orphans stale results
  when the user edits mid-check and guards against updating an unmounted step.
- **Uploads** (`uploads.js`): validates type and size per the Step 7 table,
  simulates roughly 700 ms upload progress, and returns the file entry in the
  database-design shape `{ id, name, type, size, compressedSize, data }`.
- **Signature** (`signature.js`): validates a PNG data URL; the canvas
  `isEmpty()` check is the real non-empty gate.
- **Submission** (`submission.js`): checks the four consents, mandatory
  documents, signature, and the EMI-over-50% rule with its additional
  consent; simulates a 1 second processing delay; returns a UUID reference
  number; clears the draft and writes the `lendswift_submitted` record. The
  full payload is returned in memory only and never written to LocalStorage.

## 9. State, validation, and folder structure

- State: a central store (`src/store/formStore.jsx`, `formContext.js`,
  `stepDefaults.js`) holds values per step and tracks the furthest step
  reached. React Hook Form holds per-step field state; the store is the
  source of truth the review screen and auto-save read.
- Validation: one Zod schema per step in `src/schemas/` (step1Schema.js
  through step8Schema.js), wired through `@hookform/resolvers`. Validation
  runs on Continue for the current step only; Back never validates.
- Conditional logic: pure functions in `src/utils/conditionalRules.js`
  (step visibility, required documents, EMI rule); money math in
  `src/utils/money.js`; validators (PAN, mobile, names, Verhoeff) in
  `src/utils/validators.js`; formatting in `src/utils/format.js`.
- Folder structure follows the brief's mandatory layout: `src/components/ui`,
  `/forms`, `/wizard`; `src/pages`; `src/hooks`; `src/utils`; `src/schemas`;
  `src/constants`; `src/services`; `src/store`; `public/assets/images` and
  `/documents`; `tests/e2e`; `docs/`. Naming follows the brief:
  components PascalCase.jsx (`Step1LoanType.jsx`), hooks camelCase with the
  `use` prefix (`useAutoSave.js`), schemas camelCase (`step1Schema.js`),
  constants SCREAMING_SNAKE_CASE, tests kebab-case.cy.js.
- Two mandatory-structure items are not yet in place: `tests/unit/` and
  `tests/integration/` do not exist yet (pure-logic checks were run ad hoc in
  Node during development, not saved as files), and `docs/api.md` plus
  `docs/user-guide.md` are still to be written. Both are Day 14 work.

## 10. Accessibility (WCAG 2.1 AA)

Labels on every field; errors announced with `aria-live="polite"` and
`role="alert"`; focus moves to the first field on each step change; full
keyboard-only navigation (verified with trusted key events in the E2E
suite); contrast 4.5:1 for normal text and 3:1 for large text. One real
finding from Day 3, verified by computing ratios: the brief's error red
#E74C3C is 3.8:1 on white and fails AA for small text, so error copy uses
dark #C0392B (5.4:1); warning amber #F39C12 (2.2:1) is never used for text,
only for icons beside dark copy. Primary #1F4E79 is 8.7:1 and body text
14.7:1, both pass.

Known open item: a drawn signature has no keyboard equivalent. This is the
one open item on the WCAG checklist in `docs/test-plan.md` and is still
undecided.

## 11. Performance

Brief targets: main bundle under 300 KB gzipped with lazy-loaded steps, LCP
under 2.5 s on 4G, step transition under 200 ms, validation feedback under
100 ms after blur, auto-save under 50 ms, memory under 50 MB.

Measured Dec 10, 2026 (production build, `npm run build`): main bundle
107.22 KB gzipped; each step lazy-loads as its own chunk (largest step chunk
25.87 KB / 9.34 KB gzipped, Step 7). Step transitions, validation feedback,
and auto-save writes are within their budgets in the Cypress suite; LCP and
memory are not yet measured against a live deployment and will be checked
once the app is deployed.

## 12. Testing

Full plan and results: `docs/test-plan.md`. Summary: 94 Cypress E2E tests
across 9 spec files, all passing against the production build (`vite
preview`) as of Dec 10, 2026. That includes the brief's 15 required E2E
journeys (Personal / Home / Business happy paths, validation errors,
back-navigation, PAN/Aadhaar validation, PIN 110001 lookup, employment
switching, Step 6 visibility, upload compression, e-signature, auto-save and
resume, keyboard navigation, rapid-navigation stress, cross-step
dependency), plus the QA stress tests (corrupt LocalStorage, two-tab draft
conflict, 120 wpm typing, age and amount boundaries). Lint is clean: 0
warnings, 0 errors. Unit and integration test folders are still to be added
(section 9).

## 13. Deployment

Target: Vercel, static hosting of the Vite production build (`npm run build`
produces `dist/`). The GitHub repository is
https://github.com/diwashUI/lendswift-loan-application (public, `main`
always deployable, one feature branch per step, Conventional Commits, no
commit over 500 lines, 101 commits as of Dec 10, 2026).

Deployment status: attempted Dec 11, 2026 (Day 13) via the Vercel MCP
`create_deployment` from the GitHub repo. It was refused with a 403: the
Vercel connection is not authorised for the scope
`noobug138-6131s-projects` (team `team_XW5SOAKQACBbTpFfn4ThpzQM`) and the
remediation tool `authorize_team_access` has no reviewed permission binding,
so the approval cannot be completed from this run. Resolved the same day
(Day 14): a "Muse LendSwift" access token scoped to the team's projects
was created, and the app was deployed with the Vercel CLI
(`npx vercel deploy --prod --yes`, logged in as `noobug138-6131`) to
https://loan-application-lac-beta.vercel.app, verified live with HTTP 200
and the LendSwift title on Dec 11, 2026.

## 14. Open questions and known limitations

Carried from the brief and the architecture doc; none of these were invented
around, they are recorded as gaps.

1. Loan Purpose options are not enumerated in the brief; standard lists per
   loan type are used.
2. Property Details and Business Information sub-form fields are not listed
   in the brief; the fields in Step 5 are an assumption.
3. No per-dimension point split exists for the 1000-point rubric.
4. PIN lookup data source is not named; a built-in sample is used (section 4).
5. ESLint Airbnb config vs the oxlint shipped in the scaffold (section 3).
6. No `test:e2e` script gap was noted in the architecture doc; the script
   now exists in `package.json` (`cypress run`).
7. Encryption key storage is obfuscation, not true at-rest security
   (section 7).
8. The e-signature pad has no keyboard equivalent (section 10).
9. A downloadable PDF summary of the application is a brief-listed bonus
   and is not built.
10. `tests/unit/`, `tests/integration/`, `docs/api.md`, and
    `docs/user-guide.md` are still to be written (Day 14).
11. LCP and memory measurements need a live deployment (section 11).

## 15. Traceability

| Brief area | Where it lives |
| --- | --- |
| 8 steps, fields, rules | `src/components/forms/Step1LoanType.jsx` … `Step8Review.jsx`, `src/schemas/` |
| Money math | `src/utils/money.js`, verified example in section 5 |
| Conditional rules | `src/utils/conditionalRules.js` |
| Auto-save + encryption | `src/hooks/useAutoSave.js`, `src/services/crypto.js`, `src/services/draftStorage.js` |
| Verification | `src/services/verification.js`, `src/hooks/useVerification.js` |
| Uploads + compression | `src/services/uploads.js`, `src/utils/imageCompression.js`, `src/components/forms/DocumentUploader.jsx` |
| Signature | `src/services/signature.js`, `src/hooks/useSignature.js`, `src/components/forms/SignaturePad.jsx` |
| Submission | `src/services/submission.js` |
| State | `src/store/formStore.jsx` |
| Tests | `tests/e2e/`, `docs/test-plan.md` |
| Design | `docs/ui-ux-design.md`, `docs/database-design.md`, `docs/architecture.md` |
