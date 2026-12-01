# LendSwift — Database Design (Day 3)

> Day 3 of the 15-day plan: Database Design & UI/UX Design.
> The brief is **client-side only**: there is no server, no real database, no API.
> This document designs the only persistence layer the app has — the
> browser's LocalStorage — as if it were a database, with a schema, keys,
> indexes, TTL, versioning and corruption handling. Everything here follows
> the brief; nothing is invented. Gaps in the brief are listed at the end as
> open questions, not filled in with guesses.

## 1. Why LocalStorage is the database

- The brief requires auto-save every 30 seconds, resume after reload, and
  a 72-hour draft lifetime, all without a backend.
- LocalStorage is the only storage the brief names. It is synchronous,
  string-only, ~5 MB per origin, and shared by every tab on the origin.
- The design treats it as a single-table key-value store with one row per
  draft, plus one row for the encryption key and one row for the purge
  bookkeeping. No other rows exist.

## 2. Tables (keys)

| Key | Purpose | Lifetime |
| --- | --- | --- |
| `lendswift_draft_[loanType]` | Encrypted draft for one loan type (`personal`, `home`, `business`) | 72 hours from last save, then purged |
| `lendswift_key_[loanType]` | Encryption key (JWK) for that draft | Same as its draft; deleted with it |
| `lendswift_meta` | Registry of all drafts: loan types present, last saved time, current step | Until all drafts are gone |
| `lendswift_submitted` | Reference number + timestamp of a successful submission | Kept so a reload after submit does not offer a stale resume |

Only one draft per loan type exists at a time. Starting a second
application of the same loan type overwrites the first draft (the resume
modal warns the user first — see section 8).

## 3. Draft record schema (version 1.0)

The value stored under `lendswift_draft_[loanType]` is an AES-256-GCM
encrypted JSON string. Once decrypted, the plaintext is:

```json
{
  "version": "1.0",
  "loanType": "personal",
  "currentStep": 3,
  "updatedAt": "2026-12-01T10:30:00.000Z",
  "steps": {
    "step1": { "loanType": "personal", "amount": 500000, "tenureMonths": 36, "purpose": "medical", "referralCode": "" },
    "step2": { "firstName": "", "lastName": "", "dob": "", "gender": "", "maritalStatus": "", "fatherName": "", "motherName": "", "mobile": "", "email": "", "aadhaar": "" },
    "step3": { "pan": "", "panVerified": false, "aadhaar": "", "aadhaarConsent": false, "voterId": "", "passport": "" },
    "step4": { "addressLine1": "", "addressLine2": "", "pin": "", "city": "", "state": "", "residenceType": "", "yearsAtAddress": null, "sameAsPermanent": false, "permanentAddressLine1": "", "permanentAddressLine2": "", "permanentPin": "", "permanentCity": "", "permanentState": "", "rentAmount": null, "previousAddressLine1": "" },
    "step5": { "employmentType": "", "employerName": "", "designation": "", "workExperienceYears": null, "monthlySalary": null, "salaryAccountBank": "", "officeAddress": "", "businessName": "", "businessType": "", "annualTurnover": null, "yearsInBusiness": null, "monthlyIncome": null, "gstNumber": "", "businessAddress": "", "propertyDetails": {}, "businessInfo": {} },
    "step6": { "applicable": false, "name": "", "relationship": "", "pan": "", "income": null, "consent": false, "signature": "" },
    "step7": { "documents": {}, "signature": "" },
    "step8": { "consents": { "accuracy": false, "creditCheck": false, "terms": false, "communications": false } }
  },
  "derived": {
    "interestRate": 10.5,
    "emi": 16235,
    "totalCost": 84460,
    "processingFee": 5000
  }
}
```

### 3.1 Field rules

- **One field, one owner.** Each field lives in exactly one step object.
  The same value is never stored twice (for example the Aadhaar number is
  stored once, in `step2`, and Step 3 reads it from there; it is not
  duplicated into `step3`). Derived values (EMI, total cost, processing
  fee, rate) are computed from Step 1 + Step 5 at read time and stored in
  `derived` only as a snapshot for the review screen.
- **Empty means untouched.** A field the user has not touched is `""`
  (string), `null` (number) or `false` (boolean). The app never stores
  placeholder text such as `"N/A"`.
- **Numbers are numbers.** Amounts, tenure, income and years are stored as
  JSON numbers, not formatted strings. Indian formatting (`10,50,000`) is
  applied only at render time.
- **Dates are ISO strings.** `dob` is stored as `YYYY-MM-DD`. No locale
  formats are ever stored.
- **PII is masked at render, not at rest in the draft.** The brief requires
  showing only the last 4 digits of Aadhaar. Masking happens in the UI
  layer; the draft itself holds the full value so validation can run on
  resume. The draft is encrypted, which is the brief's chosen protection.

### 3.2 Step 5 sub-forms

`propertyDetails` (Home Loan) and `businessInfo` (Business Loan) are
empty objects in version 1.0. The brief says these sub-forms exist but does
not list their fields. Their fields are an open question (see section 10);
the schema reserves the objects so the fields can be added without a
version bump when the brief is clarified.

### 3.3 Step 7 documents object

```json
"documents": {
  "panCopy": [{ "id": "uuid", "name": "pan.pdf", "type": "application/pdf", "size": 182400, "compressedSize": null, "data": "base64..." }],
  "aadhaarFront": [],
  "aadhaarBack": [],
  "salarySlips": [],
  "bankStatements": [],
  "itr": [],
  "propertyDocuments": [],
  "businessRegistration": [],
  "gstReturns": [],
  "photo": []
}
```

- Each document type holds an array of 0–3 file entries (max 3 per type,
  per the brief).
- `data` is base64. Images are Canvas-compressed before storing (max
  1200 px wide, JPEG quality 0.7, down to 0.3, target under 2 MB). PDFs are
  stored as-is, never compressed.
- `compressedSize` is `null` for PDFs and for images that needed no
  compression; otherwise it holds the stored byte count.
- The e-signature is stored separately as `steps.step7.signature`
  (PNG base64 from the canvas), not inside `documents`, because it is a
  drawn signature, not an uploaded file.

## 4. Encryption envelope

- Algorithm: AES-256-GCM via the Web Crypto API, exactly as the brief
  requires. A fresh random 96-bit IV is generated for every save; the IV
  is stored alongside the ciphertext (prepended, base64) so decryption
  needs nothing else.
- Key: one 256-bit key per loan type, generated with
  `crypto.subtle.generateKey`, exported as JWK and stored under
  `lendswift_key_[loanType]`.
- Plaintext is the JSON string of the draft record (section 3), UTF-8
  encoded. GCM authentication means any tampering is detected at
  decrypt time instead of silently producing wrong data.
- **Known limitation (honest flag):** storing the key in LocalStorage next
  to the ciphertext is obfuscation, not true at-rest security. Anyone with
  access to the browser profile can read both. The brief prescribes this
  arrangement (it names LocalStorage and Web Crypto, and no passphrase),
  so it is implemented as specified and documented here rather than
  silently "fixed". A passphrase-derived key (PBKDF2) is the alternative
  if the brief is ever amended; it would add a password step the brief
  does not ask for.

## 5. Metadata and the registry

`lendswift_meta` holds:

```json
{
  "drafts": {
    "personal": { "updatedAt": "2026-12-01T10:30:00.000Z", "currentStep": 3 },
    "home": { "updatedAt": "2026-11-30T18:12:00.000Z", "currentStep": 1 }
  }
}
```

- The registry is plain JSON (no encryption): it contains no PII, only
  loan types, timestamps and step numbers, so the app can decide whether
  a resume modal is needed without decrypting anything.
- It is updated on every save and on every purge. If the registry is
  missing but a draft key exists, the app rebuilds it from the draft's
  own `updatedAt` and `currentStep` after a successful decrypt.
- If the registry lists a draft whose key is missing, the entry is
  dropped silently on the next save cycle (orphan cleanup).

## 6. Auto-save

- Trigger: every 30 seconds while the form is dirty, plus on every step
  change (step changes are cheap and protect against a tab closing
  mid-step). Debounced: rapid typing never triggers more than one write
  per 30-second window.
- Write budget: under 50 ms per the brief. The write is a single
  `localStorage.setItem` for the draft plus one for the registry. If a
  write throws `QuotaExceededError` (the 5 MB limit), the app keeps the
  previous good draft, shows a warning toast, and stops retrying until
  the user removes a large upload. It never deletes the old draft to make
  room for a new one.
- Feedback: a toast "Draft saved at [time]" that auto-dismisses after
  2 seconds. No toast on the step-change save (too noisy); the 30-second
  toast is the only one.
- The save serialises the whole draft record each time (no partial
  writes, no diffing). With 50+ fields and a few base64 uploads this
  stays well under the 50 ms budget on the target browsers.

## 7. Resume, TTL and purge

- **On load:** the app reads `lendswift_meta`. If a draft exists and its
  `updatedAt` is under 72 hours old, it shows the resume modal:
  "You have a saved application for [Loan Type]. Resume or Start Fresh?"
- **Resume:** decrypts the draft, checks `version` is `"1.0"`, validates
  the shape against the step schemas, and restores the user to
  `currentStep` with all fields filled. If validation fails, the draft is
  treated as corrupt (section 9).
- **Start Fresh:** deletes the draft key, its encryption key and its
  registry entry, then opens a blank Step 1.
- **TTL:** a draft older than 72 hours is purged on load, silently, before
  any modal is shown. The user is never offered a stale draft.
- **After submission:** a successful submit clears the draft key, the
  encryption key and the registry entry for that loan type, and writes
  `lendswift_submitted` with the reference number and timestamp. The
  form data is also cleared from memory on unmount (per the brief).

## 8. Conflicts and edge cases

- **Three tabs, one draft:** LocalStorage is shared across tabs. The last
  writer wins; there is no locking and no merge. The `storage` event is
  listened to so a tab can show "This draft was updated in another tab"
  and offer to reload. No data is merged across tabs.
- **Loan type switch mid-draft:** switching loan type in Step 1 starts a
  new draft under the new type's key. The old draft stays untouched under
  its own key (so the user can go back), and the registry tracks both.
- **Employment type switch:** switching Salaried to Self-Employed clears
  the salaried-only fields from the stored draft immediately (no stale
  data leaks into the new path), per the brief's cross-step rules.
- **Step 6 appearing/disappearing:** when a Step 1 amount change makes
  Step 6 applicable (for example Personal 3L to 8L), the draft's
  `step6.applicable` flips to `true` and the step is inserted into the
  wizard. When the amount drops back below the threshold, the step is
  hidden and its stored fields are cleared.
- **Quota:** see section 6. Large uploads are the only realistic quota
  risk; image compression (section 3.3) keeps stored images small.

## 9. Corruption handling

- **Detection:** any of these means the draft is corrupt — JSON parse
  fails, GCM authentication fails, `version` is not `"1.0"`, or a required
  step object is missing or the wrong type.
- **Response:** the app deletes the corrupt draft key and its encryption
  key, removes the registry entry, and shows a plain message: "Your saved
  draft could not be read, so a fresh application was started. No data
  was lost from any submitted application." It never shows a stack trace
  or a crypto error to the user, and it never attempts to repair a draft
  by guessing field values.
- **Testing:** the QA stress test (brief Part E, test E3) covers this by
  deliberately corrupting LocalStorage and reloading.

## 10. Open questions (brief gaps, not filled in)

1. **Loan Purpose options** — the brief says purpose options depend on
   loan type but does not list them. The schema stores `purpose` as a
   free string for now; the option lists are needed before Day 4 builds
   Step 1.
2. **Property Details / Business Information sub-form fields** — named
   but not enumerated. `propertyDetails` and `businessInfo` are reserved
   as empty objects (section 3.2).
3. **PIN lookup data source** — the brief requires City/State auto-fill
   from a 6-digit PIN but names no data source. Client-side only means
   either a bundled PIN-to-city table (large) or a small lookup for
   common PINs; the brief does not say which. Needed before Day 4.
4. **Encryption key storage** — the brief prescribes Web Crypto +
   LocalStorage with no passphrase. The honest limitation is documented
   in section 4; a passphrase alternative needs a brief decision.
5. **Multiple drafts of the same loan type** — the brief's key
   (`lendswift_draft_[loanType]`) allows one draft per type. Overwriting
   is assumed; the brief does not say whether the user should be warned
   first.

## 11. What this document does not cover

- No server schema, no SQL, no migrations: there is no server.
- No analytics or tracking storage: the brief does not ask for any.
- UI layout, screens and interaction design: see `docs/ui-ux-design.md`
  (written the same day).
