# Ruta AI — Executive Project Overview for Judges

**Tagline**: *Find your direction. Prove your potential. Don't just plan your career. Experience it.*  
**Core Loop**: **Experience → Measure → Diagnose → Prioritise → Build → Retest**

---

## 1. The Problem

Technical students and early-career learners make high-stakes career decisions in the dark:
- **Career discovery is passive**: Students pick "Embedded Systems", "Backend Engineering", or "Data Analytics" based on job titles or multiple-choice personality quizzes without ever experiencing a real diagnostic task from that field.
- **Self-reported skill ratings are unreliable**: Learners routinely over- or under-estimate their skills on self-assessment sliders, while employers and mentors have no way to distinguish a self-reported claim from hands-on capability.
- **Learning roadmaps ignore real-world student constraints**: Standard roadmaps recommend expensive hardware or 20-hour-per-week projects to students who only have 5 hours a week and a `$0` budget.

---

## 2. Our Solution & Key Innovations

**Ruta AI** is an interactive career readiness platform that turns career exploration and skill building into an evidence-driven engineering loop across **Embedded Systems Engineer**, **Software Engineer**, and **Data Analyst**:

1. **Hands-On Career Mini-Trials (Not Personality Quizzes)**:
   - In 5–8 minutes, learners debug an I²C sensor bus fault (`SDA` stuck at `0.18V`), isolate a concurrent payment webhook race condition, or audit a skewed mobile cohort retention drop using interactive SVG schematics and telemetry workbenches.
   - Objective rubric performance is recorded separately from self-reported interest, difficulty, and confidence.
2. **Deterministic Scoring + Anti-Hallucination AI Guardrails**:
   - AI (`@google/genai`) grades qualitative reasoning against predefined 0–4 rubric descriptors, but **deterministic TypeScript code** computes all weighted scores ($\sum (\text{score}_{0..4}/4 \times w_i) \times 100$) and verifies that every cited `evidenceQuote` is an exact normalized substring of the learner's submission.
   - If the AI service is offline or unconfigured, a deterministic non-AI fallback evaluator runs automatically and labels the output transparently.
3. **Provenance-Separated Skill Ledger with Anti-Inflation Caps**:
   - Every skill observation is recorded in an immutable ledger tagged by provenance: `self-reported`, `assessed` (simulation lab), `applied` (project deliverable), or `verified`.
   - High self-reported claims are mathematically capped so they cannot inflate lower demonstrated assessment scores, and divergences $\ge 25$ points trigger an explicit **Provenance Conflict Alert**.
4. **Explainable Priority Heuristic & Dynamic Adaptive Roadmap**:
   - Skills are ranked by $P_i = 0.40 G_i + 0.30 R_i + 0.20 D_i + 0.10 C_i$ with a low-confidence ($<45\%$) reassessment safeguard and a 6-part plain-language breakdown.
   - The roadmap adapts task difficulty bands (`foundational`, `guided`, `applied`, `advanced`), recalculates prerequisite locks automatically upon task completion, and preserves an immutable version diff log with one-click revert.
5. **Constraint-Aware Project Forge & 4-Way JD Provenance Matcher**:
   - Project Forge compiles curated templates to the student's exact budget (`$0` Wokwi browser ESP32 simulator adaptation when hardware is unavailable) and injects guided scaffolding tasks when a milestone attempt scores $<55$.
   - The Career Passport and Job Description Matcher separate requirements backed by **Assessed** and **Applied** evidence from **Self-Reported Only** claims and **Unverified** gaps.

---

## 3. Technical Implementation

- **Frontend & Server Architecture**: Next.js 15 (App Router), React 19, TypeScript 5.9, Tailwind CSS v4 with a rich purple visual identity (`#4B238B`, `#673AB7`, `#24143D`, `#EDE4FF`, `#F7F3FF`), custom interactive SVG diagrams (`ScenarioDiagram.tsx`, `SkillLandscape.tsx`), and keyboard-accessible tables.
- **Deterministic Engine Layer (`lib/engines/*`)**: Six pure TypeScript domain engines (`rubric-engine`, `evidence-engine`, `prioritisation-engine`, `roadmap-engine`, `project-engine`, `opportunity-engine`) verified by 15 automated Vitest tests.
- **Persistence & Security**: Firebase Authentication (Google Sign-In) + Cloud Firestore backed by a 490-line default-deny `firestore.rules` ruleset (validated by `@firebase/eslint-plugin-security-rules`) and an isolated local Demo Workspace (`ruta_demo_workspace_v1`).

---

## 4. Impact & Honest Limitations

- **Impact**: Empowers students—regardless of hardware budget—to discover which technical career fits them through real problem-solving, diagnose their true skill gaps without self-report blind spots, and build an evidence-linked portfolio.
- **Honest Limitations**:
  - Skill levels (`0–100`) and priority weights ($P_i$) are transparent product heuristics rather than psychometrically certified credentials.
  - The `verified` evidence tier is reserved in the schema for external third-party/instructor attestation and is blocked from client-side self-issuance in `firestore.rules`.
  - API gateway rate limiting (`15 req/min/IP`) is enforced in-memory per server instance.
