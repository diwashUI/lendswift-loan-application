# LendSwift — UI/UX Design (Day 3)

> Day 3 of the 15-day plan: Database Design & UI/UX Design.
> This document is the design specification the Day 4 build will follow:
> design system, layout, per-step screens, states, accessibility and
> responsive behaviour. Everything comes from the brief; the brief's own
> gaps are listed as open questions at the end, not filled in with guesses.
> The brief's goal: cut the current form's 45% abandonment and lift
> completion from 55% to 85%+.

## 1. Design principles

1. **One step, one job.** Each of the 8 steps asks for one kind of
   information and nothing else. The user always knows what this screen
   is for and what comes next.
2. **Never lose work.** Auto-save every 30 seconds, a visible "Draft
   saved" confirmation, and a resume modal on return. Abandonment drops
   when returning is painless.
3. **Errors are local and immediate.** Validation feedback appears under
   the field, within 100 ms of blur, in plain words. Errors never appear
   only at the top of the page, and never only after pressing Next.
4. **No surprises.** Conditional fields appear with a short explanation
   of why ("Home loans over Rs 50 lakh need a passport"). Amounts, EMI
   and fees are shown live as the user types, so the cost is never a
   shock at Step 8.
5. **Trust looks calm.** This is a money form. The visual language is
   quiet, spacious and bank-like: deep blue, one green accent, generous
   whitespace, no decoration that competes with the fields.

## 2. Design system

### 2.1 Colour

| Token | Hex | Use |
| --- | --- | --- |
| Primary | `#1F4E79` | Headers, primary buttons, step indicator (active), links |
| Primary dark | `#163A5C` | Button hover, header background |
| Primary light | `#2E6DA4` | Focus rings, subtle highlights |
| Accent | `#27AE60` | Success states, Verified badges, progress fill, completed steps |
| Accent dark | `#1E8449` | Accent hover |
| Error | `#E74C3C` | Field errors, error text, destructive actions |
| Warning | `#F39C12` | Warnings (age over 60, EMI over 50% of income, edited state mismatch) |
| Text | `#1F2937` | Body copy |
| Muted text | `#6B7280` | Helper text, labels for optional fields |
| Page background | `#F8FAFC` | App background |
| Surface | `#FFFFFF` | Cards, inputs |
| Border | `#D1D5DB` | Input borders, dividers |

Already implemented in `tailwind.config.js` (primary, accent, error,
warning scales) and `src/index.css` (CSS variables). Contrast ratios
computed against white (verified, not assumed): primary `#1F4E79` is
8.7:1, body text `#1F2937` is 14.7:1, both pass AA for normal text. The
brief's error red `#E74C3C` is only 3.8:1 on white, which FAILS the
4.5:1 bar for normal text, so small error text must use the darker
`#C0392B` (5.4:1, passes) and the bright red is kept only for icons,
borders and large text. Warning `#F39C12` is 2.2:1 and even its dark
variant `#D68910` is 2.8:1, so warning copy is always dark body text
with an amber icon beside it, never amber text on its own.

### 2.2 Typography

- Font: Inter, system-ui fallback. Already set in Tailwind config.
- Page title (step heading): 24 px, semibold, primary colour.
- Section heading inside a step: 18 px, semibold.
- Field label: 14 px, medium, dark grey. Required fields carry a red
  asterisk; optional fields carry "(optional)" in muted text, never just
  the absence of an asterisk.
- Helper text: 13 px, muted. Error text: 13 px, error red.
- Body copy: 16 px minimum for readable text (form instructions, modal
  copy). Nothing the user must read is smaller than 13 px.

### 2.3 Spacing and layout

- Max content width 720 px, centred. A loan form is a reading task; wide
  lines slow people down and hide the Next button off-screen.
- One column for all fields. Two columns only for genuinely paired short
  fields (First Name / Last Name, City / PIN) and only above 640 px.
- 24 px vertical gap between fields, 32 px between sections inside a
  step, 48 px above the navigation buttons.
- Cards: white surface, 1 px border, 8 px radius, 24 px padding on
  desktop, 16 px on mobile. No drop shadows on form cards (shadows are
  reserved for modals and toasts).

### 2.4 Components

- **Text input:** 44 px tall (touch target), 1 px border, 6 px radius,
  16 px font. Focus: 2 px primary-light ring, no outline removal.
- **Select:** same sizing as text input; native select element, styled.
- **Radio:** custom circles, 20 px, primary fill when checked; options
  shown as a vertical list, or as selectable cards for Loan Type
  (Personal / Home / Business) with a one-line description each.
- **Checkbox:** 20 px square, primary fill when checked.
- **Primary button:** primary background, white text, 48 px tall, full
  width on mobile, auto width on desktop, radius 6 px. Disabled state:
  50% opacity, not-allowed cursor, and a visible reason (for example
  "Complete the 4 consents to continue" under the Submit button).
- **Secondary button:** white background, primary border and text
  (Back, Clear signature, Start Fresh).
- **Error message:** error-red text with a small warning icon, `role="alert"`,
  placed directly under the field it belongs to.
- **Toast:** bottom centre, dark background, white text, auto-dismiss
  2 seconds ("Draft saved at 10:30 AM").
- **Modal:** centred, max 480 px wide, dimmed backdrop, focus trapped
  inside, Escape closes (except the resume modal, which must be answered
  with Resume or Start Fresh).

## 3. Page structure (every step)

```
+--------------------------------------------------+
| LendSwift logo        [Save status: Draft saved] |
+--------------------------------------------------+
| Step 3 of 8  [progress bar, accent fill]         |
| Personal Info                                    |
| Tell us about yourself.                          |
+--------------------------------------------------+
|                                                  |
|  (step fields, one column)                       |
|                                                  |
+--------------------------------------------------+
| [Back]                              [Continue]   |
+--------------------------------------------------+
```

- **Header:** logo left, save status right ("Saving…", "Draft saved at
  10:30 AM", or "All changes saved"). The save status is the user's
  proof their work is safe.
- **Step indicator:** "Step 3 of 8" plus a progress bar. Completed steps
  are clickable to go back and edit; the current step is highlighted;
  future steps are shown but not clickable until reached. Step 6
  (Co-Applicant) appears in the indicator only when it applies, and the
  total count updates (7 or 8 steps shown honestly, never a phantom step).
- **Step heading + one-line description:** the heading names the
  information ("Personal Info"), the description says why it is needed
  ("Tell us about yourself."). No step is left with a bare heading.
- **Navigation:** Back (secondary) left, Continue (primary) right.
  Continue validates only the current step. Back never validates and
  never loses data.
- **Focus:** on entering a step, focus moves to the first input of that
  step (or the step heading if the step has no input). Focus is visible
  at all times; keyboard-only navigation must reach every control.

## 4. Per-step screens

### Step 1 — Loan Selection

- Loan Type as three selectable cards (Personal / Home / Business), each
  with a one-line description and its rate (Personal 10.5%, Home 8.5%,
  Business 14% p.a.). Rate is shown here, not hidden until Step 8.
- Loan Amount: number input with live Indian formatting (`10,50,000`)
  and the allowed range shown under the field ("Rs 50,000 to Rs 10 lakh
  for Personal loans"). Out-of-range shows an error, not a silent clamp.
- Loan Tenure: dropdown, options limited by loan type (Personal 12–60
  months, Home 60–360, Business 12–120). Changing loan type resets the
  tenure options and clears an out-of-range selection.
- Loan Purpose: dropdown, options depend on loan type (option list is an
  open question, section 8).
- Referral Code: optional, alphanumeric 6–10 characters, helper text
  says so.
- **Live summary card** (right of the form on desktop, below it on
  mobile): amount, tenure, indicative rate, EMI, total cost, processing
  fee. Updates as the user types. This is the same card Step 8 shows,
  so the numbers never change between steps.

### Step 2 — Personal Info

- First Name / Last Name side by side (above 640 px), alpha only, min
  2 characters.
- Date of Birth: date input. Age 21–65 accepted. Under 21 blocks with a
  warning and prevents continuing; over 60 warns that tenure is limited
  so the loan matures by age 65. Exactly 21 accepted, 20 years 364 days
  rejected.
- Gender radio (Male / Female / Other), Marital Status dropdown
  (Single / Married / Divorced / Widowed).
- Father's Name, Mother's Name: alpha only.
- Mobile: 10 digits, must start 6/7/8/9. Email: standard format check.
- Aadhaar: 12 digits, Verhoeff checksum, input shows only the last 4
  digits once entered (masked display, full value kept encrypted in the
  draft).

### Step 3 — KYC & Verification

- PAN: format `AAAAA9999A`, 4th character P (individual) or C (company).
  A "Verify" button runs the simulated check (1.5 s spinner, then a
  green Verified badge). A verified PAN makes the PAN copy upload
  optional in Step 7; the UI says so on the spot.
- Aadhaar: 12 digits, Verhoeff. Once entered, the Aadhaar Consent
  checkbox appears below it with the consent text.
- Voter ID: optional, format `ABC1234567`.
- Passport: shown only for Home loans over Rs 50 lakh, with the reason
  stated ("Home loans above Rs 50 lakh need a passport").

### Step 4 — Address

- Current Address Line 1 (required, max 100 chars), Line 2 optional.
- PIN: 6 digits; on a complete valid PIN the City and State auto-fill.
  City and State are shown as filled inputs the user can correct; if the
  user edits State to something that mismatches the PIN, a warning
  appears (not an error; the user can continue).
- Residence Type radio (Owned / Rented / Family Owned). Rented shows a
  Rent Amount field.
- Years at Current Address (0–50). Under 1 year shows a
  previous-address section.
- "Same as Permanent Address" checkbox: when checked, the permanent
  address section hides and the current address is copied. Unchecking
  restores the section with the copied values still editable.

### Step 5 — Employment & Income

- Employment Type radio (Salaried / Self-Employed / Business Owner).
  Switching type clears the other path's stored fields immediately and
  says so ("Your salaried details were cleared").
- Salaried path: Employer Name, Designation, Work Experience (0–40 y),
  Monthly Salary (min Rs 15,000, must be more than the EMI), Salary
  Account Bank (dropdown, top 20 Indian banks), Office Address.
- Self-Employed / Business Owner path: Business Name, Business Type
  (Sole Proprietorship / Partnership / Private Limited / LLP), Annual
  Turnover (min Rs 5,00,000), Years in Business (0–50), Monthly Income
  (Self-Employed, min Rs 25,000, must be more than the EMI), GST Number
  (Business Owner, `22AAAAA0000A1Z5`), Office / Business Address.
- Home Loan shows a Property Details sub-form; Business Loan shows a
  Business Information sub-form (fields are an open question, section 8).
- Income vs EMI check: EMI must be under 50% of monthly income
  (including co-applicant income when Step 6 applies). Over 50% shows a
  warning and requires an additional consent; submission stays allowed.

### Step 6 — Co-Applicant (conditional)

- Appears for Personal loans over Rs 5,00,000, always for Home loans,
  and for Business loans over Rs 20,00,000. Exactly Rs 5,00,000 Personal
  does not trigger it; Rs 5,00,001 does.
- Name, Relationship (Spouse / Parent / Sibling / Business Partner;
  Spouse is the default when Marital Status is Married), PAN, Income
  (min Rs 10,000), Consent checkbox, and a signature pad.
- When the step appears or disappears because of a Step 1 amount change,
  the step indicator updates and the user is told ("A co-applicant is
  now required for this loan amount").

### Step 7 — Documents

- One upload card per required document type, each showing: document
  name, who it applies to, accepted formats, size limit, and status
  (Not uploaded / Uploaded / Compressed from 3.1 MB to 1.4 MB).
- Drag-and-drop area plus a Browse button (React Dropzone). Simulated
  progress bar during upload. Image previews as thumbnails; PDFs as an
  icon plus filename. Max 3 files per type; remove button per file.
- E-signature canvas at the bottom of the step: draw with mouse or
  touch, Clear button, responsive sizing. Empty signature blocks
  continuing, with the message "Please sign above to continue".
- Compression feedback: when an image is compressed, the card shows the
  original and compressed sizes (the brief's transparency requirement).

### Step 8 — Review & Consent

- Summary per section (Loan, Personal, KYC, Address, Employment,
  Co-Applicant if any, Documents), each with an Edit button that jumps
  back to that step without losing data.
- Pre-Approval Summary card: amount, tenure, indicative rate, EMI,
  total cost, processing fee. Same numbers as the Step 1 live card.
- E-signature shown (from Step 7) with an Edit link.
- Four mandatory consent checkboxes, each with its full text:
  accuracy of information; CIBIL/Equifax credit check; Terms &
  Conditions; SMS/Email/WhatsApp communications. Plus the extra EMI
  consent when EMI is over 50% of income.
- Submit button disabled until the 4 consents are ticked and all
  mandatory documents are uploaded; the reason is shown under the button.
- Success modal on submit: reference number (client-side UUID), a short
  confirmation, and a button to download the PDF summary (bonus item).

## 5. States and feedback

| State | Design |
| --- | --- |
| Loading (PAN/Aadhaar verify) | Inline spinner in the button, 1.5 s, then green Verified badge |
| Saving draft | Header status "Saving…", then "Draft saved at [time]" toast, 2 s |
| Error | Red text + icon under the field, `role="alert"`, field border red |
| Warning | Amber text + icon, does not block continuing (age over 60, EMI over 50%, edited state) |
| Empty | Helper text under the field explains the format before the user types |
| Disabled | 50% opacity, reason shown next to or under the control |
| Success | Green Verified badge, green check on completed steps |
| Corrupt draft | Plain-language modal, fresh start offered, no technical error shown |
| Offline / quota | Warning toast; the last good draft is kept, nothing is deleted to make room |

## 6. Accessibility (WCAG 2.1 AA)

- Every field has a visible `<label>` linked by `htmlFor`/`id`. No
  placeholder-only labels.
- Errors use `aria-live="polite"` regions and `role="alert"`; error
  text is announced, not just coloured.
- Focus moves to the first input on step change; focus is never lost
  when a conditional field appears or disappears.
- Full keyboard operation: Tab order follows the visual order, radio
  groups use arrow keys, modals trap focus, Escape closes (except the
  resume modal).
- Contrast: 4.5:1 for normal text, 3:1 for large text and icons.
  Error text uses the dark variant `#C0392B` (5.4:1); warning amber is
  never used for text, only for icons beside dark warning copy (see
  section 2.1).
- Touch targets at least 44 px. The signature canvas works with mouse
  and touch.
- Reduced motion: step transitions are a simple fade; with
  `prefers-reduced-motion` they are instant.

## 7. Responsive behaviour

- 320–640 px (mobile): single column, full-width buttons, step
  indicator collapses to "Step 3 of 8" text plus progress bar, live
  summary card moves below the form, upload cards stack.
- 641–1024 px (tablet): single column form, summary card below the
  form, two-column pairs allowed.
- 1025–1920 px (desktop): 720 px form column centred, live summary
  card visible beside the form on Steps 1 and 8.
- The signature canvas resizes to its container; the blur overlay
  (anti-screen-capture, per the brief) covers the canvas at rest.

## 8. Open questions (brief gaps, not filled in)

1. **Loan Purpose options** — options depend on loan type but are not
   listed in the brief. Needed before Day 4 builds Step 1.
2. **Property Details / Business Information sub-form fields** — named
   but not enumerated. Needed before Step 5 is built.
3. **PIN lookup data source** — City/State auto-fill needs a source;
   the brief names none. A bundled table or a small common-PIN lookup
   are the options; the brief does not choose.
4. **Design assets** — the brief names `public/assets/images` and
   `/documents` folders but supplies no logo, illustration or brand
   asset. The Day 4 build uses a text wordmark ("LendSwift") until an
   asset decision exists.
5. **Resume modal copy** — the brief gives the modal's meaning ("You
   have a saved application for [Loan Type]. Resume or Start Fresh?")
   but not its exact wording; the wording in this doc is the
   implementation's best reading of it.

## 9. What this document does not cover

- Data shapes, keys, encryption and TTL: see `docs/database-design.md`.
- Validation rules per field: see `docs/requirements.md` (Day 1) and
  the per-step Zod schemas, built from Day 4.
- Architecture, state management and testing strategy: see
  `docs/architecture.md` (Day 2).
