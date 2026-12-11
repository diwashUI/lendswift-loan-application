# LendSwift — API Documentation

Day 14, Dec 11, 2026. Status: the application is client-side only. There
is no backend, database, or HTTP API. This document describes the
client-side service layer (`src/services/` and `src/utils/`) that acts as
the application's API today, and the exact shapes a real backend would
receive if one were added. Every function below is real, exported code;
nothing here is aspirational.

Live app: https://loan-application-lac-beta.vercel.app

## 1. Overview

| Layer | Location | Role |
| --- | --- | --- |
| Crypto | `src/services/crypto.js` | AES-256-GCM encrypt/decrypt for drafts |
| Draft storage | `src/services/draftStorage.js` | LocalStorage persistence, resume, expiry |
| Verification | `src/services/verification.js` | Simulated PAN / Aadhaar check |
| Uploads | `src/services/uploads.js` | File validation, compression, simulated upload |
| Submission | `src/services/submission.js` | Readiness checks, payload, simulated submit |
| Signature | `src/services/signature.js` | E-signature value validation |
| Money math | `src/utils/money.js` | EMI, total cost, processing fee |
| Validators | `src/utils/validators.js` | Field-format checks (PAN, Aadhaar, mobile, …) |
| Conditional rules | `src/utils/conditionalRules.js` | Which steps and fields apply |
| Image compression | `src/utils/imageCompression.js` | Canvas compression for uploads |
| Formatting | `src/utils/format.js` | INR and file-size formatting |

All services are asynchronous where they touch Web Crypto or a timer.
All of them are pure client-side: no network call is ever made. The
simulated services (verification, upload progress, submission) exist so
the UI behaves like the real thing; their limits are stated where they
apply, not hidden.

## 2. Data storage (LocalStorage)

The only persistence is the browser's LocalStorage. Four key families:

| Key | Contents |
| --- | --- |
| `lendswift_draft_<loanType>` | AES-256-GCM encrypted draft record (base64 envelope) |
| `lendswift_key_<loanType>` | The draft's 256-bit key, stored as JWK |
| `lendswift_meta` | Plain JSON registry: `{ drafts: { <loanType>: { updatedAt, currentStep } } }` |
| `lendswift_submitted` | Plain JSON record of the last submission: `{ loanType, referenceNumber, submittedAt }` |

`<loanType>` is one of `personal`, `home`, `business`. Drafts live
72 hours (`DRAFT_TTL_MS = 72 * 60 * 60 * 1000`); expired drafts are
purged on load and never offered to resume.

### 2.1 Draft record (version `1.0`)

```json
{
  "version": "1.0",
  "loanType": "personal",
  "currentStep": 3,
  "updatedAt": "2026-12-11T05:30:00.000Z",
  "steps": {
    "step1": { "loanType": "personal", "loanAmount": 500000, "loanTenure": 36, "...": "..." },
    "step2": {}, "step3": {}, "step4": {},
    "step5": {}, "step6": {}, "step7": {}, "step8": {}
  },
  "derived": {
    "interestRate": 10.5,
    "emi": 16251,
    "totalCost": 85036,
    "processingFee": 5000
  }
}
```

A draft that fails the shape check (wrong version, missing loan type,
non-numeric step, any step not an object) is treated as corrupt: it is
deleted, never repaired by guessing values.

### 2.2 Encryption envelope

`crypto.js` encrypts with AES-256-GCM, a fresh random 12-byte IV per
save. The stored value is `base64(IV || ciphertext)`. GCM
authentication means tampering is detected at decrypt time
(`OperationError`) instead of silently producing wrong data.

Known limitation, stated in `docs/database-design.md`: the key is
stored next to the ciphertext (as JWK), so this is obfuscation, not
true at-rest security. The brief names LocalStorage and Web Crypto
with no passphrase, so this is implemented as specified.

## 3. Draft storage API

From `src/services/draftStorage.js`. All functions that decrypt are
async.

### `saveDraft(loanType, currentStep, values)`

Saves the whole draft record, encrypted. Returns `{ savedAt }` on
success, `{ error: 'quota' }` when LocalStorage is full (the previous
good draft is kept, never deleted to make room), or
`{ error: 'crypto' }` when encryption fails. Auto-save calls this
every 30 seconds.

### `loadDraft(loanType)`

Loads and decrypts one draft. Returns `{ draft }` on success, or
`{ error: 'missing' | 'expired' | 'corrupt' }`. A corrupt draft is
deleted along with its key and registry entry.

### `findDrafts()`

Drafts the resume modal can offer, most recently saved first.
Returns `{ drafts: [{ loanType, updatedAt, currentStep }] }`. Expired
drafts are purged first; registry entries whose draft is gone are
cleaned up.

### `purgeExpiredDrafts()`

Deletes every draft older than 72 hours. Returns the loan types that
were purged. Runs on every load, before any resume modal is shown.

### `deleteDraft(loanType)`

Deletes one loan type's draft, key, and registry entry.

### `markSubmitted(loanType, referenceNumber)`

After a successful submission: clears that loan type's draft and
records the reference number under `lendswift_submitted`, so a reload
never offers a stale resume.

### `buildDraftRecord(loanType, currentStep, values)` / `isDraftRecordValid(record)`

Builds the record shape from §2.1 (deriving interest rate, EMI, total
cost, and processing fee from Step 1) and validates a decrypted
record's shape. `DRAFT_VERSION` is `'1.0'`.

## 4. Verification API (simulated)

From `src/services/verification.js`. There is no real issuer call.

### `verifyDocument(kind, value, { delayMs = 1500 })`

`kind` is `'pan'` or `'aadhaar'`. A well-formed number waits the full
1.5-second delay, then returns:

```json
{
  "status": "verified",
  "kind": "pan",
  "reference": "LSV-PAN-9999-ABC123",
  "verifiedAt": "2026-12-11T05:30:00.000Z",
  "maskedValue": "ABCDE••••A"
}
```

A malformed number is rejected at once, with no delay, because no
check was ever sent:

```json
{ "status": "invalid", "kind": "pan", "reason": "Enter a valid PAN (AAAAA9999A)." }
```

Convenience wrappers: `verifyPAN(value, options)`,
`verifyAadhaar(value, options)`. `maskPAN(value)` shows the first 5
letters and last letter, digits hidden; `maskAadhaar(value)` shows
only the last 4 digits (`•••• •••• 1234`).

Honest limit: this proves the number is well-formed, not that it
belongs to the applicant. Verification is informational, never a gate:
the wizard lets the user continue while a check is still running.

## 5. Upload API (simulated)

From `src/services/uploads.js`. Only PDF/JPG/PNG are accepted, at
most 3 files per document type. Per-type size limits come from the
brief's Step 7 table: 5 MB default, 10 MB for Bank Statements and
Property Documents, 2 MB for Photograph. `SIMULATED_UPLOAD_MS` is 700.

### `validateFile(docTypeKey, file, existingCount = 0)`

Returns an error string or `null`. Checks, in order: unknown type, no
file, the 3-file cap (counting files already uploaded), MIME type,
size. Validation runs on the file as picked: a 3 MB photo is over the
2 MB limit even though compression could shrink it, because the limit
is a rule about what may be submitted.

### `processUpload(file, { onStage, onProgress, progressMs })`

Turns a picked file into a stored document entry. `onStage` is called
with `'compressing'` while an image compresses and `'uploading'`
while the simulated upload runs; `onProgress` receives 0–100.
Returns:

```json
{
  "id": "uuid",
  "name": "salary-slip.pdf",
  "type": "application/pdf",
  "size": 245760,
  "compressedSize": null,
  "data": "data:application/pdf;base64,..."
}
```

Images pass through Canvas compression first (max 1200 px, JPEG
quality 0.7 down to 0.3); PDFs are stored as-is. `compressedSize` is
null for PDFs and for images that needed no compression. The entry is
plain JSON, so auto-save can persist it in the encrypted draft.

Known limit: several large images can push the encrypted draft past
LocalStorage's ~5 MB quota. Auto-save warns on quota instead of
failing silently.

## 6. Submission API (simulated)

From `src/services/submission.js`. There is no server, so submission
is simulated: readiness is checked, the payload that would be sent is
built, a short delay runs, a client-side UUID reference number is
generated, and the submission is recorded.

### Readiness rules

`checkSubmissionReadiness(values)` returns
`{ ready, missing, needsAdditionalConsent }`. `missing` names every
blocker in plain language, in the order Step 8 shows them: the 4
mandatory consents, then the e-signature, then mandatory documents,
then the additional EMI consent.

- Consents (all four required): accuracy, credit check (CIBIL /
  Equifax), terms and conditions, communications (SMS, email,
  WhatsApp).
- E-signature must be captured (Step 7) and a valid PNG data URL.
- Mandatory documents follow the Step 7 table and the applicant's
  answers: PAN copy is mandatory unless the PAN was verified;
  Aadhaar front/back, bank statements, and photo always; salary slips
  only for Salaried; ITR for Self-Employed and Business Owner;
  property documents for Home; business registration for Business;
  GST returns for Business Owner.
- EMI rule: the EMI must be under 50% of monthly income (including
  the co-applicant's income when Step 6 applies). When it is over,
  submission is still allowed, but only with an additional consent
  (`highEmi`). With no income on file the EMI cannot be shown to be
  under the limit, so it counts as over.

### `submitApplication(values, { delayMs = 1000 })`

Returns `{ error, missing }` without writing anything when the
application is not ready. On success, waits the simulated delay and
returns `{ reference, submittedAt, payload }`, clears the draft, and
records the submission. `generateReferenceNumber()` returns a
client-side UUID.

### Submission payload

`buildSubmissionPayload(values)` returns the payload that would be
POSTed to a real API:

```json
{
  "version": "1.0",
  "submittedAt": "2026-12-11T05:30:00.000Z",
  "loan": {
    "type": "personal",
    "amount": 500000,
    "tenureMonths": 36,
    "purpose": "Medical Expenses",
    "referralCode": "",
    "interestRate": 10.5,
    "emi": 16251,
    "totalCost": 85036,
    "processingFee": 5000
  },
  "steps": { "step1": {}, "...": {} },
  "emiOverIncomeLimit": false
}
```

The full payload, including document base64 and the signature data
URL, is returned in memory only. It is never written to LocalStorage,
where it would risk the ~5 MB quota. Only the reference record is
persisted (see §2).

Honest limit: this proves the application is complete and
well-formed on the client. A real submission would POST this payload
to LendSwift's API and could still be declined; this simulation has
no such outcome.

## 7. Signature API

From `src/services/signature.js`. The canvas (`SignaturePad`) is the
source of truth for "signed or not": `isEmpty()` is checked at
capture time, because a blank canvas still exports a valid PNG data
URL. This service only validates the exported value's shape: it must
be a PNG data URL (`data:image/png;base64,...`) longer than 100
characters. `validateSignatureDataUrl(value)` returns an error string
or `null`. The signature is stored as `steps.step7.signature` (the
co-applicant's as `steps.step6.signature`), a PNG base64 data URL,
not inside `documents`, because it is drawn, not uploaded. The saved
signature preview is blurred until the user taps to reveal it.

## 8. Money math

From `src/utils/money.js`, straight from the brief.

- EMI = P × r × (1+r)^n / ((1+r)^n − 1), where r = annualRate / 12 /
  100 and n = tenure in months. `calculateEMI(principal, annualRate,
  tenureMonths)` returns 0 for missing or invalid inputs.
- Total cost (interest paid) = (EMI × n) − P.
  `calculateTotalCost(principal, emi, tenureMonths)`.
- Processing fee = 1% of the amount, clamped to Rs 2,000–Rs 25,000.
  `calculateProcessingFee(amount)`.
- `loanSummary(loanType, amount, tenureMonths)` returns
  `{ rate, emi, totalCost, processingFee }` in one call;
  `loanSummaryFromStep1(step1)` reads the real Step 1 field names
  (`loanAmount`, `loanTenure`).
- Amounts are shown in Indian formatting (`Rs 10,50,000`) via
  `formatINR` / `formatINRWithPaise`.

Loan products (`src/constants/loan.js`): Personal 10.5% (Rs 50,000–
10,00,000, 12–60 months), Home 8.5% (Rs 50,000–1,00,00,000, 60–360
months), Business 14% (Rs 50,000–50,00,000, 12–120 months).
Referral code, when given, is alphanumeric, 6–10 characters.

## 9. Validators and conditional rules

From `src/utils/validators.js` (pure functions, shared by the Zod
schemas and the Cypress tests):

| Function | Rule |
| --- | --- |
| `isValidPAN` | `AAAAA9999A`, 4th character P (individual) or C (company) |
| `isValidAadhaar` | Exactly 12 digits with a valid Verhoeff checksum |
| `isValidMobile` | 10 digits, starting with 6, 7, 8 or 9 |
| `isValidName` | Letters (plus spaces, hyphens, apostrophes), min 2 |
| `isValidVoterId` | `ABC1234567` |
| `isValidPassport` | One letter + 7 digits (standard Indian pattern; the brief gives no format) |
| `isValidPin` | 6 digits |
| `isValidGST` | 15 characters, `22AAAAA0000A1Z5` shape |
| `calculateAge(dob)` | Whole years between a YYYY-MM-DD date of birth and today |
| `maskAadhaar` | `•••• •••• 1234` |

From `src/utils/conditionalRules.js`:

- `isCoApplicantRequired(step1)`: Step 6 is required for any Home
  loan, a Personal loan over Rs 5,00,000 (exactly 5,00,000 does not
  trigger), or a Business loan over Rs 20,00,000.
- `visibleStepIds(step1, implementedIds)`: the step order with Step 6
  inserted only when it applies.
- `isPassportRequired(step1)`: a passport is only asked for a Home
  loan over Rs 50,00,000.

## 10. What a real backend would replace

If LendSwift adds a server, these are the seams, in order:

1. `verification.js` → a real issuer API call (PAN / Aadhaar), which
   can return "not found", an outcome this simulation has no way to
   produce.
2. `uploads.js` → real multipart upload to object storage; the stored
   entry shape (`{ id, name, type, size, compressedSize, data }`)
   already matches what an upload endpoint would return, minus the
   base64 payload.
3. `submission.js` → `POST /applications` with the §6 payload; the
   reference number would come from the server, not `crypto.randomUUID()`.
4. `draftStorage.js` → server-side drafts keyed by user, keeping the
   same record shape and 72-hour TTL; the encryption layer would
   become transport security (HTTPS) plus at-rest encryption on the
   server, and the JWK-next-to-ciphertext limitation would go away
   with it.
5. `crypto.js` → no longer needed client-side once drafts live on
   the server.

Until then, everything in this document is the complete API surface
of the application.
