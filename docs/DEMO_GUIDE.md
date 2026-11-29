# Ruta AI — 3-Minute Judge Demonstration Guide

This guide provides a fast, deterministic 3-minute walkthrough of Ruta AI's end-to-end readiness loop:  
**Experience → Measure → Diagnose → Prioritise → Build → Retest**

---

## 0:00 – 0:30 | Welcome, Live Diagnostic Preview & Demo Workspace Activation

1. **Open `/`** (Welcome & Discover).
2. Point out the **Live Diagnostic Preview Workbench** on the right side of the hero banner (`SDA Stuck at 0.18V`, `SCL High at 3.27V`, `Address Scan 0x00–0x7F -> NACK`).
3. Click **"Try Demo Workspace"** in the hero (or top navigation bar).
   - *What judges see*: A purple Demo Workspace banner appears at the top (`Demo Workspace Active — Seeded with realistic multi-track history`), keeping demo exploration completely separate from personal accounts.
   - *(Optional 10-second detour)*: Open `/onboarding` to show how learners set **Weekly Hours**, **$0 Budget**, **Available Gear**, and **Baseline Self-Reported Familiarity**.

---

## 0:30 – 1:15 | Experience & Measure: Career Crossroads & Simulation Lab

1. Navigate to **`/crossroads`** (Discover) and click **"Launch Embedded Systems Trial"** (`/crossroads/embedded-systems`).
2. Inspect the **Interactive I²C Schematic SVG Diagram** (`ScenarioDiagram.tsx`):
   - Click the interactive nodes (`MCU I²C0 Controller`, `SDA Line 0.18V`, `R_pullup DNP`, `BME280 0x76`) to inspect live electrical telemetry.
3. In the **Diagnostic Workbench (`SimulationWorkspace.tsx`)**:
   - Select two plausible hypotheses (`SDA line shorted or pulled low` and `Missing or unpopulated I²C pull-up resistors`).
   - Expand **"Need a diagnostic nudge?"** to reveal a scaffolded hint (tracked transparently without unfair score penalties).
   - Enter or use the diagnostic response explaining why open-drain I²C requires pull-up resistors, how to verify with an ohmmeter/oscilloscope, and how to validate at `0x76`.
4. Click **"Submit for Rubric Evaluation"**:
   - *What judges see*:
     - **Deterministic Weighted Score** computed in code ($\sum (\text{score}_{0..4}/4 \times w_i) \times 100$).
     - **6-Point Structured Diagnostic Breakdown** (`What Succeeded`, `What Failed`, `Root Cause of Gap`, `What to Check Next`, `Specific Technical Correction`, `Recommended Next Action`).
     - **Criterion-by-Criterion Rubric Cards** with verbatim quote verification.
5. Complete the **Self-Reported Reflection** (Difficulty, Interest, Confidence) and click **`/crossroads/results`** to view the side-by-side comparison across Embedded Systems, Software Engineering, and Data Analytics.

---

## 1:15 – 2:00 | Diagnose & Prioritise: Skill Intelligence & Adaptive Roadmap

1. Navigate to **`/skills`** (Skill Intelligence).
   - *What judges see*:
     - **Interactive SVG Skill Dependency Graph (`SkillLandscape.tsx`)** + one-click toggle to the **Keyboard-Accessible Table View**.
     - **Provenance Conflict Alert**: When a student's onboarding self-report exceeds their assessed simulation score by $\ge 25$ points, Ruta AI flags the conflict and anchors the estimate to demonstrated evidence (anti-inflation cap).
     - **6-Part Explainable Priority Cards** ($P_i = 0.40G + 0.30R + 0.20D + 0.10C$) showing *Why Prioritised*, *Evidence Summary*, *Missing Gap*, *Prerequisite Status*, *Recommended Action*, and *Reassessment Guidance*.
2. Click **`/roadmap`** (Adaptive Roadmap):
   - Show tasks grouped by deterministic difficulty bands (`Foundational <40`, `Guided 40–59`, `Applied 60–79`, `Advanced 80–100`) and paced to the student's weekly hours.
   - Mark a foundational prerequisite task **Completed** and watch dependent locked tasks automatically unlock (`recalculateRoadmapLocks`).
   - Open the **Versioned Adaptation History** panel to inspect the diff log and one-click **Revert to Version** button.

---

## 2:00 – 2:35 | Build: Project Forge Under $0 Constraints

1. Navigate to **`/studio`** (Project Studio).
2. Select **$0 Budget (Zero-Cost Simulation)** and leave physical ESP32 hardware unchecked, then click **"Compile Constrained Project"**:
   - *What judges see*: The project compiler automatically adapts the **Sensor Diagnostic & Telemetry System** to use the **Wokwi Browser ESP32 Simulator ($0, zero electrical risk)** and logs every scope adaptation transparently.
3. Open the active project (`/studio/[projectId]`), submit a deliverable for Milestone 1, and click **"Evaluate Deliverable"**:
   - If score $<55$, a **Guided Scaffolding** step is automatically inserted.
   - If score $\ge 55$, the milestone completes, the next task unlocks, and a new **`applied` evidence entry** is recorded in the skill ledger.

---

## 2:35 – 3:00 | Prove & Retest: Career Passport & Opportunity Readiness

1. Navigate to **`/passport`** (Career Passport):
   - Show that every competency claim links directly to its underlying evidence provenance (`Self-Reported`, `Assessed`, `Applied`), alongside the **Simulation Assessment History** log, **Privacy Visibility Toggle**, and **Export JSON** button.
2. Navigate to **`/opportunities`** (Opportunity Readiness):
   - **Interview Simulator**: Pick from 12 progressive technical & behavioral questions, evaluate an answer, and respond directly to the **Follow-Up Probe Question**.
   - **Job Description Matcher**: Click **"Analyze Job Description"** on a pasted Embedded or Software Engineering JD to show the **4-Way Provenance Breakdown** (`Assessed Evidence`, `Applied Project Evidence`, `Self-Reported Only`, `Unverified / Missing`) and recommended gap-closing action for each requirement.
