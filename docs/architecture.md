# LendSwift — System Architecture

Project: Multi-step loan application form for LendSwift (Zetheta Project 493560A).
Status: Day 2 — System Architecture & Tech Stack (Nov 30, 2026).
Companion docs: `docs/requirements.md` (what the form must do),
`docs/api.md` (Day 13-14), `docs/user-guide.md` (Day 13-14).
Everything in this document follows the brief. Where the brief is silent,
the gap is listed in §18 as an open question, not invented as a fact.

## 1. System overview

LendSwift is a **client-side-only single-page application**. There is no
backend, no database, and no real API. The whole application runs in the
browser: the user fills in 8 wizard steps, the app validates each step,
encrypts an auto-save draft into LocalStorage, and on submit shows a success
modal with a client-side reference number. Nothing leaves the browser.

```
┌──────────────────────────────────────────────────────────────┐
│ Browser (single-page app, React + Vite)                      │
│                                                              │
│  UI layer        Wizard shell + 8 step forms + review page   │
│  Form layer      React Hook Form per step, Zod schemas       │
│  State layer     Central store (one source of truth)         │
│  Services layer  Simulated verification, PIN lookup, EMI     │
│  Persistence     AES-256-GCM encrypted draft in LocalStorage │
└──────────────────────────────────────────────────────────────┘
         No network calls to any backend. All data stays local.
```

Why client-side only: the brief prescribes it. The point of this project is
the form itself — conditional logic, validation, auto-save, uploads,
signature — not a server. Verification (PAN/Aadhaar) and upload progress are
simulated on purpose: a 1.5s spinner, then a green Verified badge.

## 2. The 8-step wizard flow

| Step | Name | Fields | Notes |
|------|------|--------|-------|
| 1 | Loan Selection | 5 | Loan type, amount, tenure, purpose, referral code |
| 2 | Personal Information | 10 | Name, DOB, gender, marital status, parents, mobile, email, Aadhaar |
| 3 | KYC | 5 | PAN, Aadhaar, consent, voter ID, passport (conditional) |
| 4 | Address | 9 | Current + permanent address, PIN lookup, residence type |
| 5 | Employment & Income | 14 | Salaried / self-employed / business-owner branches |
| 6 | Co-Applicant | 6 | Conditional (see §8) |
| 7 | Documents | 10 types | Uploads + e-signature |
| 8 | Review & Consent | — | Summary, pre-approval, 4 consents, submit |

Flow rules:

- Steps are linear. Pressing Next validates the current step first; if any
  field fails, the step stays put, errors appear inline, and focus moves to
  the first error.
- Pressing Back never loses data: values already entered stay in the store.
- Step 8 shows a summary of every section with an Edit button per section.
  Edit jumps straight to that step; returning to Step 8 keeps everything.
- Changing Step 1 (loan type or amount) can insert or remove Step 6, and
  changes which documents Step 7 asks for. The wizard re-derives the step
  list from the store every time the store changes, so the flow is always
  consistent with the current answers.
- Changing employment type in Step 5 clears the other branch's data
  (switching Salaried to Self-Employed must not leave salaried data behind).
- Submit is disabled until all 4 consents are ticked and every mandatory
  document is uploaded. On success: a modal with a client-side UUID reference
  number, LocalStorage cleared, and form state cleared from memory.

## 3. State management

Two layers, each with one job:

**Per-step form state — React Hook Form.** Each step is one form component
with its own `useForm` instance. Inputs are uncontrolled (React Hook Form
reads them on demand), which keeps typing fast and re-renders low. The form
validates on blur, so feedback appears within 100ms of leaving a field.

**Application state — central store (`src/store/`).** The store holds the
whole application: all step values merged together, the current step, the
draft metadata, upload references, and the signature. Every part of the app
reads from the same store, so the review page, the pre-approval summary,
the EMI calculator, and the auto-save all see the same data.

How they connect:

1. User types in a step → React Hook Form holds the field values.
2. User presses Next → the step's Zod schema validates the values.
3. Valid values are merged into the central store.
4. Derived values are computed from the store, never stored twice:
   EMI, total cost, processing fee, Step 6 visibility, required document
   list, and step completion. One source of truth, no stale copies.

The store is deliberately plain (no extra state library): the brief does not
prescribe one, and the app's state is a single form plus a few flags, which
a small hand-rolled store handles cleanly.

## 4. Auto-save and encryption

The `useAutoSave` hook owns persistence:

- Every 30 seconds it serialises the store to JSON and saves it. Writes are
  debounced and must complete in under 50ms.
- The JSON is encrypted with **AES-256-GCM via the Web Crypto API** before
  it touches storage. A fresh random IV is generated per write and stored
  alongside the ciphertext.
- LocalStorage key: `lendswift_draft_[loanType]` (one draft per loan type).
- Metadata stored with the draft: `{ version: "1.0", timestamp (ISO),
  step, loanType }`.
- A toast confirms each save ("Draft saved at [time]"), auto-dismissed
  after 2 seconds.
- Drafts older than 72 hours are purged on load.

Resume flow on page load:

1. A draft under 72 hours old shows a modal: "You have a saved application
   for [Loan Type]. Resume or Start Fresh?"
2. Resume decrypts the draft, checks the schema version matches, restores
   the store, and jumps to the saved step.
3. Start Fresh, a schema-version mismatch, or a corrupted draft deletes the
   stored state and starts clean. Corrupted LocalStorage must be detected on
   reload and offer a fresh start, never crash the app.
4. On successful submission, LocalStorage is cleared.

Key storage (open decision, see §18): the brief requires encryption but does
not say where the encryption key lives. The working design generates a
CryptoKey per browser, exports it as JWK, and stores it under a separate
LocalStorage key (`lendswift_draft_key`). This satisfies "encrypted at rest
in the browser" — the draft is not readable as plain text — but it is
obfuscation, not protection against someone with full device access. That
limitation is documented here on purpose; a passphrase-derived key (PBKDF2)
would be stronger but needs a passphrase the brief never asks the user for.

## 5. Validation architecture

One Zod schema per step in `src/schemas/` (`step1Schema.js` …
`step8Schema.js`), wired to React Hook Form through `@hookform/resolvers`
(`zodResolver`). Three layers:

- **Field rules** (in the schema): formats and ranges. Examples: mobile is
  10 digits starting 6/7/8/9; Aadhaar is 12 digits with a Verhoeff checksum;
  PAN matches `AAAAA9999A` and its 4th character is P (individual) or C
  (company); DOB gives age 21–65, exactly 21 accepted, 20 years 364 days
  rejected; loan amount min ₹50,000 with per-type caps (Personal ₹10L,
  Home ₹1Cr, Business ₹50L).
- **Cross-field rules within a step** (in the schema, using Zod refinements):
  monthly salary must be above the EMI; residence type Rented shows a rent
  amount; same-as-permanent hides and copies the permanent address.
- **Cross-step rules** (in the store/services layer, because they need data
  from more than one step): EMI must be under 50% of monthly income
  including the co-applicant's income — if over, a warning shows but
  submission is still allowed with an additional consent; age over 60 warns
  that maturity is capped at 65 and limits tenure; PAN verified makes the
  PAN copy upload optional.

Error display: every field has a label; errors appear inline under the
field, announced via `aria-live="polite"` with `role="alert"`, and focus
moves to the first error when a step fails validation.

## 6. Document upload and compression pipeline

Step 7 uses **react-dropzone** (drag-and-drop plus click-to-browse):

1. Accept only PDF, JPG, PNG. Reject anything else with a clear message.
2. Size limits from the Step 7 table: 5 MB per file by default, 10 MB for
   bank statements and property documents. Max 3 files per document type.
3. Images are compressed with the **Canvas API** before storage: max 1200px
   width, JPEG quality 0.7, stepping down by 0.1 until the file is under
   2 MB or quality reaches 0.3. PDFs are never compressed.
4. The UI shows the original size and the compressed size, so the user sees
   what happened. Image previews are thumbnails; PDFs show an icon and the
   filename.
5. Compression runs async and never blocks typing or navigation.
6. Upload progress is simulated (no real upload exists). Files are held as
   base64 in state, so a crash still recovers from the auto-save draft.
7. Which documents are mandatory depends on the earlier answers: salaried
   needs salary slips + bank statements, self-employed needs ITR + bank
   statements, business owner needs GST + ITR, home loan needs property
   documents. The required list is derived from the store (§8).

## 7. E-signature capture

**react-signature-canvas** on Step 7:

- Draw with mouse or touch; a Clear button resets the canvas.
- The signature exports as PNG base64 and is stored in the store.
- Validation is non-empty: the step cannot pass with a blank canvas.
- The signature is displayed on Step 8 (review) so the user sees what they
  signed.
- The canvas resizes responsively, and a blur overlay keeps it from being
  screen-capture friendly (per the brief).

## 8. Navigation and the conditional rules engine

All conditional logic lives in pure functions (in `src/utils/`, operating on
store state), so it can be unit-tested without rendering anything:

- `getVisibleSteps(state)` — returns the step list. Step 6 appears for
  Personal loans over ₹5,00,000 (exactly ₹5,00,000 does NOT trigger,
  ₹5,00,001 does), always for Home loans, and for Business loans over
  ₹20,00,000.
- `getRequiredDocuments(state)` — returns the mandatory document list for
  the current loan type and employment type (§6).
- `getTenureRange(loanType)`, `getAmountCap(loanType)` — Step 1 limits.
- `getLoanPurposeOptions(loanType)` — options come from the brief (see §18:
  the brief does not enumerate them, so this function is a placeholder
  until the options are confirmed).
- Relationship default: if marital status is Married, the co-applicant
  relationship defaults to Spouse.
- PIN lookup: entering a 6-digit PIN triggers a City/State lookup that
  auto-fills city and state; editing the state to something that mismatches
  the PIN shows a warning. (Data source: see §18.)
- Age under 21 blocks with a warning; age over 60 warns about the 65
  maturity cap and limits tenure.
- Entering an Aadhaar number reveals the Aadhaar consent checkbox.
- Home loan over ₹50L reveals the Passport field.
- A verified PAN makes the PAN copy upload optional.

Because these are pure functions of state, changing any answer immediately
re-derives steps, documents, and limits. There is no separate "step config"
that can drift out of sync with the data.

## 9. Folder structure

Mandatory layout from the brief (deviation costs points; the automated
checker expects it). One line of rationale per folder:

```
loan-application/
  src/
    components/
      ui/        # Reusable primitives: inputs, buttons, modals, toasts
      forms/     # One component per step: Step1LoanType.jsx, …
      wizard/    # Wizard shell, progress tracker, step navigation
    pages/       # Top-level pages (application page, success page)
    hooks/       # useAutoSave, useLoanCalculator, useStepNavigation
    utils/       # Validators, formatters, crypto helpers, rules engine
    schemas/     # One Zod schema per step: step1Schema.js, …
    constants/   # Loan types, rates, caps, document rules (SCREAMING_SNAKE_CASE)
    services/    # Simulated verification, PIN lookup, upload simulation
    store/       # Central application state (single source of truth)
  public/
    assets/images/      # Static images
    assets/documents/   # Static documents (e.g. sample forms)
  tests/
    e2e/         # Cypress journeys (kebab-case.cy.js)
    unit/        # Unit tests for utils, schemas, calculator
    integration/ # Store + auto-save + wizard navigation tests
  docs/
    requirements.md  # Day 1: what the form must do
    architecture.md  # Day 2: this document
    api.md           # Day 13-14: simulated service contracts
    user-guide.md    # Day 13-14: how to use the form
  .env.example   # Documents that the app is client-side only (no secrets)
  README.md
```

Naming (from the brief): components `PascalCase.jsx`, hooks `usePrefix`
camelCase (`useAutoSave.js`), schemas camelCase (`step1Schema.js`),
constants `SCREAMING_SNAKE_CASE`, tests `kebab-case.cy.js`.

## 10. Data flow

```
User types ──► React Hook Form (step) ──► Zod schema validates
        │                                    │ valid
        │                                    ▼
        │                         Merge into central store
        │                                    │
        │            ┌───────────┬────────────┼──────────────┐
        │            ▼           ▼            ▼              ▼
        │     EMI / fees   Step 6 + docs   Review page   useAutoSave
        │     calculator   visibility      summary       (30s, encrypted)
        │                                                            │
        │                                              LocalStorage draft
        │
        └─ Errors shown inline, aria-live, focus to first error
```

Submit flow: validate all steps → build the pre-approval summary
(amount, tenure, indicative rate, EMI, total cost, processing fee) →
check 4 consents + mandatory documents → generate UUID reference →
success modal → clear LocalStorage and in-memory form data.

Resume flow: page load → draft found and under 72h → modal →
Resume (decrypt, version-check, hydrate store, jump to saved step) or
Start Fresh (delete draft).

Money math (from the brief, implemented in `useLoanCalculator` /
`src/utils/`): rates Personal 10.5%, Home 8.5%, Business 14% per year.
EMI = P × r × (1+r)^n / ((1+r)^n − 1), r = annual rate / 12 / 100,
n = months. Total cost = (EMI × n) − P. Processing fee = 1% of amount,
min ₹2,000, max ₹25,000. All amounts formatted Indian style (10,50,000).

## 11. Tech stack

Exact installed versions (from `package.json`, Day 1). The stack is
prescribed by the brief; nothing here is a free choice.

| Technology | Version | Why it is here |
|------------|---------|----------------|
| React | 19.3.1 | Brief requires React 18+; the scaffold resolved 19.3.1, which satisfies "18+". Component UI, one component per step. |
| Vite | 8.4.0 | Brief prescribes Vite. Fast dev server, ESM builds, easy code-splitting for lazy-loaded steps. |
| @vitejs/plugin-react | 6.3.0 | Vite's React plugin (Fast Refresh, JSX transform). |
| react-hook-form | 7.92.0 | Brief prescribes it. Uncontrolled inputs, per-step forms, validation on blur, low re-renders. |
| @hookform/resolvers | 7.0.9 | Bridges Zod schemas into React Hook Form (`zodResolver`). |
| zod | 4.6.7 | Brief prescribes it. One schema per step; type-safe, composable validation, including cross-field refinements. |
| tailwindcss | 3.4.19 | Brief prescribes Tailwind only (no other CSS framework). Utility styling, LendSwift theme tokens. |
| postcss / autoprefixer | 8.5.34 / 10.7.1 | Tailwind's build pipeline; autoprefixer covers the brief's browser list (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+). |
| react-dropzone | 20.2.1 | Brief prescribes it. Drag-and-drop document uploads. |
| react-signature-canvas | 1.1.0-alpha.2 | Brief prescribes it. Mouse/touch e-signature capture. |
| cypress | 16.4.0 | Brief prescribes Cypress E2E (15 journeys, §16). |
| oxlint | 1.94.0 | Linter shipped with the Vite scaffold. See §18: the brief asks for ESLint Airbnb config; this is an open deviation to resolve. |
| Web Crypto API | built-in | AES-256-GCM encryption for auto-save. No dependency needed. |
| Canvas API | built-in | Client-side image compression before storage. |
| Vercel | — | Deployment target (static hosting for the Vite build). No server code. |

TypeScript: the brief lists TypeScript interfaces as a bonus only. The
project is JavaScript (`.jsx`), so no TypeScript dependency is installed.

## 12. Decision records

**ADR-1 — Vite + React, not Next.js.** The brief prescribes
`npm create vite@latest loan-application -- --template react`. Next.js
would add server rendering and routing the project does not need, and the
automated checker expects the Vite layout. Decision: follow the brief.

**ADR-2 — Client-side only, no backend.** The brief states it explicitly:
no real backend, DB, or API. Verification and uploads are simulated. This
keeps the whole project shippable as static files on Vercel and keeps the
focus on the form. Consequence: nothing is "submitted" to a server; the
success modal and UUID are generated in the browser, and the brief's own
Day 15 checklist says "deployed if applicable".

**ADR-3 — Zod schemas, one per step, validated through React Hook Form.**
The brief prescribes React Hook Form + Zod via `@hookform/resolvers`. One
schema per step keeps validation next to the step it belongs to and makes
the "validate current step before Next" rule trivial: the wizard just runs
the current step's schema.

**ADR-4 — LocalStorage for drafts, not IndexedDB or cookies.** The brief
prescribes LocalStorage with the key `lendswift_draft_[loanType]` and a
72-hour TTL. LocalStorage is synchronous and simple, and the draft is small
(encrypted JSON plus base64 files). Consequence: drafts live on one browser
only and are capped by LocalStorage size (~5 MB); files are compressed
first (§6) to stay inside that budget.

**ADR-5 — Central store, no state library.** The brief does not prescribe a
state library. The app's state is one form plus a handful of flags, so a
small store in `src/store/` is enough and avoids a dependency the brief
never asked for. If the store grows past what is manageable, this decision
gets revisited on Day 9 (integration).

## 13. Performance budget

Targets from the brief, and how the architecture meets them:

| Target | How it is met |
|--------|---------------|
| Main bundle < 300 KB gzipped | Steps lazy-loaded with `React.lazy` (only Step 1 in the first bundle). Day 1 build: 221.92 KB total, 69.16 KB gzipped — well inside the budget before any step code exists. |
| LCP < 2.5s on 4G | Small first bundle, no render-blocking work, no backend round-trips. |
| Step transition < 200ms | Step change is a local state update; the next step is pre-loaded while the current one is filled in. |
| Validation feedback < 100ms after blur | Zod validation runs synchronously in the browser on blur. |
| Auto-save write < 50ms | Debounced serialise + encrypt; the crypto operation is async and off the typing path. |
| Memory < 50 MB | Compressed images only, base64 files purged on submit. |
| Lighthouse | Performance 85 target / 95+ excellent, Accessibility 90/100, Best Practices 90/100, SEO 80/90+. Measured on Day 12. |

## 14. Accessibility approach (WCAG 2.1 AA)

- Every field has a `<label>`. No placeholder-only inputs.
- Errors use `aria-live="polite"` and `role="alert"`, and focus moves to
  the first error when a step fails.
- Focus moves to the first input of each step when the step changes.
- The whole form works keyboard-only: tab order follows the visual order,
  radio groups and dropdowns are native controls, and the wizard buttons
  are real `<button>` elements.
- Contrast: primary #1F4E79 on white and white text on #1F4E79 both pass
  4.5:1 for normal text; the accent green #27AE60 is used for success
  states and large text, error red #E74C3C for errors, warning amber
  #F39C12 for warnings — all checked against the 4.5:1 (normal) / 3:1
  (large) thresholds during Day 4 styling.
- The progress tracker announces the current step to screen readers.
- Responsive from 320px to 1920px (single column on mobile, the brief's
  range).

## 15. Security and PII handling

- Aadhaar is displayed as the last 4 digits only, everywhere, including
  the review page and the draft metadata.
- No PII is written to `console.log` in production (Day 15 checklist:
  remove all console.logs before submission).
- Form data is cleared from memory on unmount and from LocalStorage on
  successful submission.
- No personal data ever leaves the browser: there is no backend to send it
  to, and the "verification" calls are simulated in-page.
- The e-signature canvas has a blur overlay so it is not screen-capture
  friendly (per the brief).
- Drafts are encrypted at rest in the browser (§4), with the key-storage
  limitation documented there.

## 16. Testing strategy

Minimum 15 Cypress E2E journeys (the brief's Part E), each mapped to the
part of the architecture it exercises:

| # | Journey | Priority | What it proves |
|---|---------|----------|----------------|
| 1 | Personal loan happy path | P0 | Steps 1–8 end to end, submit works |
| 2 | Home loan with co-applicant | P0 | Step 6 always appears for Home; property docs required |
| 3 | Business loan full flow | P0 | Business branch, GST + ITR documents |
| 4 | Validation errors | P0 | Empty Step 2 shows 10 errors |
| 5 | Back navigation | P1 | Change type to Home; Step 2 data persists |
| 6 | PAN / Aadhaar validation | P1 | Format + Verhoeff + simulated verify badge |
| 7 | PIN 110001 lookup | P1 | PIN auto-fills City/State |
| 8 | Employment switching | P1 | Salaried → Self-Employed clears salaried data |
| 9 | Step 6 visibility | P0 | ₹4L Personal hides Step 6, ₹8L shows it |
| 10 | Upload + compression | P1 | 3 MB image compressed under 2 MB |
| 11 | E-signature | P1 | Blank canvas rejected, drawn signature accepted |
| 12 | Auto-save + resume | P0 | Reload shows resume modal, state restored |
| 13 | Keyboard navigation | P1 | Whole flow completable without a mouse |
| 14 | Rapid navigation stress | P1 | 10× Next presses, no duplicate submissions |
| 15 | Cross-step dependency | P0 | Step 1 amount 3L → 8L inserts Step 6 |

Missing a P0 test costs −30 points each, a P1 −15, and P2 tests add up
to +30 bonus. Unit tests cover the pure logic: validators, the Verhoeff
checksum, EMI math, Indian number formatting, the rules engine (§8), and
the crypto round-trip. Integration tests cover the store + auto-save and
wizard navigation. The `test:e2e` npm script is added when the Cypress
setup lands (Day 12); the WCAG checklist (E2) and QA stress test (E3:
corrupt LocalStorage, 3 tabs on the same draft, 120 wpm typing, edge
cases) run on Day 12 as well.

## 17. Deployment plan

- **Target:** Vercel, static site. `npm run build` produces `dist/`; Vercel
  serves it directly. No server functions, no environment secrets — the app
  is client-side only, and `.env.example` documents that.
- **Branches:** `main` is always deployable. One feature branch per step
  plus cross-cutting branches (`docs/architecture`, …), merged by PR.
  Minimum 40 commits total, no commit over 500 lines, Conventional Commits.
- **Days 13–14:** deploy the production build, add the live URL to the
  README, take screenshots of each step for the README, and verify the
  Lighthouse targets on the deployed URL.
- **Day 15:** final commit `chore: prepare for submission` (no TODOs, no
  console.logs, ESLint clean, tests passing), then transfer repo ownership
  to `ZethetaIntern` on GitHub and submit the package via the course page.

## 18. Risks and open questions

Risks:

- **Bundle creep:** step components, dropzone, and signature-canvas all add
  weight. Mitigation: lazy-load steps, keep the first bundle minimal, and
  check the build size on every commit (Day 1: 69.16 KB gzipped, cap 300 KB).
- **LocalStorage size:** base64 documents plus the draft can approach the
  ~5 MB LocalStorage cap. Mitigation: image compression (§6) and the
  3-files-per-type limit. If a draft still exceeds the cap, the auto-save
  must fail loudly with a toast, never silently.
- **Three tabs, one draft:** the brief's stress test opens 3 tabs on the
  same draft. Last-write-wins will clobber data. Mitigation (Day 9): listen
  to the `storage` event and warn when another tab changes the draft.
- **Key storage for auto-save encryption (§4):** the key lives in
  LocalStorage next to the ciphertext, so the encryption is obfuscation
  against casual inspection, not true at-rest security. Documented as a
  known limitation; a passphrase-derived key would be stronger but the
  brief never asks the user for a passphrase.

Open questions (the brief does not answer these; nothing here is invented):

1. **Loan Purpose options** are not enumerated in the brief. The
   `getLoanPurposeOptions()` function is a placeholder until the options
   per loan type are confirmed (planned: sensible options per type, to be
   confirmed on Day 3).
2. **Property Details (Home) and Business Information (Business)
   sub-form fields** are not listed in the brief. Planned as sub-sections
   inside Step 5; exact fields to be confirmed on Day 3.
3. **No per-dimension points** are given for the 1000-point rubric, so the
   relative weight of each dimension is unknown. Nothing is optimised
   toward a specific dimension.
4. **PIN → City/State lookup data source** is not specified in the brief.
   Planned: a local lookup table for common PINs with manual override when
   a PIN is not in the table; to be confirmed on Day 3.
5. **Linter mismatch:** the brief asks for ESLint with the Airbnb config
   plus react-hooks, jsx-a11y, and import plugins, zero errors. The Day 1
   scaffold ships oxlint instead. To be resolved before Day 12 (install the
   ESLint Airbnb setup or formally record oxlint as the replacement).
6. **`test:e2e` npm script** is referenced in the README but not yet added
   to `package.json`. To be added when the Cypress setup lands (Day 12).
7. **Encryption key storage** (§4): confirm the JWK-in-LocalStorage
   approach, or switch to a passphrase-derived key if the evaluator
   expects stronger at-rest protection.

*Document written on Day 2 (Nov 30, 2026). Nothing in this document is
invented beyond the brief; gaps are listed in §18.*
