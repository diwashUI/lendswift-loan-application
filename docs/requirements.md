# LendSwift — Multi-Step Loan Application Form: Requirements

**Client:** LendSwift, a fictional Indian digital lending startup.
**Project:** Zetheta Project 493560A — Front End Developer Multi Step Loan Application Form.
**Role:** Full Stack Engineer (order 205419/2026-27).
**Timeline:** Day 1 of 15 (Nov 29 – Dec 13, 2026; extended window to Dec 28, 2026).
**Status:** Day 1 deliverable — Requirement Analysis & Project Planning.

---

## 1. Project Scope

### 1.1 Problem
LendSwift's current loan application form has a **45% abandonment rate** (55% completion).
The goal is a production-grade replacement that lifts completion to **85%+**.

### 1.2 In scope
- A multi-step loan application form: **50+ fields across 8 steps**.
- Three loan types: Personal, Home, Business.
- Real-time validation, conditional logic, cross-step validation.
- Document uploads with image compression and simulated progress.
- Auto-save with recovery (encrypted LocalStorage).
- Progress tracking, digital signature capture, offer selection.
- Review & consent step with pre-approval summary, submission, and success state.
- Responsive design (320–1920px), WCAG 2.1 AA accessibility.
- Client-side only: **no real backend, database, or API**.

### 1.3 Out of scope
- Any real backend, database, or live API integration.
- Real PAN/Aadhaar verification against government systems (simulated only).
- Real credit bureau checks (CIBIL/Equifax consent is collected, not executed).
- Real payment processing or loan disbursal.
- A downloadable PDF summary is a bonus, not a requirement.

---

## 2. The 8 Steps — Fields and Validation Rules

### Step 1 — Loan Selection (5 fields)
| Field | Type | Validation |
|---|---|---|
| Loan Type | Radio: Personal / Home / Business | Required |
| Loan Amount | Number, INR formatted | Required; min ₹50,000; max Personal ₹10,00,000, Home ₹1,00,00,000, Business ₹50,00,000 |
| Loan Tenure | Dropdown (months) | Required; Personal 12–60, Home 60–360, Business 12–120 |
| Loan Purpose | Dropdown | Required; options depend on loan type (not enumerated in the brief) |
| Referral Code | Text | Optional; alphanumeric, 6–10 characters |

### Step 2 — Personal Information (10 fields)
| Field | Validation |
|---|---|
| First Name | Required; alphabetic only, min 2 characters |
| Last Name | Required; alphabetic only, min 2 characters |
| Date of Birth | Required; age 21–65; no future date; exactly 21 accepted, 20y 364d rejected |
| Gender | Radio: Male / Female / Other; required |
| Marital Status | Single / Married / Divorced / Widowed; required |
| Father's Name | Required; alphabetic |
| Mother's Name | Required; alphabetic |
| Mobile | Required; 10 digits, starts with 6/7/8/9 |
| Email | Required; RFC 5322 format |
| Aadhaar | Required; 12 digits, Verhoeff checksum; display only last 4 digits |

### Step 3 — KYC (5 fields)
| Field | Validation |
|---|---|
| PAN | Required; format AAAAA9999A; 4th character P (individual) / C (company); simulated verification (1.5s spinner, green Verified badge) |
| Aadhaar | Required; 12 digits, Verhoeff checksum |
| Aadhaar Consent | Checkbox; shown once Aadhaar is entered |
| Voter ID | Optional; format ABC1234567 |
| Passport | Optional; shown only if Home Loan > ₹50,00,000 |

### Step 4 — Address (9 fields)
| Field | Validation |
|---|---|
| Current Address Line 1 | Required; max 100 characters |
| Current Address Line 2 | Optional |
| PIN | Required; 6 digits; triggers City/State lookup |
| City | Auto-filled from PIN |
| State | Dropdown, auto-filled; warn if edited state mismatches PIN |
| Residence Type | Radio: Owned / Rented / Family Owned; required |
| Years at Current Address | Required; 0–50 |
| Rent Amount | Shown only if Residence Type is Rented |
| Same as Permanent Address | Checkbox; hides the permanent-address section and copies values |
| Permanent Address | Required unless "Same as Permanent" is checked |
| Previous Address | Section shown if Years at Current Address < 1 |

### Step 5 — Employment & Income (14 fields)
Common field:

| Field | Validation |
|---|---|
| Employment Type | Radio: Salaried / Self-Employed / Business Owner; required |

**Salaried sub-form:**
Employer Name; Designation; Work Experience 0–40 years; Monthly Salary (min ₹15,000 and greater than EMI); Salary Account Bank (top 20 Indian banks); Office Address.

**Self-Employed / Business Owner sub-form:**
Business Name; Business Type (Sole Proprietorship / Partnership / Private Limited / LLP); Annual Turnover (min ₹5,00,000); Years in Business 0–50; Monthly Income (Self-Employed, min ₹25,000 and greater than EMI); GST Number (Business Owner, format 22AAAAA0000A1Z5); Office/Business Address.

**Loan-type sub-forms (fields not listed in the brief):**
Property Details sub-form for Home Loan; Business Information sub-form for Business Loan.

### Step 6 — Co-Applicant (6 fields, conditional)
**Visibility:** appears for Personal loans over ₹5,00,000, always for Home loans, and for Business loans over ₹20,00,000. Exactly ₹5,00,000 Personal does NOT trigger; ₹5,00,001 does.

| Field | Validation |
|---|---|
| Name | Required; alphabetic, min 2 characters |
| Relationship | Spouse / Parent / Sibling / Business Partner; Spouse is default if applicant is Married |
| PAN | Required; same PAN format rules as Step 3 |
| Income | Required; min ₹10,000 |
| Consent | Checkbox; required |
| Signature | Required (co-applicant signature) |

### Step 7 — Documents (10 document types)
| Document | Format / Size | Required for |
|---|---|---|
| PAN Copy | PDF/JPG/PNG, 5 MB | All |
| Aadhaar Front + Back | 5 MB each | All |
| Salary Slips (last 3 months) | PDF, 5 MB each | Salaried |
| Bank Statements (last 6 months) | PDF, 10 MB | All |
| ITR (last 2 years) | PDF, 5 MB each | Self-Employed / Business Owner |
| Property Documents | PDF, 10 MB | Home |
| Business Registration | PDF, 5 MB | Business |
| GST Returns (last 2 quarters) | PDF, 5 MB each | Business Owner |
| Photo | JPG/PNG, 2 MB | All |
| E-Signature | Canvas capture | All (required, non-empty) |

Rules: max 3 files per document type; PDF/JPG/PNG only; simulated upload progress; preview thumbnails for images, PDF icon + filename for PDFs; drag-drop via React Dropzone; image compression via Canvas API (max 1200px width, JPEG quality 0.7, reduce by 0.1 until under 2 MB or quality 0.3; PDFs not compressed; non-blocking async; show original + compressed sizes); crash recovery from auto-save base64.

### Step 8 — Review & Consent
- Summary of every section with an Edit button per section.
- Pre-Approval Summary: loan amount, tenure, indicative interest rate, EMI, total cost, processing fee.
- **4 mandatory consents:** (1) accuracy of information; (2) CIBIL/Equifax credit check; (3) Terms & Conditions; (4) SMS/Email/WhatsApp communications.
- E-signature displayed.
- Submit is disabled until all 4 consents are given and all mandatory documents are uploaded.
- On submit: success modal with a client-side generated UUID reference number; LocalStorage draft cleared.
- Downloadable PDF summary is a bonus, not required.

---

## 3. Conditional Logic (14 rules)

1. Home Loan shows the Property Details sub-form and Property Documents.
2. Business Loan shows the Business Information sub-form and Business Documents.
3. Salaried applicants need Salary Slips + Bank Statements.
4. Self-Employed applicants need ITR + Bank Statements.
5. Business Owner applicants need GST Returns + ITR.
6. Step 6 (Co-Applicant) visibility follows the Step 1 amount thresholds (Section 2, Step 6).
7. Marital Status "Married" defaults Co-Applicant Relationship to Spouse.
8. Residence Type "Rented" shows the Rent Amount field.
9. "Same as Permanent Address" hides the permanent-address section and copies current address values.
10. Age under 21 blocks progression with a warning.
11. Age over 60 warns that maximum maturity is 65 and limits tenure.
12. Entering Aadhaar shows the Aadhaar Consent checkbox.
13. Home Loan over ₹50,00,000 shows the Passport field.
14. A verified PAN makes the PAN Copy document optional.
15. Switching Employment Type from Salaried to Self-Employed must clear salaried data (no stale data leaks).
16. Changing the Step 1 amount (e.g. Personal ₹3,00,000 to ₹8,00,000) must insert Step 6 into the flow.

---

## 4. Cross-Step Dependencies (14)

- EMI must be under 50% of monthly income (including co-applicant income); if over, show a warning but allow submission with an additional consent.
- Loan Amount and Tenure (Step 1) drive the EMI, total cost, and processing fee shown in Step 8.
- Loan Type (Step 1) drives which Step 5 sub-form, Step 7 documents, and Step 6 visibility apply.
- DOB (Step 2) drives the age block/warning rules and the tenure limit for applicants over 60.
- Marital Status (Step 2) drives the Co-Applicant Relationship default.
- Aadhaar entry (Step 2/3) drives the consent checkbox in Step 3.
- PIN (Step 4) drives City/State auto-fill; an edited State that mismatches the PIN warns.
- Years at Current Address (Step 4) drives the previous-address section.
- Employment Type (Step 5) drives which income fields and which documents are mandatory.
- Monthly Income / Salary (Step 5) and Co-Applicant Income (Step 6) drive the EMI affordability check.
- PAN verification state (Step 3) drives whether the PAN Copy document is mandatory.
- Step 6 visibility depends on the Step 1 amount and loan type.
- Changing Step 1 after later steps are filled must re-evaluate Step 6 and document requirements.
- Corrupted LocalStorage must be detected on reload and the user offered a fresh start.

---

## 5. Money Math

- Interest rates: Personal **10.5% p.a.**, Home **8.5% p.a.**, Business **14% p.a.**
- EMI = P × r × (1+r)^n / ((1+r)^n − 1), where r = annual rate / 12 / 100, n = tenure in months.
- Total Cost = (EMI × n) − P.
- Processing Fee = 1% of loan amount, minimum ₹2,000, maximum ₹25,000.
- Amounts displayed in Indian number formatting (e.g. 10,50,000).

---

## 6. Auto-Save & Recovery

- Auto-save every **30 seconds**: serialise form state to JSON, encrypt with **AES-256-GCM via Web Crypto**, store in LocalStorage under key `lendswift_draft_[loanType]`.
- Metadata: `{ version: "1.0", timestamp: ISO, step, loanType }`.
- Toast "Draft saved at [time]", auto-dismiss after 2 seconds.
- Write under 50ms, debounced (useAutoSave hook).
- On load: a draft under 72 hours old shows a modal — "You have a saved application for [Loan Type]. Resume or Start Fresh?"
  - Resume: decrypt, validate schema version, restore the saved step.
  - Start Fresh, or schema validation failure: delete the stored state.
- Drafts older than 72 hours are purged.
- LocalStorage is cleared on successful submission.

---

## 7. Uploads & E-Signature

- Validation: PDF/JPG/PNG only; per-type size limits from the Step 7 table; max 3 files per document type.
- Image compression via Canvas API: max 1200px width, JPEG quality 0.7, reduce by 0.1 until under 2 MB or quality 0.3; PDFs are not compressed; compression is non-blocking and async; show original and compressed sizes.
- Preview thumbnails for images; PDF icon + filename for PDFs.
- Drag-drop via React Dropzone; simulated upload progress.
- Crash recovery from auto-save base64.
- E-signature: react-signature-canvas, mouse + touch support, Clear button, PNG base64 export, non-empty validation, shown in Step 8, responsive sizing, blur overlay (not screen-capture-friendly).

---

## 8. Non-Functional Requirements

### 8.1 Performance
- Largest Contentful Paint < 2.5s on 4G.
- Step transition < 200ms.
- Validation feedback < 100ms after blur.
- Auto-save write < 50ms.
- Main bundle < 300 KB gzipped (lazy-load steps).
- Memory usage < 50 MB.

### 8.2 Accessibility (WCAG 2.1 AA)
- Labels on every field.
- `aria-live="polite"` and `role="alert"` for error messages.
- Focus moves to the first input of each step.
- Full keyboard-only navigation.
- Contrast 4.5:1 for normal text, 3:1 for large text.

### 8.3 Security & Privacy
- PII masked (last 4 digits only for Aadhaar).
- No PII in `console.log` in production.
- Form data cleared from memory on unmount.
- Auto-save payload encrypted (AES-256-GCM).

### 8.4 Browser Support & Responsive
- Chrome 90+, Firefox 88+, Safari 14+, Edge 90+.
- Responsive from 320px to 1920px.

### 8.5 Lighthouse targets
| Dimension | Target | Excellent |
|---|---|---|
| Performance | 85 | 95+ |
| Accessibility | 90 | 100 |
| Best Practices | 90 | 100 |
| SEO | 80 | 90+ |

---

## 9. Testing Requirements

- Minimum **15 E2E tests, 15 unique journeys** (Cypress):
  1. Personal loan happy path (P0)
  2. Home loan with co-applicant (P0)
  3. Business loan full flow (P0)
  4. Validation errors — empty Step 2, 10 errors (P0)
  5. Back navigation — change type to Home, Step 2 data persists (P1)
  6. PAN/Aadhaar validation (P1)
  7. PIN 110001 lookup (P1)
  8. Employment type switching (P1)
  9. Step 6 visibility — ₹4,00,000 hidden vs ₹8,00,000 visible (P0)
  10. Upload + compression — 3 MB image compressed under 2 MB (P1)
  11. E-signature (P1)
  12. Auto-save + resume (P0)
  13. Keyboard navigation (P1)
  14. Rapid navigation stress — 10× Next, no duplicates (P1)
  15. Cross-step dependency (P0)
- Missing P0 test = −30 points each; missing P1 = −15 each; P2 bonus up to +30.
- WCAG checklist (E2) and QA stress test (E3): corrupt LocalStorage, 3 tabs on the same draft, 120 wpm typing, edge cases.

---

## 10. Submission Package

1. Technical Specification Document
2. Project Architecture & UI/UX Design
3. Complete Source Code Repository (GitHub)
4. Deployed Application URL
5. Test Plan & Results
6. Video Demonstration (5–10 minutes)
7. Project Presentation

Assessment: 1000-point rubric, 7 dimensions (Problem Understanding, Solution Quality, Research & Analysis, Presentation & Clarity, Innovation & Creativity, Feasibility & Practicality, CV alignment), manual + AI evaluation. No per-dimension points are given in the brief.

Day 15 checklist (from the brief): remove TODOs and console.logs; transfer repo ownership to ZethetaIntern on GitHub; final commit `chore: prepare for submission`; README complete (description, setup `npm install` / `npm run dev` / `npm run test:e2e`, architecture decisions, screenshots of each step, deployed link); all tests passing; ESLint clean; deployed if applicable. Submission via the course-page upload form + "Share Your Repositories — Connect with GitHub".

---

## 11. Open Questions / Ambiguities in the Brief

- Loan Purpose dropdown options per loan type are not enumerated in the brief.
- Individual fields of the Property Details sub-form (Home Loan) and Business Information sub-form (Business Loan) are not listed in the brief.
- No per-dimension points are given for the 1000-point rubric.
- The brief's upload section states "max 5 MB per file" generally, while the Step 7 table states 10 MB for Bank Statements and Property Documents; the table governs.

*Document prepared on Day 1 (Nov 29, 2026). Nothing in this document is invented beyond the brief; gaps are listed in Section 11.*
