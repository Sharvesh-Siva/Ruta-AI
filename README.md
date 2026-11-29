# Ruta AI

**Find your direction. Prove your potential.**  
*Don't just plan your career. Experience it.*

Core readiness loop: **Experience → Measure → Diagnose → Prioritise → Build → Retest**

---

## 1. Introduction & Overview

**Ruta AI** is an evidence-backed career readiness platform that replaces passive career quizzes and static learning checklists with hands-on technical simulations, deterministic rubric evaluation, provenance-tracked skill ledgers, adaptive roadmaps, constrained project execution, and opportunity preparation.

It supports three deeply modeled engineering and analytics career tracks:
1. **Embedded Systems Engineer** (I²C bus diagnostics, power rails & logic levels, oscilloscope/logic-analyzer fault isolation, firmware recovery)
2. **Software Engineer** (idempotent payment webhook concurrency, race-condition debugging, database locking, boundary validation)
3. **Data Analyst** (cohort retention anomaly attribution, denominator bias detection, instrumentation audit, decision framing)

---

## 2. Problem Statement

Students and early-career learners face three systemic breakdowns when preparing for technical careers:
1. **Blind Career Selection**: Most students commit to a career track based on buzzwords or personality quizzes before ever experiencing a realistic 5-minute diagnostic problem from that role.
2. **Self-Report Inflation vs. Real Proof**: Traditional platforms treat self-rated familiarity sliders ("I know 80% of I²C" or "I know SQL") as equivalent to demonstrated capability, leaving students blindsided during technical interviews.
3. **Generic, Unconstrained Roadmaps**: Learners receive one-size-fits-all project suggestions that ignore their actual weekly hours, $0 hardware budget, or missing prerequisite foundations.

---

## 3. Target Users & Why This Problem Matters

- **Target Users**:
  - University & polytechnic engineering/CS/analytics students exploring technical specializations.
  - Self-taught developers and career switchers operating under strict time or $0 equipment constraints.
  - Career mentors and technical evaluators who need provenance-linked evidence rather than unverified résumé claims.
- **Why It Matters**:
  - Misaligned career choices cost students semesters of wasted effort.
  - Separating **Self-Reported Claims** from **Assessed Simulation Evidence** and **Applied Project Deliverables** builds genuine technical competence and transparent portfolio credibility.

---

## 4. Proposed Solution & Core Product Workflow

Ruta AI guides every learner through a continuous, closed-loop engineering cycle:

```
[1. Onboarding & Constraints]
       │  (Weekly hours, $0/low/moderate budget, available equipment, baseline self-reports)
       ▼
[2. Experience: Career Crossroads]  ──►  /crossroads & /crossroads/[trialId]
       │  (5–8 min hands-on diagnostic mini-trials + self-reported reflection)
       ▼
[3. Measure: Simulation Lab]        ──►  /lab/[simulationId]
       │  (Predefined 0–4 criterion rubrics, deterministic weighted score, 6-point diagnostic breakdown)
       ▼
[4. Diagnose: Skill Intelligence]   ──►  /skills & /skills/[skillId]
       │  (Immutable evidence ledger, anti-inflation cap, interactive SVG dependency DAG + accessible table)
       ▼
[5. Prioritise: Gap Formula]        ──►  P_i = 0.40 G_i + 0.30 R_i + 0.20 D_i + 0.10 C_i
       │  (6-part structured explainability + low-confidence <45% reassessment safeguard)
       ▼
[6. Adapt: Personalised Roadmap]    ──►  /roadmap
       │  (Deterministic difficulty bands, dynamic prerequisite unlocking, versioned diff log & revert)
       ▼
[7. Build: Project Forge / Studio]  ──►  /studio & /studio/[projectId]
       │  ($0 browser-simulator adaptations, milestone state machine, low-score scaffolding, applied evidence)
       ▼
[8. Prove & Retest: Passport & Opportunity Readiness] ──► /passport & /opportunities
          (Provenance-linked Career Passport, 12-question Interview Simulator, 4-way JD Provenance Matcher)
```

---

## 5. Major Features & Hackathon Mission Mapping

| Hackathon Mission | Route(s) | Implemented Capabilities |
| :--- | :--- | :--- |
| **1. Career Discovery** | `/crossroads`, `/crossroads/[trialId]`, `/crossroads/results` | 3 realistic interactive career trials (Embedded Systems, Software Engineer, Data Analyst) with SVG system diagrams, scaffolded hints, separate reflection capture, and side-by-side signal comparison. |
| **2. Skill Assessment** | `/lab/[simulationId]` | Deep-purple technical workbench with interactive schematic/trace/cohort SVG diagrams, hypothesis ranking, predefined weighted rubrics, server-side Gemini structured evaluation, full-substring quote verification, 6-point diagnostic breakdown, and transparent non-AI fallback. |
| **3. Gap Analysis & Evidence** | `/skills`, `/skills/[skillId]` | Immutable evidence ledger classifying `self-reported`, `assessed`, `applied`, and `verified` provenance; anti-inflation cap when self-reports diverge from assessed scores ($\ge 25$ pt conflict detector); interactive SVG dependency graph + keyboard-accessible table view. |
| **4. Skill Prioritisation** | `/skills`, `/skills/[skillId]` | Explainable priority heuristic $P_i = 0.40G_i + 0.30R_i + 0.20D_i + 0.10C_i$ with low-confidence ($<45\%$) reassessment floor and 6-part structured explainability (`whyPrioritised`, `evidenceSummary`, `missingGap`, `prerequisiteStatus`, `recommendedAction`, `reassessmentGuidance`). |
| **5. Adaptive Roadmap** | `/roadmap` | Deterministic difficulty bands (`<40` foundational, `40–59` guided, `60–79` applied, `80–100` advanced), weekly-hours pacing, automatic prerequisite lock recalculation (`recalculateRoadmapLocks`), and immutable version history with one-click revert. |
| **6. Practical Projects** | `/studio`, `/studio/[projectId]` | Curated, safety-checked templates adapted to time, `$0` budget, and available gear (e.g., Wokwi browser ESP32 simulator when physical hardware is absent), milestone execution state machine, automatic low-score ($<55$) scaffolding task injection, and high-score ($\ge 85$) stretch verification. |
| **7. Progress & Passport** | `/passport` | Evidence-backed competency record linking every skill to concrete ledger citations, historical simulation attempts log, project deliverables, privacy visibility toggle (`private` vs `summary-export`), and full JSON workspace export. |
| **8. Opportunity Readiness** | `/opportunities` | 12-question technical & behavioral Interview Simulator with interactive follow-up probe responses, user-pasted Job Description Matcher with 4-way provenance separation (`Assessed`, `Applied`, `Self-Reported Only`, `Unverified`), and Portfolio Readiness Checklist. |

---

## 6. Verified Technology Stack

Verified directly from `package.json` and the codebase:

- **Framework**: Next.js `15.4.9` (App Router) + React `19.2.1` + TypeScript `5.9.3`  
  *(Architectural note: Next.js App Router was chosen over a client-only Vite SPA so that all Gemini AI calls execute inside server-side `/app/api/ai/*` routes, ensuring `GEMINI_API_KEY` is never exposed to browser bundles.)*
- **Styling & Visual Identity**: Tailwind CSS `4.1.11` (`@tailwindcss/postcss`), custom rich purple design token system (`#4B238B`, `#673AB7`, `#7E57C2`, `#24143D`, `#EDE4FF`, `#F7F3FF`, `#302044`), `lucide-react` (`^0.553.0`), and `motion` (`^12.23.24`) with `prefers-reduced-motion` support.
- **Schema Validation**: `zod` (`^4.6.7`) for domain schemas, request payload validation, and structured AI response parsing.
- **Authentication & Persistence**: `firebase` (`^13.4.0`) — Firebase Authentication (Google Sign-In via `signInWithPopup`) and Cloud Firestore (`firebase-applet-config.json`), plus complete local storage support for Demo Mode (`ruta_demo_workspace_v1`) and Guest Mode (`ruta_guest_workspace_v1`).
- **AI SDK**: `@google/genai` (`^3.6.1`) running exclusively server-side in `lib/ai/gateway.ts`.
- **Testing & Linting**: `vitest` (`^5.1.2`), `eslint` (`9.39.1`), and `@firebase/eslint-plugin-security-rules` (`^0.0.2`).

---

## 7. Architecture Overview

```
├── app/
│   ├── api/ai/                  # Server-only Gemini AI gateway endpoints
│   │   ├── evaluate-simulation/ # Structured rubric evaluation + deterministic fallback
│   │   ├── compile-project/     # Constrained project template adaptation
│   │   ├── evaluate-task/       # Project task deliverable evaluation
│   │   ├── evaluate-interview/  # Technical & behavioral interview evaluation
│   │   └── analyze-jd/          # User-pasted JD extraction & 4-way provenance enrichment
│   ├── crossroads/              # Career Crossroads hub, [trialId] workbench, results comparison
│   ├── journey/                 # My Journey overview & readiness loop hub
│   ├── lab/[simulationId]/      # Simulation Lab workspace & attempt history
│   ├── onboarding/              # Progressive 3-step constraint & self-report onboarding
│   ├── opportunities/           # Interview Simulator, JD Matcher, Portfolio Checklist
│   ├── passport/                # Provenance-linked Career Passport & export
│   ├── profile/                 # Constraints, privacy, demo reset, account data deletion
│   ├── roadmap/                 # Adaptive Roadmap & versioned diff history
│   ├── skills/                  # Skill Intelligence DAG, table, & [skillId] deep dive
│   └── studio/                  # Project Forge compiler & [projectId] execution workspace
├── components/
│   ├── layout/AppShell.tsx      # Responsive navigation shell, mode banner, sync indicator
│   ├── providers/               # WorkspaceProvider (Auth, Firestore sync, Demo/Guest state)
│   ├── simulation/              # SimulationWorkspace & interactive SVG ScenarioDiagram
│   ├── skills/                  # Interactive SVG SkillLandscape DAG & accessible table
│   └── ui/                      # ErrorBoundary & shared UI primitives
├── lib/
│   ├── ai/gateway.ts            # Rate limiter, IP extraction, prompt sanitizer, Gemini caller
│   ├── data/                    # Curated careers, simulations, skills DAG, projects, demo seed
│   ├── engines/                 # Pure deterministic TypeScript engines + Vitest unit tests
│   ├── firebase/                # Firebase client init, connection test, Firestore persistence
│   └── types/domain.ts          # Zod schemas & TypeScript contracts
├── firestore.rules              # Hardened default-deny Firestore security rules
├── firestore.rules.test.ts      # Security rules & blueprint invariant tests
└── docs/                        # Comprehensive hackathon documentation deliverables
```

See [`docs/PROJECT_ARCHITECTURE.md`](docs/PROJECT_ARCHITECTURE.md) for deep technical diagrams and engine formulas.

---

## 8. Firebase Integration

- **Authentication**: Google Sign-In via Firebase Auth (`signInWithPopup` in `lib/firebase/client.ts`). Users can also explore the full application without signing in via **Demo Mode** (seeded with realistic multi-track history) or **Guest Mode** (persisted locally).
- **Cloud Firestore Schema**: Defined in `firebase-blueprint.json` and persisted via `lib/firebase/persistence.ts` under `/users/{uid}` and 9 user-scoped subcollections: `careerTrials`, `assessments`, `skills`, `evidence`, `roadmap`, `roadmapVersions`, `projects`, `interviews`, and `jobMatches`.
- **Hardened Security Rules (`firestore.rules`)**:
  - Default-deny catch-all (`match /{document=**} { allow read, write: if false; }`).
  - Verified-email ownership gate (`request.auth.uid == uid && request.auth.token.email_verified == true`).
  - Strict field allowlists (`keys().hasAll(...)` and `keys().hasOnly(...)`), regex ID validation (`^[a-zA-Z0-9_\-]+$`), string/array bounds, and server timestamp integrity (`request.time`).
  - Immutable audit collections: `evidence`, `roadmapVersions`, `interviews`, and `jobMatches` forbid updates (`allow update: if false`).
  - Client writes to `evidence` cannot fabricate `sourceType == 'verified'`.

---

## 9. AI Integration, Guardrails & Limitations

- **Server-Side Isolation**: All Gemini calls (`gemini-2.5-flash`) go through `lib/ai/gateway.ts` inside Next.js Server Routes (`/app/api/ai/*`).
- **Deterministic Authority Boundary**: AI never directly calculates final scores, mutates database records, or grants skill status. All weighted scores ($\sum (\text{score}_{0..4}/4 \times \text{weight}) \times 100$), evidence weights, anti-inflation caps, priority scores ($P_i$), and roadmap unlocks are computed deterministically in `lib/engines/*`.
- **Anti-Hallucination Quote Verification**: Any `evidenceQuote` returned by Gemini is verified via normalized full-substring matching against the user's raw submission (`normalizedSubmission.includes(normalizedQuote)`). Non-matching quotes are stripped automatically.
- **Transparent Non-AI Fallback**: If `GEMINI_API_KEY` is unset, rate-limited, or unreachable, every `/api/ai/*` route automatically falls back to a deterministic domain heuristic and labels the result `evaluationMode: 'fallback'` in the UI so fallback results are never disguised as AI evaluations.

---

## 10. Installation, Environment Variables & Run Instructions

### Prerequisites
- Node.js `>= 20` (or Bun `>= 1.1`)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` (never commit `.env.local` or secrets):
```bash
cp .env.example .env.local
```

| Variable | Scope | Required? | Description |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | Server-only | Optional (Fallback active if unset) | Google Gemini API key used by `/app/api/ai/*` routes. If omitted, deterministic non-AI fallback evaluators execute transparently. |
| `APP_URL` | Server/App | Optional | Hosted application base URL (defaults to `http://localhost:3000` locally). |

*(Firebase client configuration is loaded from `firebase-applet-config.json`.)*

### 3. Start the Development Server
```bash
npm run dev
```
Open `http://localhost:3000` in your browser.

### 4. Production Build & Start
```bash
npm run build
npm start
```

---

## 11. Testing, Linting & Verification Instructions

Run the complete verification suite from the project root:

```bash
# 1. Run Vitest unit & Firestore security rule invariant tests (15 tests across 2 files)
npm test

# 2. Run ESLint across the codebase
npm run lint

# 3. Validate Firestore security rules with @firebase/eslint-plugin-security-rules
npx eslint firestore.rules

# 4. Run TypeScript static type checking
npx tsc --noEmit

# 5. Run production Next.js build
npm run build
```

See [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md) for the latest execution logs and test coverage breakdown.

---

## 12. Screenshots & Visual Verification Checklist

When capturing screenshots for the hackathon submission portal, capture the following 7 live views (all verified at HTTP 200 with the rich purple visual identity):

1. **Landing Page (`/`)**: Hero banner (`#4B238B`), Live I²C Diagnostic Preview Workbench (`#24143D`), 6-Stage Readiness Loop, and 3 Career Track Dossiers.
2. **Career Simulation Lab (`/crossroads/embedded-systems` or `/lab/sim-embedded-i2c`)**: Deep-purple technical workspace (`#24143D` / `#170C29`) with interactive SVG I²C schematic, telemetry cards, hypothesis ranking checkboxes, and diagnostic editor.
3. **Assessment Results (`/lab/sim-embedded-i2c` after clicking Evaluate)**: Deterministic weighted score banner, 6-point Structured Diagnostic Breakdown panel, and criterion-by-criterion rubric breakdown with verified quotes.
4. **Skill Prioritisation (`/skills` & `/skills/emb-i2c-protocol`)**: Interactive SVG Skill Dependency Graph, keyboard-accessible table toggle, Priority formula breakdown ($P_i = 0.40G + 0.30R + 0.20D + 0.10C$), and 6-part explainability cards.
5. **Adaptive Roadmap (`/roadmap`)**: Sequenced roadmap cards by difficulty band (`foundational`, `guided`, `applied`, `advanced`), prerequisite lock badges, and Versioned Adaptation History with diff log and Revert button.
6. **Skill Passport (`/passport`)**: Provenance-linked competency table (`Self-Reported`, `Assessed`, `Applied`), Simulation Assessment History log, Applied Project Artifacts, and JSON export.
7. **Opportunity Preparation (`/opportunities`)**: 12-question Interview Simulator with follow-up probe response, and Job Description Matcher showing 4-way provenance separation (`Assessed`, `Applied`, `Self-Reported Only`, `Unverified`).

---

## 13. Known Limitations

1. **No External Third-Party Credential Attestation in MVP**: The `verified` evidence status is reserved in the schema for external third-party/instructor attestation. Client writes are restricted by `firestore.rules` to `self-reported`, `assessed`, and `applied`.
2. **In-Memory Rate Limiting Scope**: The API gateway rate limiter (`lib/ai/gateway.ts`, 15 requests/minute/IP, bounded to 2,000 active buckets) is in-memory per server instance rather than backed by a distributed Redis cluster.
3. **Static Firestore Rules Test vs. Java Emulator**: `firestore.rules.test.ts` verifies rules invariants and blueprint coverage via Vitest + `@firebase/eslint-plugin-security-rules`; running live Java-based Firestore Emulator socket tests requires a local JRE (`firebase emulators:exec`).
4. **Heuristic Formulas**: Skill estimates (`0–100`), priority weights ($0.40G + 0.30R + 0.20D + 0.10C$), and difficulty bands are transparent product heuristics rather than psychometrically certified exams.

---

## 14. Future Scope

- **Instructor & Peer Attestation Flows**: Cryptographically signed mentor reviews to unlock the `verified` provenance tier via Firebase Admin Cloud Functions.
- **Live Browser Simulator Embeds**: Direct two-way message bridge with embedded Wokwi ESP32 and SQLite WASM sandboxes inside `/lab/[simulationId]`.
- **Additional Career Tracks**: Expanding the deterministic rubric and DAG catalog to Cloud Security Engineer, ML Systems Engineer, and Product Designer.

---

## 15. Documentation Index

- [`docs/PROJECT_OVERVIEW.md`](docs/PROJECT_OVERVIEW.md) — Executive summary for hackathon judges
- [`docs/PROJECT_ARCHITECTURE.md`](docs/PROJECT_ARCHITECTURE.md) — Detailed technical architecture, engines, and data flow
- [`docs/REQUIREMENT_COMPLIANCE.md`](docs/REQUIREMENT_COMPLIANCE.md) — Official requirement-to-feature matrix & acceptance gates
- [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md) — Executed test commands, results, and verification report
- [`docs/SECURITY_AND_PRIVACY.md`](docs/SECURITY_AND_PRIVACY.md) — Firebase rules, AI guardrails, threat mitigations, and privacy controls
- [`docs/DEMO_GUIDE.md`](docs/DEMO_GUIDE.md) — 3-minute step-by-step live demonstration script
