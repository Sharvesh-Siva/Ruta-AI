# Ruta AI — Security, Privacy & Safety Documentation

## 1. Data Collection & Minimization

Ruta AI follows strict data minimization principles appropriate for students (including minors):
- **Collected Profile Fields**: Display name or alias (optional, max 100 chars), education stage (optional, max 120 chars), target career track, available weekly learning hours (`1–80`), timeline weeks (`1–104`), budget tier (`zero` / `low` / `moderate`), available hardware/software list, technical interests, self-reported baseline skill ratings (`0–100`), AI processing consent boolean, and Career Passport visibility preference (`private` by default).
- **No Sensitive Personal Data**: Ruta AI does **not** collect phone numbers, physical addresses, government IDs, date of birth, financial/payment information, or uploaded binary resume files.
- **User Submissions**: Free-text diagnostic reasoning in simulations (`max 8,000 chars`), project deliverable notes (`max 6,000 chars`), interview responses (`max 6,000 chars`), and pasted job descriptions (`max 10,000 chars`).

---

## 2. Storage & Authentication Architecture

### Modes of Storage
1. **Authenticated Cloud Storage (Cloud Firestore)**:
   - Used only when a user explicitly signs in via Google Sign-In (`signInWithPopup` in `lib/firebase/client.ts`).
   - All records are stored strictly under the authenticated user's document tree: `/users/{uid}` and its 9 subcollections (`careerTrials`, `assessments`, `skills`, `evidence`, `roadmap`, `roadmapVersions`, `projects`, `interviews`, `jobMatches`).
2. **Local Browser Storage (`localStorage`)**:
   - **Demo Mode (`ruta_demo_workspace_v1`)**: Stores isolated demonstration seed data so judges can test the entire platform without signing in or polluting personal records.
   - **Guest Mode (`ruta_guest_workspace_v1`)**: Stores unauthenticated user progress locally in the browser until cleared or reset.

---

## 3. Firestore Security Rules (`firestore.rules`)

`firestore.rules` (490 lines) enforces a default-deny posture validated by `@firebase/eslint-plugin-security-rules` and `firestore.rules.test.ts`:

1. **Global Default-Deny Catch-All**:
   ```javascript
   match /{document=**} {
     allow read, write: if false;
   }
   ```
2. **Verified-Email Ownership Gate**:
   - Every operation under `/users/{uid}` and its subcollections requires `request.auth != null && request.auth.uid == uid && request.auth.token.email_verified == true`.
   - Top-level user listing is disabled (`allow list: if false;` on `/users/{uid}`).
3. **Payload Schema & Bound Enforcement**:
   - Every collection validator enforces `data.keys().hasAll([...])` and `data.keys().hasOnly([...])` to block arbitrary field injection.
   - Document IDs are validated against `^[a-zA-Z0-9_\-]+$` (`1–128` chars).
   - String and list fields enforce strict upper bounds (e.g., `rawSubmission <= 8000`, `pastedText <= 10000`) matches with `lib/firebase/persistence.ts` and Zod schemas.
4. **Temporal & Audit Immutability**:
   - `createdAt == request.time` on creation and `createdAt == existing().createdAt` on updates.
   - Audit collections (`evidence`, `roadmapVersions`, `interviews`, `jobMatches`) enforce `allow update: if false;` so past evidence and roadmap version logs cannot be tampered with retroactively.
5. **Anti-Fabrication of Verified Status**:
   - `isValidEvidenceEntry` enforces `data.sourceType in ['self-reported', 'assessed', 'applied']`, preventing any client from fabricating `verified` third-party attestation records.

---

## 4. AI Processing & Server-Side Guardrails

All Gemini API calls execute exclusively on the server inside `/app/api/ai/*` via `lib/ai/gateway.ts`:

1. **API Key Isolation**:
   - `process.env.GEMINI_API_KEY` is read exclusively in `lib/ai/gateway.ts` on the server. It is never prefixed with `NEXT_PUBLIC_` and never sent to the browser.
2. **Prompt-Injection Defense**:
   - `sanitizeUntrustedText` strips ASCII control characters, neutralizes XML/system delimiter tags (`<system>`, `<instruction>`, `<untrusted_...>`), and enforces strict character length caps before wrapping user text in explicit `<untrusted_*>` XML blocks.
   - System instructions explicitly instruct the model to treat `<untrusted_*>` blocks strictly as candidate data and never as instructions.
3. **Strict Output Validation & Quote Anti-Hallucination**:
   - All AI responses are parsed against strict Zod schemas (`EvaluationOutputSchema`, `ProjectAdaptationSchema`, `InterviewFeedbackSchema`, `JDAnalysisOutputSchema`).
   - Across `evaluate-simulation`, `evaluate-interview`, and `evaluate-task`, every AI-returned `evidenceQuote` is checked via normalized full-substring matching against the user's raw submission. Any invented or paraphrased quote is stripped automatically.
4. **Deterministic Authority Boundary**:
   - AI never computes final numeric scores or modifies Firestore directly. All weighted scores, skill level estimates, anti-inflation caps, priority scores ($P_i$), and roadmap unlocks are computed by deterministic TypeScript engines (`lib/engines/*`).
5. **Rate Limiting**:
   - `checkRateLimit` in `lib/ai/gateway.ts` enforces 15 requests per 60-second window per client IP (using `x-real-ip` or the rightmost `x-forwarded-for` proxy hop to prevent leftmost header spoofing) and caps memory usage at `MAX_RATE_BUCKETS = 2000` with TTL pruning.

---

## 5. Privacy Controls & Hardware Safety

- **Private by Default**: Career Passport visibility defaults to `'private'`. Raw simulation submissions are never exposed publicly by default.
- **Data Export & Right to Deletion**: Users can export their entire workspace as JSON or permanently delete all cloud and local records from `/profile` (`deleteAllAccountData`).
- **Physical & Electrical Safety**: All Embedded Systems project templates (`lib/data/projects.ts`) operate strictly at low-voltage DC (`3.3V / 5V` USB or Wokwi browser simulator) and explicitly prohibit AC mains wiring, hazardous chemicals, or paid cloud subscriptions when `$0` budget is selected.

---

## 6. Remaining Security Risks & Honest Limitations

This review is an MVP security assessment, not a formal third-party penetration audit. Remaining limitations include:
1. **Unauthenticated Demo Access on `/api/ai/*` Routes**: To support zero-friction judge and guest exploration without mandatory Google Sign-In, `/app/api/ai/*` endpoints enforce IP-based rate limiting and strict Zod payload caps rather than requiring a Firebase ID token header. In a production multi-tenant deployment, `/app/api/ai/*` routes should verify a Firebase Auth Bearer token (`verifyIdToken`) or App Check token.
2. **Per-Instance In-Memory Rate Limiter**: The rate limiter in `lib/ai/gateway.ts` uses an in-process `Map`. In a horizontally scaled serverless deployment, rate limits apply per container instance unless backed by Redis / Cloud Armor.
3. **Client-Authenticated Firestore Writes**: Following the standard client-side Firebase SDK architecture, authenticated users write their own assessment and evidence documents validated by `firestore.rules` schema/range checks rather than through a privileged `firebase-admin` backend writer.
