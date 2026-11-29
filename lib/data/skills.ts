import { CareerId } from '@/lib/types/domain';

export interface SkillDefinition {
  id: string;
  careerId: CareerId;
  name: string;
  shortName: string;
  definition: string;
  targetLevel: number;
  roleRelevance: number; // R: 0-100
  dependencyImportance: number; // D: 0-100
  prerequisites: string[];
  graphPos: { x: number; y: number }; // 0-1000 x 0-520 SVG coordinate space
  relatedSimulationId: string;
  rubricCriterionIds: string[];
}

export const SKILL_DEFINITIONS: SkillDefinition[] = [
  // Embedded Systems (6 skills forming a real dependency DAG)
  {
    id: 'emb-power-signals',
    careerId: 'embedded-systems',
    name: 'Power Rails & Logic Levels',
    shortName: 'Power & Logic',
    definition:
      'Verifying supply voltage stability, ground continuity, and 3.3V/5V logic-level compatibility before blaming firmware.',
    targetLevel: 75,
    roleRelevance: 88,
    dependencyImportance: 95,
    prerequisites: [],
    graphPos: { x: 140, y: 120 },
    relatedSimulationId: 'sim-embedded-i2c',
    rubricCriterionIds: ['fault_identification', 'technical_reasoning'],
  },
  {
    id: 'emb-i2c-protocol',
    careerId: 'embedded-systems',
    name: 'I²C Bus & Pull-Up Diagnostics',
    shortName: 'I²C Bus Timing',
    definition:
      'Interpreting SDA/SCL open-drain behavior, pull-up resistor sizing, address NACKs, and clock stretching faults.',
    targetLevel: 80,
    roleRelevance: 94,
    dependencyImportance: 85,
    prerequisites: ['emb-power-signals'],
    graphPos: { x: 380, y: 120 },
    relatedSimulationId: 'sim-embedded-i2c',
    rubricCriterionIds: ['fault_identification', 'technical_reasoning'],
  },
  {
    id: 'emb-fault-isolation',
    careerId: 'embedded-systems',
    name: 'Hypothesis-Driven Fault Isolation',
    shortName: 'Fault Isolation',
    definition:
      'Ranking plausible hardware vs firmware causes and running non-destructive isolation steps without guessing blindly.',
    targetLevel: 78,
    roleRelevance: 92,
    dependencyImportance: 80,
    prerequisites: ['emb-power-signals', 'emb-i2c-protocol'],
    graphPos: { x: 620, y: 100 },
    relatedSimulationId: 'sim-embedded-i2c',
    rubricCriterionIds: ['fault_identification', 'solution_correctness'],
  },
  {
    id: 'emb-firmware-drivers',
    careerId: 'embedded-systems',
    name: 'Deterministic Sensor Driver Design',
    shortName: 'Sensor Drivers',
    definition:
      'Writing non-blocking peripheral reads with bounded timeouts, bus recovery sequences, and explicit error propagation.',
    targetLevel: 76,
    roleRelevance: 86,
    dependencyImportance: 70,
    prerequisites: ['emb-i2c-protocol'],
    graphPos: { x: 380, y: 310 },
    relatedSimulationId: 'sim-embedded-i2c',
    rubricCriterionIds: ['solution_correctness'],
  },
  {
    id: 'emb-validation-strategy',
    careerId: 'embedded-systems',
    name: 'Hardware-in-Loop Validation Strategy',
    shortName: 'Validation Strategy',
    definition:
      'Designing repeatable verification checks (waveform capture, soak tests, fault-injection recovery) to prove a fix holds.',
    targetLevel: 80,
    roleRelevance: 90,
    dependencyImportance: 65,
    prerequisites: ['emb-fault-isolation', 'emb-firmware-drivers'],
    graphPos: { x: 640, y: 310 },
    relatedSimulationId: 'sim-embedded-i2c',
    rubricCriterionIds: ['validation_strategy'],
  },
  {
    id: 'emb-telemetry-docs',
    careerId: 'embedded-systems',
    name: 'Telemetry Framing & Bench Notes',
    shortName: 'Telemetry & Notes',
    definition:
      'Structuring legible diagnostic logs, schematic assumptions, and reproducible test evidence for engineering handoff.',
    targetLevel: 72,
    roleRelevance: 76,
    dependencyImportance: 45,
    prerequisites: ['emb-validation-strategy'],
    graphPos: { x: 860, y: 210 },
    relatedSimulationId: 'sim-embedded-i2c',
    rubricCriterionIds: ['validation_strategy', 'technical_reasoning'],
  },

  // Software Engineer (6 skills)
  {
    id: 'swe-execution-trace',
    careerId: 'software-engineer',
    name: 'Execution Trace & Root-Cause Analysis',
    shortName: 'Execution Tracing',
    definition:
      'Reading request logs, timestamps, and stack traces to pinpoint where state diverges from expected invariants.',
    targetLevel: 80,
    roleRelevance: 94,
    dependencyImportance: 92,
    prerequisites: [],
    graphPos: { x: 140, y: 120 },
    relatedSimulationId: 'sim-software-idempotency',
    rubricCriterionIds: ['fault_identification', 'technical_reasoning'],
  },
  {
    id: 'swe-concurrency-idempotency',
    careerId: 'software-engineer',
    name: 'Concurrency & Idempotency Control',
    shortName: 'Idempotency',
    definition:
      'Preventing duplicate side effects during retries, out-of-order webhooks, and concurrent worker execution.',
    targetLevel: 82,
    roleRelevance: 92,
    dependencyImportance: 86,
    prerequisites: ['swe-execution-trace'],
    graphPos: { x: 390, y: 120 },
    relatedSimulationId: 'sim-software-idempotency',
    rubricCriterionIds: ['fault_identification', 'solution_correctness'],
  },
  {
    id: 'swe-state-invariants',
    careerId: 'software-engineer',
    name: 'Transactional State & Guardrails',
    shortName: 'State Invariants',
    definition:
      'Enforcing atomic transitions, schema validation, and explicit state machines so partial failures stay recoverable.',
    targetLevel: 78,
    roleRelevance: 88,
    dependencyImportance: 76,
    prerequisites: ['swe-concurrency-idempotency'],
    graphPos: { x: 640, y: 110 },
    relatedSimulationId: 'sim-software-idempotency',
    rubricCriterionIds: ['solution_correctness', 'technical_reasoning'],
  },
  {
    id: 'swe-api-resilience',
    careerId: 'software-engineer',
    name: 'Backoff, Timeouts & Rate Guarding',
    shortName: 'API Resilience',
    definition:
      'Configuring bounded retries, dead-letter handling, and defensive timeouts across external boundaries.',
    targetLevel: 75,
    roleRelevance: 82,
    dependencyImportance: 68,
    prerequisites: ['swe-execution-trace'],
    graphPos: { x: 390, y: 310 },
    relatedSimulationId: 'sim-software-idempotency',
    rubricCriterionIds: ['solution_correctness'],
  },
  {
    id: 'swe-automated-testing',
    careerId: 'software-engineer',
    name: 'Regression & Race-Condition Testing',
    shortName: 'Regression Testing',
    definition:
      'Writing deterministic unit and concurrency integration tests that reproduce the exact failure before asserting the fix.',
    targetLevel: 80,
    roleRelevance: 90,
    dependencyImportance: 64,
    prerequisites: ['swe-state-invariants', 'swe-api-resilience'],
    graphPos: { x: 650, y: 310 },
    relatedSimulationId: 'sim-software-idempotency',
    rubricCriterionIds: ['validation_strategy'],
  },
  {
    id: 'swe-incident-comms',
    careerId: 'software-engineer',
    name: 'Postmortem & Architecture Clarity',
    shortName: 'Design Clarity',
    definition:
      'Documenting trade-offs, blast radius, and rollback paths clearly for peer code review and incident response.',
    targetLevel: 74,
    roleRelevance: 76,
    dependencyImportance: 45,
    prerequisites: ['swe-automated-testing'],
    graphPos: { x: 860, y: 210 },
    relatedSimulationId: 'sim-software-idempotency',
    rubricCriterionIds: ['validation_strategy', 'technical_reasoning'],
  },

  // Data Analyst (6 skills)
  {
    id: 'data-quality-audit',
    careerId: 'data-analyst',
    name: 'Instrumentation & Data Quality Auditing',
    shortName: 'Quality Auditing',
    definition:
      'Detecting duplicate events, timezone shifts, missing cohorts, and schema breaks before drawing conclusions.',
    targetLevel: 82,
    roleRelevance: 95,
    dependencyImportance: 94,
    prerequisites: [],
    graphPos: { x: 140, y: 120 },
    relatedSimulationId: 'sim-data-retention',
    rubricCriterionIds: ['fault_identification', 'technical_reasoning'],
  },
  {
    id: 'data-cohort-slicing',
    careerId: 'data-analyst',
    name: 'Segmented Cohort & Funnel Analysis',
    shortName: 'Cohort Analysis',
    definition:
      'Comparing acquisition channels, platform versions, and retention windows without Simpson’s paradox traps.',
    targetLevel: 80,
    roleRelevance: 90,
    dependencyImportance: 84,
    prerequisites: ['data-quality-audit'],
    graphPos: { x: 390, y: 120 },
    relatedSimulationId: 'sim-data-retention',
    rubricCriterionIds: ['technical_reasoning', 'solution_correctness'],
  },
  {
    id: 'data-bias-skepticism',
    careerId: 'data-analyst',
    name: 'Confounder & Uncertainty Reasoning',
    shortName: 'Uncertainty Framing',
    definition:
      'Distinguishing correlation from causation, surfacing sample-size limits, and refusing unsupported claims.',
    targetLevel: 80,
    roleRelevance: 92,
    dependencyImportance: 76,
    prerequisites: ['data-cohort-slicing'],
    graphPos: { x: 640, y: 110 },
    relatedSimulationId: 'sim-data-retention',
    rubricCriterionIds: ['fault_identification', 'solution_correctness'],
  },
  {
    id: 'data-sql-reconciliation',
    careerId: 'data-analyst',
    name: 'SQL Reconciliation & Sanity Checks',
    shortName: 'SQL Checks',
    definition:
      'Writing verifiable row-count, null-rate, and join-multiplicity checks to validate analytical tables.',
    targetLevel: 76,
    roleRelevance: 86,
    dependencyImportance: 70,
    prerequisites: ['data-quality-audit'],
    graphPos: { x: 390, y: 310 },
    relatedSimulationId: 'sim-data-retention',
    rubricCriterionIds: ['solution_correctness'],
  },
  {
    id: 'data-validation-plan',
    careerId: 'data-analyst',
    name: 'Follow-Up Verification Queries',
    shortName: 'Verification Plan',
    definition:
      'Specifying concrete next queries and stakeholder checks needed to confirm an anomaly hypothesis.',
    targetLevel: 78,
    roleRelevance: 86,
    dependencyImportance: 62,
    prerequisites: ['data-bias-skepticism', 'data-sql-reconciliation'],
    graphPos: { x: 650, y: 310 },
    relatedSimulationId: 'sim-data-retention',
    rubricCriterionIds: ['validation_strategy'],
  },
  {
    id: 'data-decision-brief',
    careerId: 'data-analyst',
    name: 'Decision Brief & Limitation Reporting',
    shortName: 'Decision Briefs',
    definition:
      'Communicating findings, confidence intervals/caveats, and concrete product recommendations without hype.',
    targetLevel: 75,
    roleRelevance: 80,
    dependencyImportance: 48,
    prerequisites: ['data-validation-plan'],
    graphPos: { x: 860, y: 210 },
    relatedSimulationId: 'sim-data-retention',
    rubricCriterionIds: ['validation_strategy', 'technical_reasoning'],
  },
];

export function getSkillsForCareer(careerId: CareerId): SkillDefinition[] {
  return SKILL_DEFINITIONS.filter((s) => s.careerId === careerId);
}

export function getSkillById(skillId: string): SkillDefinition | undefined {
  return SKILL_DEFINITIONS.find((s) => s.id === skillId);
}
