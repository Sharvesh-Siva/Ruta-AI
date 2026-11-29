import { BudgetTier, CareerId } from '@/lib/types/domain';

export interface ProjectTemplate {
  id: string;
  careerId: CareerId;
  title: string;
  objective: string;
  targetSkills: string[];
  defaultDurationDays: number;
  minBudgetTier: BudgetTier;
  requiredEquipment: string[];
  safeAlternatives: string[];
  safetyNotes: string[];
  deliverables: string[];
  evaluationCriteria: string[];
  milestones: {
    id: string;
    title: string;
    description: string;
    order: number;
  }[];
  tasks: {
    id: string;
    milestoneId: string;
    skillId: string;
    title: string;
    instructions: string;
    deliverablePrompt: string;
    completionCondition: string;
    estimatedMinutes: number;
    weight: number;
  }[];
}

export const PROJECT_TEMPLATES: Record<CareerId, ProjectTemplate> = {
  'embedded-systems': {
    id: 'tpl-esp32-telemetry',
    careerId: 'embedded-systems',
    title: 'Sensor Diagnostic & Telemetry System',
    objective:
      'Build a low-voltage 3.3V sensor diagnostic harness with deterministic I²C bus recovery, fault classification, structured serial telemetry, and repeatable validation tests.',
    targetSkills: [
      'emb-power-signals',
      'emb-i2c-protocol',
      'emb-fault-isolation',
      'emb-firmware-drivers',
      'emb-validation-strategy',
      'emb-telemetry-docs',
    ],
    defaultDurationDays: 14,
    minBudgetTier: 'zero',
    requiredEquipment: ['ESP32 Microcontroller', 'Breadboard & Jumper Wires', 'I2C Temperature/IMU Sensor'],
    safeAlternatives: [
      'No ESP32 or sensor on hand? Use Wokwi browser ESP32 + BME280/MPU6050 simulator ($0) to run every I²C fault-injection and telemetry step.',
      'No physical oscilloscope? Use serial bus-timing timestamps and ESP32 GPIO state-change counters to verify bus recovery.',
    ],
    safetyNotes: [
      'Operate strictly at 3.3V–5V USB/logic levels. Never connect breadboard circuits near AC mains or external high-voltage supplies.',
      'Disconnect USB power before re-routing jumper wires or changing pull-up resistors to avoid shorting GPIO rails.',
    ],
    deliverables: [
      'Pinout & pull-up wiring checklist (3.3V verified)',
      'Non-blocking I²C scanner & 9-clock bus-recovery routine',
      'Structured JSON/CSV serial telemetry frame with fault codes',
      'Fault-injection validation log (open SDA, missing sensor, recovery pass)',
    ],
    evaluationCriteria: [
      'Correct 3.3V power and pull-up boundary reasoning',
      'Deterministic error codes instead of silent hangs',
      'Verified recovery from simulated bus stall',
      'Clear, reproducible bench test notes',
    ],
    milestones: [
      { id: 'm1', title: 'Sensor Integration & Rail Check', description: 'Verify 3.3V power, wiring map, and baseline address scan.', order: 1 },
      { id: 'm2', title: 'Fault Detection & Bus Recovery', description: 'Implement timeout-bounded driver and 9-pulse SCL bus recovery.', order: 2 },
      { id: 'm3', title: 'Structured Telemetry Output', description: 'Emit machine-readable diagnostic frames with health flags.', order: 3 },
      { id: 'm4', title: 'Validation & Bench Documentation', description: 'Execute fault-injection checks and document limitations.', order: 4 },
    ],
    tasks: [
      {
        id: 't1',
        milestoneId: 'm1',
        skillId: 'emb-power-signals',
        title: 'Verify 3.3V Rail & Pin Mapping Plan',
        instructions:
          'Document your GPIO pinout (SDA/SCL), pull-up resistor values (typically 4.7kΩ to 3.3V), and pre-power continuity checks before energizing the bus.',
        deliverablePrompt: 'Submit your pinout table, pull-up calculation/assumption, and pre-power check steps.',
        completionCondition: 'Pinout explicitly pairs 3.3V rail, GND, SDA, SCL and confirms no 5V logic mismatch.',
        estimatedMinutes: 60,
        weight: 20,
      },
      {
        id: 't2',
        milestoneId: 'm2',
        skillId: 'emb-i2c-protocol',
        title: 'Implement I²C Fault Classifier & 9-Clock Recovery',
        instructions:
          'Write or trace the diagnostic sequence that distinguishes NACK-on-address, SDA-stuck-low, and timeout errors, and runs a 9-clock SCL recovery pulse when SDA is held low.',
        deliverablePrompt: 'Paste your recovery pseudocode/C++ snippet and explain how each I²C error code maps to hardware faults.',
        completionCondition: 'Handles NACK vs stuck-bus separately and includes bounded timeout without infinite while-loops.',
        estimatedMinutes: 90,
        weight: 30,
      },
      {
        id: 't3',
        milestoneId: 'm3',
        skillId: 'emb-firmware-drivers',
        title: 'Design Structured Serial Telemetry Frame',
        instructions:
          'Define a compact telemetry packet (timestamp_ms, sensor_addr, status_code, temp_c_x100, retry_count) that stays readable under serial monitoring.',
        deliverablePrompt: 'Provide a sample telemetry log showing nominal reads, a fault event, and post-recovery frames.',
        completionCondition: 'Telemetry format includes explicit status/error state and retry count.',
        estimatedMinutes: 75,
        weight: 25,
      },
      {
        id: 't4',
        milestoneId: 'm4',
        skillId: 'emb-validation-strategy',
        title: 'Fault-Injection Test & Limitation Report',
        instructions:
          'Test three scenarios (normal operation, unplugged SDA, recovered slave stall), record observed outputs, and note hardware constraints.',
        deliverablePrompt: 'Submit your 3-case test matrix (expected vs observed) and 2 known bench limitations.',
        completionCondition: 'Documents concrete pass/fail observations for all 3 fault cases.',
        estimatedMinutes: 75,
        weight: 25,
      },
    ],
  },

  'software-engineer': {
    id: 'tpl-resilient-webhook',
    careerId: 'software-engineer',
    title: 'Idempotent Webhook & Rate-Guarded Ledger Service',
    objective:
      'Build a local TypeScript/Node service (or browser-runnable test harness) that processes duplicate and out-of-order events atomically with bounded retries and concurrency tests.',
    targetSkills: [
      'swe-execution-trace',
      'swe-concurrency-idempotency',
      'swe-state-invariants',
      'swe-api-resilience',
      'swe-automated-testing',
      'swe-incident-comms',
    ],
    defaultDurationDays: 10,
    minBudgetTier: 'zero',
    requiredEquipment: ['Laptop / Desktop Computer'],
    safeAlternatives: [
      'No external database server required: use SQLite, in-process transactional store, or Vitest concurrency harness ($0).',
    ],
    safetyNotes: [
      'Never log webhook signing secrets or raw user tokens; verify HMAC signatures before parsing event payloads.',
    ],
    deliverables: [
      'Idempotency key state machine specification',
      'Atomic transaction / unique-key handler implementation',
      'Exponential backoff & dead-letter queue guard',
      'Parallel concurrency test suite (`Promise.all` proof)',
    ],
    evaluationCriteria: [
      'Zero duplicate side effects under concurrent replay',
      'Bounded retry & explicit failure states',
      'Automated test reproducing the original TOCTOU bug',
    ],
    milestones: [
      { id: 'm1', title: 'State Machine & Invariant Spec', description: 'Define valid event transitions and idempotency keys.', order: 1 },
      { id: 'm2', title: 'Atomic Handler Implementation', description: 'Implement unique lock + safe side-effect execution.', order: 2 },
      { id: 'm3', title: 'Backoff & Failure Recovery', description: 'Handle transient downstream failures cleanly.', order: 3 },
      { id: 'm4', title: 'Concurrency Test & Runbook', description: 'Verify behavior under parallel bursts and document rollback.', order: 4 },
    ],
    tasks: [
      {
        id: 't1',
        milestoneId: 'm1',
        skillId: 'swe-state-invariants',
        title: 'Define Event State Machine & Key Schema',
        instructions:
          'Specify states (`received -> processing -> completed | failed_retryable | dead_letter`) and unique key constraints.',
        deliverablePrompt: 'Submit your state transition table and schema definition.',
        completionCondition: 'Explicitly prevents transitions from completed back to processing.',
        estimatedMinutes: 60,
        weight: 20,
      },
      {
        id: 't2',
        milestoneId: 'm2',
        skillId: 'swe-concurrency-idempotency',
        title: 'Implement Atomic Idempotency Gate',
        instructions:
          'Write the handler logic that claims the `event_id` atomically before executing credit provisioning.',
        deliverablePrompt: 'Paste your TypeScript handler code and explain how two simultaneous workers behave.',
        completionCondition: 'Uses atomic unique insert/lock rather than separate SELECT then INSERT.',
        estimatedMinutes: 90,
        weight: 30,
      },
      {
        id: 't3',
        milestoneId: 'm3',
        skillId: 'swe-api-resilience',
        title: 'Add Bounded Retry & Dead-Letter Handling',
        instructions:
          'Design timeout bounds and retry limits so poison payloads do not loop indefinitely.',
        deliverablePrompt: 'Submit your retry policy configuration and failure recovery path.',
        completionCondition: 'Specifies max attempts, backoff schedule, and dead-letter state.',
        estimatedMinutes: 60,
        weight: 25,
      },
      {
        id: 't4',
        milestoneId: 'm4',
        skillId: 'swe-automated-testing',
        title: 'Write Parallel Replay Regression Test',
        instructions:
          'Write an automated test firing 10 concurrent identical webhooks and asserting exactly 1 ledger entry.',
        deliverablePrompt: 'Submit your test code and observed test assertions.',
        completionCondition: 'Exercises true concurrent execution (e.g. Promise.all) and asserts exact count = 1.',
        estimatedMinutes: 75,
        weight: 25,
      },
    ],
  },

  'data-analyst': {
    id: 'tpl-cohort-audit',
    careerId: 'data-analyst',
    title: 'Cohort Retention & Telemetry Integrity Audit',
    objective:
      'Audit a multi-platform product event dataset ($0 tools), isolate instrumentation gaps from behavioral shifts, write SQL reconciliation checks, and publish a caveat-aware decision brief.',
    targetSkills: [
      'data-quality-audit',
      'data-cohort-slicing',
      'data-bias-skepticism',
      'data-sql-reconciliation',
      'data-validation-plan',
      'data-decision-brief',
    ],
    defaultDurationDays: 10,
    minBudgetTier: 'zero',
    requiredEquipment: ['Laptop / Desktop Computer'],
    safeAlternatives: [
      'Use free DuckDB/SQLite or Google Sheets / CSV scripts locally ($0).',
    ],
    safetyNotes: [
      'Aggregate only anonymized user IDs; never export raw emails or PII into analytical notebooks.',
    ],
    deliverables: [
      'Schema & null-rate audit checklist',
      'Segmented cohort SQL query set',
      'Client-vs-backend reconciliation table',
      'One-page decision brief with confidence caveats',
    ],
    evaluationCriteria: [
      'Separates instrumentation defect from user behavior',
      'Quantifies cohort mix shift accurately',
      'States explicit metric limitations',
    ],
    milestones: [
      { id: 'm1', title: 'Telemetry Quality Baseline', description: 'Check event volume, nulls, and version splits.', order: 1 },
      { id: 'm2', title: 'Cohort Segmentation', description: 'Slice Day-7 retention across platform and version.', order: 2 },
      { id: 'm3', title: 'Cross-Source Reconciliation', description: 'Compare client analytics against backend API logs.', order: 3 },
      { id: 'm4', title: 'Decision Brief & Caveats', description: 'Synthesize recommendation with clear uncertainty bounds.', order: 4 },
    ],
    tasks: [
      {
        id: 't1',
        milestoneId: 'm1',
        skillId: 'data-quality-audit',
        title: 'Write Telemetry Sanity & Null-Rate Queries',
        instructions:
          'Write SQL checks to inspect daily event counts by `platform` and `app_version` for sudden drops.',
        deliverablePrompt: 'Submit your SQL queries and what anomalies each check catches.',
        completionCondition: 'Slices by both platform and app_version and checks denominator integrity.',
        estimatedMinutes: 60,
        weight: 25,
      },
      {
        id: 't2',
        milestoneId: 'm2',
        skillId: 'data-cohort-slicing',
        title: 'Compute Segmented Day-7 Retention Matrix',
        instructions:
          'Calculate retention separately for each cohort segment and show why the unweighted aggregate misled the team.',
        deliverablePrompt: 'Provide the segmented retention table and mix-shift explanation.',
        completionCondition: 'Shows segment denominators and isolates the affected slice.',
        estimatedMinutes: 75,
        weight: 25,
      },
      {
        id: 't3',
        milestoneId: 'm3',
        skillId: 'data-sql-reconciliation',
        title: 'Reconcile Client Events Against Backend Logs',
        instructions:
          'Write a reconciliation query joining Day-0 signups to backend API activity vs client `lesson_completed` events.',
        deliverablePrompt: 'Submit the reconciliation SQL and highlight the proxy limitations.',
        completionCondition: 'Notes that API activity is a proxy and may overcount passive opens.',
        estimatedMinutes: 75,
        weight: 25,
      },
      {
        id: 't4',
        milestoneId: 'm4',
        skillId: 'data-decision-brief',
        title: 'Publish Caveat-Aware Decision Brief',
        instructions:
          'Write a concise executive memo explaining why UI rollback is premature, what telemetry patch is needed, and remaining unknowns.',
        deliverablePrompt: 'Submit your 3-part memo (Finding, Recommendation, Limitations/Next Check).',
        completionCondition: 'Explicitly states what is proven vs still uncertain.',
        estimatedMinutes: 60,
        weight: 25,
      },
    ],
  },
};

export interface InterviewQuestion {
  id: string;
  careerId: CareerId;
  mode: 'technical' | 'behavioral';
  prompt: string;
  keySignals: string[];
}

export const INTERVIEW_BANK: InterviewQuestion[] = [
  {
    id: 'int-emb-tech-1',
    careerId: 'embedded-systems',
    mode: 'technical',
    prompt:
      'An I²C temperature sensor acknowledges its address during initialization, but after 20 minutes of operation the microcontroller hangs inside a bus read. Walk me through how you diagnose whether this is electrical noise, missing pull-ups, or firmware timeout handling.',
    keySignals: ['timeout', 'watchdog', 'pull-up', 'oscilloscope', '9 clock', 'bus recovery', 'interrupt'],
  },
  {
    id: 'int-emb-tech-2',
    careerId: 'embedded-systems',
    mode: 'technical',
    prompt:
      'A 3.3V microcontroller GPIO interrupt fires spuriously whenever an adjacent relay coil switches off, corrupting state machine counts. How do you distinguish ground bounce or inductive kickback from a firmware debounce defect, and how do you validate your fix?',
    keySignals: ['flyback', 'decoupling', 'ground', 'debounce', 'oscilloscope', 'pull-up', 'verify'],
  },
  {
    id: 'int-emb-beh-1',
    careerId: 'embedded-systems',
    mode: 'behavioral',
    prompt:
      'Tell me about a time a hardware or lab prototype did not work as expected on the first try. How did you isolate the problem systematically instead of changing multiple variables at once?',
    keySignals: ['isolate', 'one variable', 'measure', 'hypothesis', 'root cause', 'verify'],
  },
  {
    id: 'int-emb-beh-2',
    careerId: 'embedded-systems',
    mode: 'behavioral',
    prompt:
      'Describe a situation where you lacked expensive test equipment (like a high-speed logic analyzer) and had to improvise a safe, deterministic way to observe what your firmware or circuit was doing.',
    keySignals: ['telemetry', 'serial', 'gpio', 'timestamp', 'constraint', 'measure', 'verify'],
  },
  {
    id: 'int-swe-tech-1',
    careerId: 'software-engineer',
    mode: 'technical',
    prompt:
      'How would you make an external payment webhook handler safe against duplicate retries, out-of-order events, and partial database failures across multiple server instances?',
    keySignals: ['idempotency', 'unique constraint', 'transaction', 'state machine', 'retry', 'dead-letter'],
  },
  {
    id: 'int-swe-tech-2',
    careerId: 'software-engineer',
    mode: 'technical',
    prompt:
      'An API endpoint starts returning sporadic 504 timeouts under peak load after adding a third-party enrichment call inside a database transaction. Explain the failure cascade and how you redesign the transaction boundary.',
    keySignals: ['connection pool', 'lock', 'timeout', 'transaction', 'async', 'queue', 'circuit breaker'],
  },
  {
    id: 'int-swe-beh-1',
    careerId: 'software-engineer',
    mode: 'behavioral',
    prompt:
      'Describe a bug you tracked down where your initial assumption about the cause turned out to be wrong. What evidence changed your mind and what test did you add afterward?',
    keySignals: ['assumption', 'trace', 'evidence', 'log', 'regression test', 'learned'],
  },
  {
    id: 'int-swe-beh-2',
    careerId: 'software-engineer',
    mode: 'behavioral',
    prompt:
      'Tell me about a trade-off you made between shipping a feature quickly and protecting system invariants or test coverage. How did you document and mitigate the risk?',
    keySignals: ['invariant', 'trade-off', 'test', 'guardrail', 'monitor', 'rollback'],
  },
  {
    id: 'int-data-tech-1',
    careerId: 'data-analyst',
    mode: 'technical',
    prompt:
      'A key conversion metric drops 18% week-over-week right after a mobile release. How do you investigate whether this reflects real user behavior or broken instrumentation before advising leadership?',
    keySignals: ['segment', 'version', 'platform', 'backend', 'denominator', 'sanity check', 'caveat'],
  },
  {
    id: 'int-data-tech-2',
    careerId: 'data-analyst',
    mode: 'technical',
    prompt:
      'Overall average order value increased 9% this month, yet every individual customer tier shows a 2% decline. Explain how Simpson’s paradox or cohort mix shift causes this and how you present it clearly.',
    keySignals: ['mix shift', 'simpson', 'cohort', 'weight', 'denominator', 'segment', 'caveat'],
  },
  {
    id: 'int-data-beh-1',
    careerId: 'data-analyst',
    mode: 'behavioral',
    prompt:
      'Tell me about a time you had to communicate uncertainty or data limitations to someone who wanted a quick definitive answer.',
    keySignals: ['limitation', 'sample', 'confounder', 'caveat', 'next step', 'decision'],
  },
  {
    id: 'int-data-beh-2',
    careerId: 'data-analyst',
    mode: 'behavioral',
    prompt:
      'Describe a time when you caught a silent data quality or SQL join error before a report went out. What reconciliation check revealed the discrepancy?',
    keySignals: ['join', 'duplicate', 'null', 'reconcile', 'row count', 'sanity check', 'verify'],
  },
];
