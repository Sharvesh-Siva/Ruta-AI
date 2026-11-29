# Ruta AI

https://ruta-ai-master.ai.studio

https://youtu.be/PatCTV8-1Ic?si=x6_HSyrsBe7isRHa


**Find your direction. Prove your potential.**  
*Don't just plan your career. Experience it.*

> **Experience → Measure → Diagnose → Prioritise → Build → Retest**

Ruta AI is an evidence-backed career readiness platform that helps learners experience realistic career challenges, measure demonstrated skills, diagnose gaps, build adaptive development plans, and prepare for professional opportunities.

## Contents
- [Overview](#overview)
- [Problem](#problem)
- [Target Users](#target-users)
- [Workflow](#workflow)
- [Features and Mission Mapping](#features-and-mission-mapping)
- [Technology Stack and Design](#technology-stack-and-design)
- [Architecture](#architecture)
- [Firebase and Security](#firebase-and-security)
- [AI Guardrails](#ai-guardrails)
- [Getting Started](#getting-started)
- [Testing](#testing)
- [Submission Screenshots](#submission-screenshots)
- [Documentation](#documentation)
- [Limitations](#limitations)
- [Future Scope](#future-scope)

## Overview

Ruta AI replaces passive career quizzes and static learning checklists with hands-on technical simulations, deterministic rubric evaluation, provenance-tracked skill evidence, adaptive roadmaps, constrained project execution, and opportunity preparation.

The platform currently models three career tracks:
- **Embedded Systems Engineer:** I²C diagnostics, power rails and logic levels, oscilloscope/logic-analyzer fault isolation, and firmware recovery.
- **Software Engineer:** Idempotent payment webhook concurrency, race-condition debugging, database locking, and boundary validation.
- **Data Analyst:** Cohort-retention anomaly attribution, denominator-bias detection, instrumentation audits, and decision framing.

## Problem

Students and early-career learners often face:
1. **Blind career selection:** committing to a track before experiencing realistic work.
2. **Self-report inflation:** self-rated familiarity being mistaken for demonstrated capability.
3. **Generic roadmaps:** plans that ignore actual skill gaps, time, budget, equipment, and prerequisite foundations.

## Target Users

- University and polytechnic engineering, computer science, and analytics students exploring technical specialisations.
- Self-taught developers and career switchers with limited time, budget, or equipment.
- Mentors and evaluators who need evidence-backed competency records rather than unverified claims.

Separating self-reported claims from assessed performance and applied project evidence helps learners build competency and more transparent portfolio records.

## Workflow

1. **Onboard:** capture constraints, weekly availability, equipment, budget, and baseline self-reports.
2. **Experience — Career Crossroads:** complete interactive 5–8-minute career mini-trials and reflect on difficulty, interest, and confidence.
3. **Measure — Simulation Lab:** solve realistic scenarios evaluated using predefined rubrics and deterministic weighted scoring.
4. **Diagnose — Skill Intelligence:** review evidence, skill gaps, confidence, provenance, and skill dependencies.
5. **Prioritise:** explore transparent prioritisation, explanations, and reassessment guidance.
6. **Adapt — Roadmap:** follow a personalised roadmap with pacing, prerequisite locks, and version history.
7. **Build — Project Forge:** complete constraint-aware practical projects and milestones.
8. **Prove and retest — Passport & Opportunities:** review evidence, track attempts, practise interviews, and analyse job descriptions.

## Features and Mission Mapping

| Mission / capability | Routes | Implementation |
|---|---|---|
| Career Discovery | `/crossroads`, `/crossroads/[trialId]`, `/crossroads/results` | Three interactive career trials, SVG diagrams, scaffolded hints, reflection capture, comparative signals. |
| Skill Assessment | `/lab/[simulationId]` | Technical workbench, hypothesis ranking, predefined rubrics, deterministic scoring, diagnostics, quote verification, fallback. |
| Gap Analysis & Evidence | `/skills`, `/skills/[skillId]` | Evidence ledger: self-reported, assessed, applied, verified; anti-inflation handling; dependency graph and accessible table. |
| Skill Prioritisation | `/skills`, `/skills/[skillId]` | Explainable heuristic, low-confidence reassessment safeguard, structured rationale. |
| Adaptive Roadmap | `/roadmap` | Difficulty bands, pacing, prerequisite unlock recalculation, version history, revert. |
| Practical Projects | `/studio`, `/studio/[projectId]` | Constraint-aware project adaptation, simulator alternatives, milestones, scaffolding, applied evidence. |
| Progress & Passport | `/passport` | Evidence-linked record, assessment history, project artifacts, visibility controls, JSON export. |
| Opportunity Readiness | `/opportunities` | Interview practice and follow-up probes, JD matching with provenance, portfolio checklist. |

### Assessment and prioritisation

Rubric criteria are rated on a 0–4 scale and converted into a 0–100 score using configured deterministic weights.

The skill-prioritisation heuristic is:

`P_i = 0.40G_i + 0.30R_i + 0.20D_i + 0.10C_i`

Its structured explanation includes `whyPrioritised`, `evidenceSummary`, `missingGap`, `prerequisiteStatus`, `recommendedAction`, and `reassessmentGuidance`. Low-confidence skill estimates trigger a reassessment safeguard.

Roadmap difficulty bands are foundational (below 40), guided (40–59), applied (60–79), and advanced (80–100). Project scaffolding and stretch tasks use configured thresholds. These are product heuristics, not certified psychometric measurements.

## Technology Stack and Design

- **Framework:** Next.js 15 App Router, React 19, TypeScript.
- **Styling:** Tailwind CSS 4, custom purple design tokens, Lucide icons, Motion with reduced-motion support.
- **Validation:** Zod for domain data, API inputs, and structured AI outputs.
- **Authentication and persistence:** Firebase Authentication, Cloud Firestore, local Demo/Guest storage.
- **AI SDK:** Google GenAI SDK; Gemini calls are server-side.
- **Testing:** Vitest, ESLint, Firebase security-rule linting.

### Purple design system

- Primary: `#4B238B`
- Action: `#673AB7`
- Accent: `#7E57C2`
- Dark canvas: `#24143D`
- Dark telemetry: `#170C29`
- Light surfaces: `#EDE4FF`, `#F7F3FF`
- Light-surface text: `#302044`

## Architecture

```
app/
  api/ai/                  Server-side AI endpoints
    evaluate-simulation/    Simulation evaluation and fallback
    compile-project/        Constrained project adaptation
    evaluate-task/          Project task evaluation
    evaluate-interview/     Interview evaluation
    analyze-jd/             Job description analysis
  crossroads/               Career trials and comparison
  journey/                  Readiness overview
  lab/[simulationId]/       Simulation workspace
  onboarding/               Learner onboarding
  opportunities/             Interview, JD matcher, checklist
  passport/                  Career Passport and export
  profile/                   Preferences and privacy
  roadmap/                   Roadmap and history
  skills/                    Skill intelligence
  studio/                    Project Forge
components/                  UI, layout, providers, simulation and skills
lib/
  ai/                        AI gateway and guardrails
  data/                      Career, simulation, skill and project data
  engines/                    Deterministic engines and tests
  firebase/                   Firebase client and persistence
  types/                      Domain contracts
firestore.rules               Firestore security rules
firestore.rules.test.ts        Rule and blueprint invariant tests
docs/                         Project documentation
```

See [Project Architecture](docs/PROJECT_ARCHITECTURE.md) for architecture diagrams, engine details, and data flow.

Deterministic engines retain authority over configured score calculations, evidence weighting, conflict handling, prioritisation, and roadmap lock state. AI assists with structured feedback and content interpretation; it does not directly grant competency status.

## Firebase and Security

- **Authentication:** Google sign-in through Firebase Authentication. Demo and Guest modes support local exploration.
- **Persistence:** Firebase configuration and collection structure are documented in `firebase-applet-config.json` and `firebase-blueprint.json`. User-scoped data is stored under `/users/{uid}` and configured subcollections.
- **Rules:** Default-deny behaviour, user ownership checks, verified-email gating for protected operations, field allowlists, identifier/data bounds, and restrictions on client-created verified evidence.
- **Immutable records:** Selected evidence and history collections restrict updates.
- **Local mode:** Demo/Guest workspace state uses configured local storage keys.

Static linting and invariant tests are not equivalent to live Firestore Emulator execution.

## AI Guardrails

- Gemini calls go through server-side Next.js API routes and the AI gateway; the API key is not intended to be exposed to client bundles.
- Zod validates API inputs and structured outputs.
- Prompt inputs are sanitised to reduce control-character and delimiter-injection risks.
- Returned evidence quotations are checked against normalised user submissions using full-substring matching. Non-matching quotes are discarded.
- Key scoring and skill calculations are deterministic.
- When AI evaluation is unavailable, deterministic fallback evaluation can be used and identified in the UI.
- Rate limiting uses bounded in-memory buckets, not a distributed rate-limiting service.

## Getting Started

**Prerequisite:** Node.js 20 or newer (or compatible Bun version, as configured).

### Install

```bash
npm install
```

### Environment

Copy the example file:

```bash
cp .env.example .env.local
```

| Variable | Required | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | Optional | Server-side Gemini key; deterministic fallback may be used if unavailable. |
| `APP_URL` | Optional | Hosted application base URL; defaults to the local URL where applicable. |

Firebase client configuration is loaded from the project's Firebase configuration file. Never commit secrets or local environment files.

### Run locally

```bash
npm run dev
```

Open http://localhost:3000.

### Production

```bash
npm run build
npm start
```

## Testing

Run from the repository root:

```bash
npm test
npm run lint
npx eslint firestore.rules
npx tsc --noEmit
npm run build
```

The reported suite contains 15 tests across two test files. Refer to [Test Report](docs/TEST_REPORT.md) for execution details and verification disclosures.

## Submission Screenshots

Capture actual application screenshots with the demo workspace loaded:

1. **Landing (`/`):** introduction, readiness loop, and track preview.
2. **Career trial (`/crossroads/embedded-systems`):** embedded career trial.
3. **Simulation result (`/lab/sim-embedded-i2c`):** score, rubric, and diagnostic feedback.
4. **Skill Intelligence (`/skills`):** skill graph, evidence, and prioritisation.
5. **Roadmap (`/roadmap`):** sequencing, prerequisite state, and history.
6. **Passport (`/passport`):** competency record and assessment history.
7. **Opportunities (`/opportunities`):** interview simulator and job-description analysis.

Use live screenshots, not mockups. Ensure data is populated and no loading/error state is visible.

## Documentation

- [Project Overview](docs/PROJECT_OVERVIEW.md) — Executive summary, problem, solution, impact, limitations.
- [Project Architecture](docs/PROJECT_ARCHITECTURE.md) — Architecture, data flow, and engines.
- [Requirement Compliance](docs/REQUIREMENT_COMPLIANCE.md) — Requirement mapping and acceptance gates.
- [Test Report](docs/TEST_REPORT.md) — Test commands, results, and verification status.
- [Security and Privacy](docs/SECURITY_AND_PRIVACY.md) — Controls, privacy, and risks.
- [Demo Guide](docs/DEMO_GUIDE.md) — Timestamped demonstration walkthrough.
- **Demo video:** Add the recorded video URL here when available.

## Limitations

1. **External attestation:** External instructor/third-party attestation is not fully implemented. Client writes cannot fabricate verified provenance.
2. **Rate-limit scope:** Rate limiting is in-memory per server instance and not backed by a distributed store.
3. **Firestore Emulator:** Static lint and invariant tests have been reported; live emulator testing remains unverified where a JRE is unavailable.
4. **Heuristic scores:** Skill scores, priority weights, and difficulty thresholds are product heuristics, not certified assessments.
5. **Guest/demo AI endpoints:** Some AI routes may permit unauthenticated demo/guest use subject to gateway controls. See the security documentation.

## Future Scope

- Instructor and peer attestation flows using server-side signed reviews.
- Simulator integrations and sandboxed execution.
- Additional career tracks, assessments, and skill dependency models.
