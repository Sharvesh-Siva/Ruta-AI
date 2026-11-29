# Ruta AI — Verification & Test Report

**Generated**: 2026-11-29  
**Framework**: Next.js 15.4.9 (App Router) + React 19.2.1 + TypeScript 5.9.3 + Vitest 5.1.2

---

## 1. Summary of Executed Verification Commands

All commands below were executed directly against the current workspace codebase:

| Check Category | Exact Command Executed | Exit Code | Result Summary |
| :--- | :--- | :--- | :--- |
| **Unit & Rules Invariant Tests** | `npx vitest run` (`npm test`) | `0` | **2 test suites passed, 15/15 tests passed** (`0 failed`) |
| **Firestore Security Rules Linter** | `npx eslint firestore.rules` | `0` | **0 errors, 0 warnings** (`@firebase/eslint-plugin-security-rules`) |
| **Application Codebase Linter** | `npm run lint` (`eslint .`) | `0` | **0 errors, 0 warnings** |
| **TypeScript Static Type Check** | `npx tsc --noEmit` | `0` | **0 type errors** |
| **Production Next.js Build** | `npm run build` (`next build`) | `0` | **Compiled & type-checked all 16 application routes and 5 API endpoints** |
| **Live HTTP Route & API Smoke Check** | Node `fetch` against `http://localhost:3000` | `0` | **16/16 UI routes returned HTTP 200 OK with purple palette verified; `/api/ai/*` POST routes returned HTTP 200 OK with validated JSON** |

---

## 2. Detailed Unit Test Suite Breakdown (`npx vitest run`)

### Suite A: `firestore.rules.test.ts` (5/5 Passed)
1. **`includes global default-deny catch-all rule`**: Verifies `match /{document=**} { allow read, write: if false; }` is present.
2. **`enforces verified email ownership on user root and subcollections`**: Verifies `request.auth.token.email_verified == true` and `request.auth.uid == uid`.
3. **`enforces ID poisoning protection on single-document operations`**: Verifies `id.matches('^[a-zA-Z0-9_\\-]+$')` and `isValidId(...)` across document IDs.
4. **`forbids client-side fabrication of verified evidence and preserves ledger immutability`**: Verifies client writes to `/evidence/{evidenceId}` only allow `['self-reported', 'assessed', 'applied']` and enforce `allow update: if false;` on `evidence` and `roadmapVersions`.
5. **`covers every collection defined in firebase-blueprint.json`**: Parses `firebase-blueprint.json` and confirms all 10 collection paths have explicit match blocks in `firestore.rules`.

### Suite B: `lib/engines/__tests__/engines.test.ts` (10/10 Passed)
1. **`1. calculates deterministic weighted rubric scores accurately`**: Confirms `calculateDeterministicWeightedScore` computes exact weighted percentages ($\sum (\text{score}_{0..4}/4 \times w_i) \times 100$) independent of any AI-reported total.
2. **`2. enforces full-substring quote anti-hallucination verification and generates 6-point diagnosticBreakdown`**: Confirms `validateAndNormalizeEvaluation` preserves exact normalized substring quotes, strips partially matching or hallucinated quotes to `""`, and populates all 6 fields of `diagnosticBreakdown`.
3. **`3. produces deterministic non-AI fallback evaluations with diagnosticBreakdown when AI is unavailable`**: Confirms `runDeterministicFallbackEvaluation` sets `uncertaintyFlag: true`, scores domain signals deterministically, and generates `diagnosticBreakdown`.
4. **`4. validates all 3 Career Crossroads trials (embedded-systems, software-engineer, data-analyst) have complete rubric weights and diagnostic data`**: Verifies rubric weights sum to `1.0` ($\pm 0.01$) and each trial includes $\ge 4$ observations, $\ge 3$ hypotheses, $\ge 2$ hints, and $\ge 2$ validation checklist items.
5. **`5. separates self-report from verified evidence, caps self-report inflation, and flags high self-report vs low assessed conflict`**: Confirms `computeSkillSnapshotFromEvidence` caps self-report-only confidence at $\le 25\%$ (`Developing`), detects $\ge 25$-point divergence between self-report (`95/100`) and assessed evidence (`45/100`) via `hasConflict: true` and `conflictNotice`, and prevents the self-report from inflating the `45/100` assessed score.
6. **`6. computes skill priorities with 6-part structured explainability and low-confidence reassessment safeguards`**: Confirms `computeSkillPriorities` flags skills with confidence $<45\%$ as `needsReassessment: true` and populates `whyPrioritised`, `evidenceSummary`, `missingGap`, `prerequisiteStatus`, `recommendedAction`, and `reassessmentGuidance`.
7. **`7. selects adaptive difficulty bands and recalculates roadmap prerequisite locks dynamically`**: Confirms `selectDifficultyBand` thresholds (`<40 foundational`, `40–59 guided`, `60–79 applied`, `80+ advanced`), verifies `generateAdaptedRoadmap` locks items with unmet prerequisites, and confirms `recalculateRoadmapLocks` automatically transitions locked dependent items to `available` once prerequisites are completed.
8. **`8. builds constrained projects with $0 budget adaptation and low-score scaffolding, and tracks progress`**: Confirms `buildConstrainedProjectFromTemplate` adapts scope for `$0` budget and browser-only simulation, `applyTaskEvaluationToProject` inserts a `Guided Scaffolding` task when a score is $<55$, and marks tasks `completed` when score $\ge 55$.
9. **`9. separates 4 provenance levels in Opportunity Readiness JD analysis and supports 12 progressive interview questions`**: Confirms `enrichJDAnalysisWithProvenance` tags requirements with `primaryProvenance` (`applied`, `assessed`, `self-reported`, `unverified`) and verifies `INTERVIEW_BANK` contains $\ge 12$ role-specific questions scored by `runFallbackInterviewEvaluation`.
10. **`10. enforces AI Gateway rate limiting, rightmost IP extraction, and prompt delimiter sanitization`**: Confirms `getClientIp` extracts the rightmost proxy hop from spoofed `X-Forwarded-For` headers (`1.2.3.4, 198.51.100.42` $\rightarrow$ `198.51.100.42`), `checkRateLimit` blocks requests exceeding the window quota, and `sanitizeUntrustedText` neutralizes `<system>` XML tags.

---

## 3. Live HTTP Route & API Endpoint Verification

All 16 application routes and `/api/ai/*` endpoints were tested against the running server on `http://localhost:3000`:

- `GET /` $\rightarrow$ `200 OK` (Purple visual tokens verified)
- `GET /onboarding` $\rightarrow$ `200 OK`
- `GET /crossroads` $\rightarrow$ `200 OK`
- `GET /crossroads/embedded-systems` $\rightarrow$ `200 OK`
- `GET /crossroads/software-engineer` $\rightarrow$ `200 OK`
- `GET /crossroads/data-analyst` $\rightarrow$ `200 OK`
- `GET /crossroads/results` $\rightarrow$ `200 OK`
- `GET /journey` $\rightarrow$ `200 OK`
- `GET /lab/sim-embedded-i2c` $\rightarrow$ `200 OK`
- `GET /skills` $\rightarrow$ `200 OK`
- `GET /skills/emb-i2c-protocol` $\rightarrow$ `200 OK`
- `GET /roadmap` $\rightarrow$ `200 OK`
- `GET /studio` $\rightarrow$ `200 OK`
- `GET /passport` $\rightarrow$ `200 OK`
- `GET /opportunities` $\rightarrow$ `200 OK`
- `GET /profile` $\rightarrow$ `200 OK`
- `POST /api/ai/evaluate-simulation` $\rightarrow$ `200 OK` (Returns `deterministicScore` and 6-point `evaluatorOutput.diagnosticBreakdown`)
- `POST /api/ai/analyze-jd` $\rightarrow$ `200 OK` (Returns extracted requirements enriched with 4-way `primaryProvenance`)

---

## 4. Known Bugs, Fixes Applied & Unverified Functionality

### Bugs Fixed During Audit & Completion Sprint
1. **Quote Verification Partial-Substring Bypass**: Fixed `validateAndNormalizeEvaluation` in `lib/engines/rubric-engine.ts` (and extended to `app/api/ai/evaluate-interview/route.ts` and `app/api/ai/evaluate-task/route.ts`) to require the full normalized `evidenceQuote` to be a substring of the normalized submission rather than only checking the first 28 characters.
2. **Self-Report Score Inflation**: Fixed `computeSkillSnapshotFromEvidence` in `lib/engines/evidence-engine.ts` so high self-reported claims are capped at the average of demonstrated (`assessed`/`applied`) evidence whenever real evidence exists, and added `hasConflict` / `conflictNotice` alerts when divergence is $\ge 25$ points.
3. **Firestore Skill Snapshot Reload Enrichment**: Fixed `loadUserWorkspaceFromFirestore` in `lib/firebase/persistence.ts` to re-derive skill snapshots from the immutable `evidence` ledger upon cloud reload so `hasConflict` and `conflictNotice` are always populated.
4. **Dynamic Roadmap Prerequisite Unlocks**: Added `recalculateRoadmapLocks` in `lib/engines/roadmap-engine.ts` and wired it into `updateRoadmapItemStatus` in `WorkspaceProvider.tsx`.
5. **Single-Skill Project Task Evidence Attribution**: Scoped `submitProjectTaskEvaluation` in `WorkspaceProvider.tsx` to record `applied` evidence specifically for the evaluated `task.skillId` rather than all project target skills at once.
6. **X-Forwarded-For Leftmost IP Spoofing & Unbounded Rate-Limit Map**: Hardened `lib/ai/gateway.ts` to prefer `x-real-ip` or the rightmost `x-forwarded-for` entry and capped the in-memory rate-limit map at `MAX_RATE_BUCKETS = 2000` with TTL pruning.

### Unverified in Container Environment
- **Live Java Firestore Emulator Socket Execution**: Static rule linting (`@firebase/eslint-plugin-security-rules`) and structural invariant tests (`firestore.rules.test.ts`) pass, but running live Firestore Emulator socket tests (`firebase emulators:exec`) requires a local Java Runtime Environment (JRE) not installed in this container.
- **Authenticated Google Sign-In Popup in Headless CLI**: Google OAuth (`signInWithPopup`) requires an interactive browser session with an authenticated Google user account.
