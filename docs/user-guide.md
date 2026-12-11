# LendSwift — User Guide

Day 14, Dec 11, 2026. For anyone applying for a loan through the
LendSwift form, and for anyone testing or reviewing it.

Live app: https://loan-application-lac-beta.vercel.app

## 1. What this is

LendSwift is a fictional Indian digital lender. This form is its loan
application: 50+ fields across 8 steps, from choosing a loan to
signing and submitting. It takes about 10–15 minutes if you have your
documents ready.

LendSwift's old form had a 45% abandonment rate. This form is built
to fix that: it saves your progress automatically, lets you come back
later, explains every error in plain language, and works on mobile,
desktop, and with a keyboard or screen reader.

## 2. Before you start

Have these ready:

- **PAN card** and **Aadhaar card** (numbers, plus photos or scans
  of both sides of Aadhaar).
- **Income proof**: last 3 months' salary slips if salaried; last
  2 years' income tax returns if self-employed or a business owner;
  GST returns for the last 2 quarters if you own a business.
- **Bank statements** for the last 6 months (PDF).
- **Property documents** if you are applying for a home loan.
- **Business registration** if you are applying for a business loan.
- **A clear front-facing photograph** of yourself (JPG or PNG,
  under 2 MB).
- Your **monthly income** and, if one applies, your co-applicant's
  income.

You do not need all of this at once. The form saves as you go, so
you can stop after any step and come back within 72 hours.

## 3. The 8 steps

### Step 1 — Loan Selection

Choose a loan type, amount, and tenure. The three products:

| Loan | Rate | Amount | Tenure |
| --- | --- | --- | --- |
| Personal | 10.5% | Rs 50,000 – 10,00,000 | 12 – 60 months |
| Home | 8.5% | Rs 50,000 – 1,00,00,000 | 60 – 360 months |
| Business | 14% | Rs 50,000 – 50,00,000 | 12 – 120 months |

As you type, a summary card updates live: monthly EMI, total
interest, and processing fee (1% of the amount, between Rs 2,000 and
Rs 25,000). You can also enter an optional referral code
(alphanumeric, 6–10 characters) and pick a purpose for the loan.

### Step 2 — Personal Info

Your name, date of birth, mobile number, and email. The mobile must
be a 10-digit Indian number starting with 6, 7, 8, or 9. Names take
letters only. Every field is validated as you fill it in, with the
error shown next to the field.

### Step 3 — KYC & Verification

Enter your PAN and Aadhaar numbers. Each one is checked when you
enter it: the format is verified (PAN is `AAAAA9999A`; Aadhaar is 12
digits with a valid checksum), then a short simulated check runs and
a green Verified badge appears. Verification is informational: you
can keep going while a check is still running.

Two things to know:

- If your PAN is verified here, you do **not** need to upload a PAN
  card copy in Step 7.
- A passport is only asked for if you are applying for a home loan
  over Rs 50,00,000.

### Step 4 — Address

Your current address and PIN code (6 digits). If you own your home
or rent it, the form asks the right follow-up questions for your
situation.

### Step 5 — Employment & Income

What you do and what you earn: Salaried, Self-Employed, or Business
Owner. Salaried applicants enter a monthly salary; the others enter
monthly income and, where it applies, a GST number. The income you
enter here is what the EMI rule in Step 8 is measured against, so
enter it accurately.

### Step 6 — Co-Applicant

This step only appears when one is needed:

- Any home loan.
- A personal loan over Rs 5,00,000 (exactly Rs 5,00,000 does not
  need one).
- A business loan over Rs 20,00,000.

If it appears, enter the co-applicant's name, relationship to you,
and income. Their income counts toward the EMI rule in Step 8, and
they sign in Step 7 as well.

### Step 7 — Documents

Upload the documents the form asks for. Which ones are mandatory
depends on your answers: everyone uploads Aadhaar front and back,
bank statements, and a photograph; salary slips only for salaried
applicants; ITR for self-employed and business owners; property
documents for home loans; business registration for business loans;
GST returns for business owners. A PAN copy is mandatory unless
your PAN was verified in Step 3.

Upload rules:

- Only PDF, JPG, and PNG files. At most 3 files per document type.
- Size limits: 5 MB per file by default, 10 MB for bank statements
  and property documents, 2 MB for your photograph.
- Photos are compressed automatically before they are stored, so
  they take up less space.
- You can remove a file and upload a different one at any time
  before submitting.

At the bottom of this step is the **e-signature**. Draw your
signature in the box with a mouse, finger, or stylus. If you make a
mistake, use Clear and sign again. Your saved signature is shown
blurred until you tap to reveal it. The co-applicant signs here too,
when Step 6 applies.

### Step 8 — Review & Consent

Everything you entered, on one screen, grouped by step. Check it
carefully: tap any section to go back and fix it.

Before you can submit, all of these must be true:

1. All four consents are ticked: the information is accurate, you
   consent to a CIBIL / Equifax credit check, you agree to the loan
   terms, and you agree to be contacted by SMS, email, and WhatsApp.
2. Your e-signature is captured.
3. Every mandatory document is uploaded.
4. **EMI rule**: your EMI must be under 50% of your monthly income
   (including your co-applicant's income, when one applies). If it
   is over, you can still apply, but only by ticking one extra
   consent that says you understand the EMI is over half your income.

When everything is ready, the Submit button enables. After
submitting you get a reference number on screen. Keep it: it is
your proof of application and the number to quote if you contact
LendSwift about it.

## 4. Auto-save and coming back later

The form saves itself every 30 seconds, and whenever you move
between steps. Your answers are encrypted in your own browser, and
nothing is sent to any server.

- **Close the tab, come back later**: reopening the form within 72
  hours shows a resume prompt with your saved drafts, most recent
  first. Pick one to continue where you left off.
- **After 72 hours** the draft is deleted automatically and cannot
  be recovered.
- **After a successful submission** the draft is cleared, so a
  reload never offers you a stale form to resume.
- **If the saved data is damaged** (for example, the browser storage
  was edited or corrupted), the draft is deleted and you start fresh
  rather than resuming wrong answers.

Your data never leaves your device in this version: there is no
account, no server copy, and no way to recover a draft from another
device or browser. Clearing your browser data deletes your drafts.

## 5. After you submit

- Your reference number appears on screen. Save it or screenshot
  it.
- You can download a PDF summary of your application from the
  confirmation screen.
- Nothing else happens automatically in this version: there is no
  email or SMS confirmation, because there is no backend yet. In a
  live deployment, LendSwift would contact you about the credit
  check and the decision.

## 6. Troubleshooting

| Problem | What to do |
| --- | --- |
| The resume prompt does not appear | Your draft may be older than 72 hours, or you are in a different browser or device. Drafts live only in the browser that saved them. |
| "Storage is full" warning while saving | Too many large photos in your draft. Remove a large upload and try again; your last good save is kept. |
| A verification badge never appears | Check the number's format (PAN `AAAAA9999A`, Aadhaar 12 digits). A wrong format is rejected at once; a right one takes about 1.5 seconds. |
| Submit stays greyed out | Step 8 lists exactly what is missing, in order: consents, signature, documents, then the extra EMI consent if your EMI is over half your income. Fix the first item on the list. |
| A file will not upload | Check the format (PDF/JPG/PNG only), the size limit for that document, and that you have not already uploaded 3 files for it. |
| The signature box will not accept my signature | Draw with a mouse, finger, or stylus inside the box, then lift. If the box is empty, Clear and try again; a blank box cannot be saved as a signature. |
| The form looks wrong or fields overlap | Try a modern browser (Chrome, Edge, Firefox, Safari, current versions) and make sure JavaScript is on. The form needs JavaScript to run. |

## 7. Accessibility

- Every field has a visible label. Errors are announced to screen
  readers as they appear.
- The whole form works by keyboard alone: Tab to move, Enter or
  Space to choose, arrow keys in dropdowns.
- Focus moves to the first field of each step when you arrive there,
  and to the first error when a step is submitted with mistakes.
- Text contrast meets WCAG 2.1 AA. The form is usable at 200% zoom
  and on a 360 px wide phone screen.

## 8. Privacy

- Your answers, documents, and signature are stored only in your
  own browser, encrypted. LendSwift's servers never see them in
  this version, because there is no server.
- PAN and Aadhaar numbers are shown masked once verified (PAN shows
  the first 5 letters and last letter; Aadhaar shows only the last
  4 digits).
- Clearing your browser data deletes everything. There is no
  "forgotten" copy anywhere else.
