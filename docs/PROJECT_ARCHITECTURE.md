# Ruta AI — Project Architecture

## 1. Architectural Philosophy: Deterministic Core + Constrained AI

Ruta AI enforces a strict architectural boundary between **deterministic domain engines** and **generative AI services**:

- **Generative AI (`@google/genai` via server-side `/app/api/ai/*` routes)** is used exclusively for qualitative interpretation: grading free-text diagnostic reasoning against predefined 0–4 rubric descriptors, adapting curated project templates to student constraints, coaching interview responses, and extracting competency lines from user-pasted job descriptions.
- **Deterministic Application Engines (`lib/engines/*`)** own all quantitative and state-changing operations:
  1. Weighted rubric score calculation ($\sum (\text{score}_{0..4}/4 \times \text{weight}) \times 100$)
  2. Verbatim quote verification against raw user submissions
  3. Evidence ledger weighting, recency decay, anti-inflation capping, and conflict detection
  4. Skill gap priority calculation ($P_i = 0.40 G_i + 0.30 R_i + 0.20 D_i + 0.10 C_i$) and low-confidence reassessment floors
  5. Adaptive roadmap band selection, prerequisite lock recalculation, and version snapshots
  6. Project milestone state progression, low-score scaffolding injection, and stretch task unlocking
  7. 4-way provenance classification on job description requirements

If the AI gateway is unavailable or unconfigured (`GEMINI_API_KEY` absent), every endpoint seamlessly executes a deterministic domain fallback and explicitly tags the response with `evaluationMode: 'fallback'`.

---

## 2. High-Level System Architecture

```
┌────────────────────────────────────────────────────────────────────────────┐
│                        Browser Client (Next.js 15 / React 19)              │
│                                                                            │
│  ┌──────────────┐  ┌────────────────────┐  ┌────────────────────────────┐  │
│  │ AppShell &   │  │ Interactive Views  │  │ SVG Visual Workbenches     │  │
│  │ Navigation   │  │ /crossroads, /lab, │  │ - ScenarioDiagram.tsx      │  │
│  │ (Purple UI)  │  │ /skills, /roadmap, │  │ - SkillLandscape.tsx (DAG) │  │
│  │              │  │ /studio, /passport │  │ - SimulationWorkspace.tsx  │  │
│  └──────┬───────┘  └─────────┬──────────┘  └─────────────┬──────────────┘  │
│         └────────────────────┼───────────────────────────┘                 │
│                              ▼                                             │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                 WorkspaceProvider (React Context State)              │  │
│  │  - Mode Management: 'authenticated' | 'demo' | 'guest'               │  │
│  │  - Invokes Pure Deterministic Engines (lib/engines/*)                │  │
│  └──────────────┬───────────────────────────────────────┬───────────────┘  │
└─────────────────┼───────────────────────────────────────┼──────────────────┘
                  │                                       │
     (Authenticated Cloud Sync)                  (HTTPS JSON POST)
                  │                                       │
                  ▼                                       ▼
┌─────────────────────────────────────┐ ┌────────────────────────────────────┐
│   Firebase (Auth + Cloud Firestore) │ │   Next.js Server API Routes        │
│                                     │ │   (/app/api/ai/*)                  │
│ - Google Sign-In (signInWithPopup)  │ │                                    │
│ - Database: /users/{uid}/...        │ │ - Rate Limiter (15 req/min/IP)     │
│ - Enforced by firestore.rules       │ │ - Input & XML Tag Sanitizer        │
│ - Schema in firebase-blueprint.json │ │ - Zod Input & Output Validation    │
└─────────────────────────────────────┘ │ - Full-Substring Quote Verifier    │
                                        │ - Deterministic Non-AI Fallbacks   │
                                        └─────────────────┬──────────────────┘
                                                          │
                                             (Server-Side GEMINI_API_KEY)
                                                          │
                                                          ▼
                                        ┌────────────────────────────────────┐
                                        │   Google Gemini API (@google/genai)│
                                        │   Structured JSON Schema Responses │
                                        └────────────────────────────────────┘
```

---

## 3. Directory & Component Structure

### `app/` (Next.js 15 App Router Pages & API Routes)
- `app/page.tsx`: Welcome & Discover landing page with live interactive I²C diagnostic preview workbench, 6-stage loop walkthrough, and career track dossiers.
- `app/onboarding/page.tsx`: Progressive 3-step onboarding collecting target career, weekly hours, timeline, budget tier (`zero` / `low` / `moderate`), available hardware/software equipment, and baseline self-reported skill familiarity (`0–100`).
- `app/crossroads/page.tsx`, `app/crossroads/[trialId]/page.tsx`, `app/crossroads/results/page.tsx`: Career Crossroads hub, 5–8 minute hands-on career mini-trials across all 3 tracks, separate self-reported reflection capture (difficulty, interest, confidence), and comparative signal analysis.
- `app/journey/page.tsx`: Personalized Readiness Hub summarizing active career track, highest-priority skill gap, current roadmap action, and latest evidence entries.
- `app/lab/[simulationId]/page.tsx`: Deep-purple technical Simulation Lab hosting `SimulationWorkspace`, interactive `ScenarioDiagram`, and expandable attempt history.
- `app/skills/page.tsx` & `app/skills/[skillId]/page.tsx`: Skill Intelligence dashboard featuring the interactive SVG dependency graph (`SkillLandscape`), accessible table toggle, priority formula cards, 6-part structured explainability, and per-skill evidence ledger drill-down.
- `app/roadmap/page.tsx`: Adaptive Roadmap sequenced by priority and prerequisite dependencies, showing difficulty bands, weekly-hours pacing, and an immutable Version History drawer with one-click revert.
- `app/studio/page.tsx` & `app/studio/[projectId]/page.tsx`: Project Forge constraint compiler and milestone execution workspace (`locked → available → active → submitted → evaluated → completed`).
- `app/passport/page.tsx`: Evidence-backed Career Passport displaying provenance-linked competencies, historical simulation attempts, completed project artifacts, privacy visibility controls, and JSON export.
- `app/opportunities/page.tsx`: Opportunity Readiness suite with a 12-question Interview Simulator (including follow-up probe responses), a Job Description Matcher with 4-way provenance separation, and a Portfolio Readiness Checklist.
- `app/profile/page.tsx`: Learner constraint editor, privacy settings, Demo Mode controls, JSON export, and full account data deletion.

### `lib/engines/` (Deterministic Domain Engines)
1. **`rubric-engine.ts`**:
   - `calculateDeterministicWeightedScore(rubric, criterionScores)`: Computes $\text{round}\left(\sum \frac{\text{ clamp}(\text{score}_{0..4}, 0, 4)}{4} \times \frac{w_i}{\sum w} \times 100\right)$.
   - `validateAndNormalizeEvaluation(raw, rubric, rawSubmission)`: Validates AI output against `EvaluationOutputSchema`, strips any `evidenceQuote` whose normalized text is not an exact substring of the normalized submission, and constructs the 6-point `diagnosticBreakdown`.
   - `runDeterministicFallbackEvaluation(scenario, rawSubmission, selectedHypotheses)`: Keyword, structure, and hypothesis-alignment fallback evaluator.
2. **`evidence-engine.ts`**:
   - `computeSkillSnapshotFromEvidence(uid, def, entries, nowIso)`: Computes provisional skill level (`0–100`) and confidence (`10–92%`) from immutable ledger entries using source quality weights (`self-reported: 0.35` or `0.12` when verified evidence exists, `assessed: 0.85`, `applied: 1.0`, `verified: 1.15`), recency decay over 90 days, and an **anti-inflation cap** that prevents high self-reports from pulling up lower assessed/applied scores. Flags `hasConflict` and `conflictNotice` when self-reports diverge from assessed/applied averages by $\ge 25$ points.
3. **`prioritisation-engine.ts`**:
   - `computeSkillPriorities(skills, careerFilter)`: Computes
     $$P_i = \text{round}(0.40 G_i + 0.30 R_i + 0.20 D_i + 0.10 C'_i)$$
     where $G_i$ is relative gap magnitude, $R_i$ is role relevance, $D_i$ is downstream dependency importance, and $C'_i = \max(50, C_i)$ when $C_i < 45$ so low-confidence skills are flagged for reassessment (`needsReassessment = true`) rather than hidden. Produces 6 structured explainability fields (`whyPrioritised`, `evidenceSummary`, `missingGap`, `prerequisiteStatus`, `recommendedAction`, `reassessmentGuidance`).
4. **`roadmap-engine.ts`**:
   - `selectDifficultyBand(level)`: Maps `<40 → foundational`, `40–59 → guided`, `60–79 → applied`, `80–100 → advanced`.
   - `generateAdaptedRoadmap(...)`: Generates paced roadmap items and an immutable `RoadmapVersion` diff snapshot.
   - `recalculateRoadmapLocks(items, skills)`: Dynamically unlocks dependent roadmap items as soon as their prerequisites reach `completed` status or skill level $\ge 55$.
5. **`project-engine.ts`**:
   - `buildConstrainedProjectFromTemplate(...)`: Adapts curated templates to budget (`$0` zero-cost simulation adaptation), timeline, and available hardware (e.g., Wokwi browser ESP32 simulator when physical hardware is absent).
   - `applyTaskEvaluationToProject(...)`: Advances task states, injects a `Guided Scaffolding` task if a deliverable scores $<55$, and unlocks a `Stretch Verification` task if the final milestone scores $\ge 85$.
6. **`opportunity-engine.ts`**:
   - `runFallbackInterviewEvaluation(...)`: Evaluates interview answers across 4 weighted criteria (`answer_structure`, `technical_reasoning`, `verification_mindset`, `clarity`).
   - `runFallbackJDAnalysis(...)` & `enrichJDAnalysisWithProvenance(...)`: Maps pasted job description lines to skill definitions and classifies each requirement into 4 provenance tiers (`applied`, `assessed`, `self-reported`, `unverified`).

---

## 4. Persistence & Dual-Mode State Flow

`WorkspaceProvider.tsx` manages three distinct operating modes so judges and learners never lose data or encounter mixed records:
1. **`authenticated` Mode**: When a user signs in with Google (`firebase/auth`), all reads and mutations sync directly to Cloud Firestore under `/users/{uid}` and its 9 subcollections via `lib/firebase/persistence.ts`.
2. **`demo` Mode**: Triggered via "Try Demo Workspace". Loads `createDemoSeedWorkspace()` into an isolated `localStorage` key (`ruta_demo_workspace_v1`) with an explicit top banner and one-click Reset Demo Data action. Never overwrites real authenticated Firestore accounts.
3. **`guest` Mode**: Default unauthenticated mode prior to sign-in. Persists onboarding, trial attempts, and project progress in `localStorage` (`ruta_guest_workspace_v1`).
