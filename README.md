# Ruta AI

**Find your direction. Prove your potential.**  
*Don't just plan your career. Experience it.*

Core readiness loop: **Experience → Measure → Diagnose → Prioritise → Build → Retest**

---

## 1. Solution Overview & Mission Mapping

Ruta AI is a student career-readiness web application covering three deeply designed tracks: **Embedded Systems Engineer**, **Software Engineer**, and **Data Analyst**.

| Hackathon Mission | Working Implementation in Ruta AI |
| :--- | :--- |
| **Career Discovery** | `/crossroads` & `/crossroads/[trialId]` — 3 realistic 5–8 minute interactive engineering & analytics trials with scaffolded hints, separate reflection capture, and `/crossroads/results` comparison. |
| **Skill Assessment** | `/lab/[simulationId]` — Dark technical Simulation Lab with schematic/timeline SVG diagrams, observations, predefined rubrics, server-side Gemini structured evaluation, deterministic weighted scoring, attempt preservation, and transparent non-AI fallback. |
| **Gap Analysis** | `/skills` & `/skills/[skillId]` — Evidence ledger separating `self-reported`, `assessed`, `applied`, and `verified` provenance; interactive SVG dependency graph + accessible table; explainable priority heuristic $P_i = 0.40G + 0.30R + 0.20D + 0.10C$ with low-confidence reassessment safeguards. |
| **Personalised Roadmap** | `/roadmap` — Deterministic progression bands (`<40` foundational, `40–59` guided, `60–79` applied, `80–100` advanced), weekly hours pacing, prerequisite locking, and versioned adaptation history with undo/revert. |
| **Practical Projects** | `/studio` & `/studio/[projectId]` — Project Forge adapting curated, safety-checked templates to budget, time, and equipment constraints, with milestone execution (`locked → available → active → submitted → evaluated → completed`) and adaptive scaffolding. |
| **Progress Tracking** | `/passport` — Evidence-backed Career Passport linking every claim to underlying simulation attempts and project deliverables, with privacy defaults and JSON export. |
| **Opportunity Readiness** | `/opportunities` — Technical & behavioral Interview Simulator, user-pasted Job Description Matcher separating verified/assessed evidence from self-reported claims, and dynamic Portfolio Readiness Checklist. |

---

## 2. Tech Stack & Architecture

- **Framework**: Next.js 15 (App Router) + React 19 + TypeScript *(adapted from Vite SPA in the blueprint to leverage Next.js server-side API routes so Gemini API keys never touch client bundles)*.
- **Styling & Motion**: Tailwind CSS v4 (`@tailwindcss/postcss`), Manrope + Inter + IBM Plex Mono typography, Motion (`motion/react`) with `prefers-reduced-motion` support.
- **Validation**: Zod schemas across domain models, API payloads, and structured AI outputs.
- **Database & Auth**: Firebase Authentication (Google Sign-In) + Cloud Firestore (`firebase-applet-config.json`), hardened with `firestore.rules` and `firebase-blueprint.json`.
- **AI Gateway**: Server-side `@google/genai` (`gemini-4-hydrogen`) isolated inside `lib/ai/gateway.ts` and `/api/ai/*` routes with prompt-injection XML boundary delimiters, rate limiting, timeouts, exponential backoff retries, and deterministic non-AI fallbacks.

### Deterministic vs AI Boundary
AI provides qualitative rubric feedback, constrained project scope adaptation, interview coaching, and pasted JD requirement extraction. **Deterministic application code owns all weighted score math ($\sum (\text{score}/4 \times \text{weight}) \times 100$), evidence ledger updates, skill estimates, prioritisation scores, roadmap progression, state transitions, and access permissions.**

---

## 3. Setup, Environment & Run Commands

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables based on `.env.example` (do not commit secrets):
   - `GEMINI_API_KEY` — Server-side Gemini API key (configured via AI Studio Secrets or `.env.local`).
   - `APP_URL` — Hosted application URL.
3. Run locally:
   ```bash
   npm run dev
   ```
4. Build, Lint & Test:
   ```bash
   npm run build
   npm run lint
   npm test
   ```

---

## 4. Firebase Configuration & Security Rules

- `firebase-blueprint.json` defines all 10 user-scoped Firestore entities and paths (`/users/{uid}` and subcollections `careerTrials`, `assessments`, `skills`, `evidence`, `roadmap`, `roadmapVersions`, `projects`, `interviews`, `jobMatches`).
- `firestore.rules` enforces verified-email ownership (`request.auth.uid == uid && request.auth.token.email_verified == true`), strict key allowlists (`hasAll`/`hasOnly`), ID regex validation, bounded string/array sizes, immutable evidence/version logs, and blocks client-side fabrication of `verified` evidence.
- Verified with `@firebase/eslint-plugin-security-rules` (`npx eslint firestore.rules`) and `firestore.rules.test.ts`.

---

## 5. AI & Third-Party Disclosure

- **Gemini API (`@google/genai`)**: Called exclusively server-side when evaluating simulations, adapting project templates, coaching interview answers, or parsing pasted job descriptions. Only relevant task context and user submission text are sent.
- **Non-AI Fallback**: If `GEMINI_API_KEY` is missing or the AI service times out/fails, deterministic local rubric heuristics execute and are **explicitly labeled as non-AI fallback** in the UI.
- **Heuristic Disclaimer**: Skill estimates (0–100), prioritisation weights ($0.40G + 0.30R + 0.20D + 0.10C$), and difficulty thresholds (`<40 / 40–59 / 60–79 / 80–100`) are product heuristics—not formal psychometric validation or certification.

---

## 6. Competition Demo Walkthrough (2–3 Minutes)

1. Open `/` and click **Try Demo Workspace** (or **Begin your journey** to walk through `/onboarding` with weekly hours, `$0` budget, and equipment constraints).
2. Visit `/crossroads` and open the **Embedded Systems Engineer** trial (`/crossroads/embedded-systems`). Inspect the I²C bus schematic (`SDA 0.18V`, `SCL 3.27V`), select hypotheses, write your diagnostic reasoning & validation strategy, and submit.
3. Review the **deterministic weighted score** and criterion-level evidence feedback, then inspect `/skills` to see your updated estimate, confidence, and gap priority (`P_i`).
4. Open `/roadmap` to inspect the versioned adaptation log and Band selection.
5. Visit `/studio`, generate a **$0 / 14-day Sensor Diagnostic & Telemetry System**, submit a milestone deliverable in `/studio/[projectId]`, and watch progress and `applied` evidence update.
6. Check `/passport` to inspect provenance-linked evidence and `/opportunities` to paste a job description and compare requirements against verified/assessed vs self-reported skills.

**Demo Video**: `[Link pending recording — supply hosted demo video URL before final submission]`

---

## 7. Known Limitations

- **External Verification**: `"Verified"` evidence provenance is reserved for independent third-party attestation and cannot be issued in this MVP; client writes are restricted to `self-reported`, `assessed`, and `applied`.
- **Auth Provider**: Google Sign-In is configured via Firebase Auth (`signInWithPopup`). Email/password auth is not enabled unless configured in Firebase Console; guest/demo exploration works immediately without login.
- **Firestore Live Rules Tests**: `firestore.rules.test.ts` statically validates rule structure and blueprint coverage; running live Firestore Emulator penetration tests requires `firebase emulators:exec` in an environment with Java installed.
