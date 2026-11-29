import { CareerId, RubricCriterion } from '@/lib/types/domain';

export interface ScenarioObservation {
  label: string;
  value: string;
  note: string;
}

export interface ScenarioHypothesis {
  id: string;
  label: string;
  plausibilityNote: string;
}

export interface SimulationScenario {
  id: string;
  careerId: CareerId;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  difficultyLabel: 'Foundational' | 'Intermediate' | 'Applied';
  rubricVersion: string;
  briefing: string;
  contextFacts: string[];
  observations: ScenarioObservation[];
  artifactTitle: string;
  artifactBody: string;
  hypotheses: ScenarioHypothesis[];
  hints: string[];
  validationChecklist: string[];
  rubric: RubricCriterion[];
  promptPlaceholder: string;
  fallbackKeywords: Record<string, string[]>;
}

export const STANDARD_RUBRIC_CRITERIA: Record<CareerId, RubricCriterion[]> = {
  'embedded-systems': [
    {
      id: 'fault_identification',
      name: 'Fault Identification & Ranked Hypotheses',
      weight: 0.3,
      description: 'Ranks plausible hardware/protocol causes without overclaiming from a single reading.',
      descriptors: {
        0: 'No usable diagnostic hypothesis provided.',
        1: 'Identifies an implausible cause or ignores key bus observations.',
        2: 'Identifies one possible fault (e.g., wiring or pull-ups) without ranking alternatives.',
        3: 'Ranks realistic causes (missing/weak pull-ups, SDA/SCL swap, address/CS state) with minor omissions.',
        4: 'Clearly ranks multiple grounded hypotheses consistent with all electrical and bus scan observations.',
      },
    },
    {
      id: 'technical_reasoning',
      name: 'Technical & Bus-Level Reasoning',
      weight: 0.25,
      description: 'Explains open-drain I²C behavior, pull-up physics, voltage rails, and scan NACK symptoms.',
      descriptors: {
        0: 'No coherent technical explanation.',
        1: 'Confuses I²C open-drain signaling with push-pull or ignores electrical evidence.',
        2: 'Mentions pull-ups or bus signals superficially without linking to observed levels.',
        3: 'Explains how stuck-low or floating lines cause address scan failure with minor gaps.',
        4: 'Connects open-drain pull-up/bus contention, supply rail, and timing observations systematically.',
      },
    },
    {
      id: 'solution_correctness',
      name: 'Diagnostic Sequence & Corrective Action',
      weight: 0.25,
      description: 'Proposes a safe, non-destructive step-by-step isolation and fix sequence.',
      descriptors: {
        0: 'No actionable diagnostic steps.',
        1: 'Suggests destructive or blind part swapping before measuring.',
        2: 'Proposes basic checks (re-seat wires) without isolating electrical vs firmware faults.',
        3: 'Provides logical isolation order (rail check, pull-ups, pin mapping, bus recovery) with minor gaps.',
        4: 'Orders safe measurement-first steps, pinpoints the corrective fix, and avoids risky assumptions.',
      },
    },
    {
      id: 'validation_strategy',
      name: 'Validation & Regression Strategy',
      weight: 0.2,
      description: 'Defines concrete verification checks after applying the fix.',
      descriptors: {
        0: 'No validation plan stated.',
        1: 'Assumes the first successful scan proves long-term stability.',
        2: 'Mentions re-running the I²C scan only.',
        3: 'Verifies clean waveform/rise-time or repeated multi-minute reads.',
        4: 'Defines oscilloscope/logic rise-time check, repeated register read test, and bus-recovery verification.',
      },
    },
  ],
  'software-engineer': [
    {
      id: 'fault_identification',
      name: 'Defect & Race-Condition Identification',
      weight: 0.3,
      description: 'Pinpoints the root cause in concurrent webhook/queue state handling.',
      descriptors: {
        0: 'No defect identified.',
        1: 'Blames unrelated syntax or superficial formatting.',
        2: 'Notices duplicate billing/entries without identifying the check-then-act race.',
        3: 'Identifies non-atomic check-then-insert race or missing idempotency key constraint.',
        4: 'Pinpoints both the TOCTOU check-then-write race and retry/timeout re-delivery interaction.',
      },
    },
    {
      id: 'technical_reasoning',
      name: 'Concurrency & State Reasoning',
      weight: 0.25,
      description: 'Traces interleaved worker execution and explains why application-level checks fail.',
      descriptors: {
        0: 'No execution trace reasoning.',
        1: 'Assumes single-threaded execution resolves the issue.',
        2: 'Partially traces concurrent requests.',
        3: 'Explains how overlapping retries pass the initial SELECT check before either commits.',
        4: 'Traces exact interleaving, worker retry behavior, and downstream side-effect ordering.',
      },
    },
    {
      id: 'solution_correctness',
      name: 'Idempotent Fix & Architecture',
      weight: 0.25,
      description: 'Designs an atomic database constraint or transactional idempotency mechanism.',
      descriptors: {
        0: 'No viable fix proposed.',
        1: 'Proposes sleep delays or client-side debouncing only.',
        2: 'Adds an in-memory map that fails across restarts/workers.',
        3: 'Uses unique constraint / transactional upsert on idempotency key.',
        4: 'Combines atomic unique idempotency constraint, state machine guard, and safe outbox/retry handling.',
      },
    },
    {
      id: 'validation_strategy',
      name: 'Concurrency & Regression Testing',
      weight: 0.2,
      description: 'Specifies tests proving duplicate/concurrent deliveries remain safe.',
      descriptors: {
        0: 'No test strategy provided.',
        1: 'Tests only a single happy-path request.',
        2: 'Mentions sequential duplicate request test.',
        3: 'Includes Promise.all parallel duplicate test verifying single side effect.',
        4: 'Covers parallel race tests, partial-failure retry recovery, and state-transition invariants.',
      },
    },
  ],
  'data-analyst': [
    {
      id: 'fault_identification',
      name: 'Anomaly & Instrumentation Audit',
      weight: 0.3,
      description: 'Spots tracking gaps, cohort mix shifts, or broken mobile build telemetry.',
      descriptors: {
        0: 'No anomaly identified.',
        1: 'Claims users suddenly lost interest without checking data integrity.',
        2: 'Notices Week 3 drop without separating Android vs iOS or missing events.',
        3: 'Identifies that Android v4.2 event drop / missing heartbeat drives the aggregate dip.',
        4: 'Separates instrumentation failure on Android v4.2 from stable iOS/Web cohorts and flags sample bias.',
      },
    },
    {
      id: 'technical_reasoning',
      name: 'Cohort & Quantitative Reasoning',
      weight: 0.25,
      description: 'Compares segmented metrics accurately and avoids aggregate Simpson’s paradox errors.',
      descriptors: {
        0: 'No quantitative comparison.',
        1: 'Misreads percentages or aggregates.',
        2: 'References overall drop without comparing cohort segments.',
        3: 'Compares Android vs iOS retention rates and event counts accurately.',
        4: 'Quantifies mix-effect impact, compares active-session vs event telemetry, and notes denominators.',
      },
    },
    {
      id: 'solution_correctness',
      name: 'Analytical Conclusions & Caveats',
      weight: 0.25,
      description: 'States conclusions honestly with explicit uncertainty and limitations.',
      descriptors: {
        0: 'No coherent conclusion.',
        1: 'Recommends major product redesign based on corrupted data.',
        2: 'Suggests checking data without stating current caveats clearly.',
        3: 'Holds product conclusions pending telemetry fix, noting iOS stability.',
        4: 'Clearly separates verified iOS signal from corrupted Android window and communicates limitations.',
      },
    },
    {
      id: 'validation_strategy',
      name: 'Verification Queries & Next Checks',
      weight: 0.2,
      description: 'Proposes concrete SQL/audit checks to confirm the root cause.',
      descriptors: {
        0: 'No follow-up checks.',
        1: 'Asks generally for "more data".',
        2: 'Suggests checking app logs.',
        3: 'Proposes SQL comparing app_version vs session_start/backend API logs.',
        4: 'Specifies exact cross-source reconciliation (client events vs backend auth/API logs by app_version).',
      },
    },
  ],
};

export const TRIAL_SCENARIOS: Record<CareerId, SimulationScenario> = {
  'embedded-systems': {
    id: 'sim-embedded-i2c',
    careerId: 'embedded-systems',
    title: 'I²C Environmental Sensor Bus Bring-Up',
    subtitle: 'Bench diagnostic · Hardware & protocol reasoning',
    estimatedMinutes: 7,
    difficultyLabel: 'Intermediate',
    rubricVersion: 'rubric-emb-v1.0',
    briefing:
      'A student weather-node prototype built on an ESP32 (3.3V logic) previously read a BME280 sensor reliably over I²C. After re-wiring the breadboard enclosure, the firmware I²C address scanner reports "No I²C devices found". Your task is to diagnose what could cause this, rank plausible causes without overclaiming from a single reading, and propose a safe isolation and verification sequence.',
    contextFacts: [
      'MCU: ESP32-WROOM-32 (3.3V GPIO, GPIO21 = SDA, GPIO22 = SCL)',
      'Sensor: BME280 breakout module (3.3V VIN, GND, SCL, SDA)',
      'Previous state: Worked on the bench 2 days ago before moving onto a new breadboard.',
      'Power LED on BME280 breakout is dimly lit; multimeter across VIN–GND reads 3.28V.',
    ],
    observations: [
      { label: 'VCC to GND', value: '3.28 V DC', note: 'Measured at sensor header pins' },
      { label: 'SDA idle voltage', value: '0.18 V', note: 'Measured while firmware loops scan' },
      { label: 'SCL idle voltage', value: '3.27 V', note: 'Measured at GPIO22' },
      { label: 'I²C Scan output', value: '0x00–0x7F: NACK', note: 'Zero devices acknowledged' },
    ],
    artifactTitle: 'Firmware I²C Bus Scan Snippet & Logic Capture Notes',
    artifactBody: `Wire.begin(21, 22);
Wire.setClock(100000);
for (uint8_t addr = 1; addr < 127; addr++) {
  Wire.beginTransmission(addr);
  uint8_t err = Wire.endTransmission(); // Returns 2 (NACK on address) or 4 (bus error)
}
// Observed on scope: SCL shows 100kHz clock bursts, but SDA remains stuck near 0.18V (LOW) during idle and bursts.`,
    hypotheses: [
      {
        id: 'sda-stuck-short-or-slave',
        label: 'SDA line shorted to GND / breadboard rail or held low by stalled slave',
        plausibilityNote: 'Directly consistent with SDA sitting at 0.18V while SCL idles at 3.27V.',
      },
      {
        id: 'missing-pullup-sda',
        label: 'Missing/disconnected SDA pull-up resistor or open jumper to pull-up network',
        plausibilityNote: 'Open-drain SDA cannot rise high if its pull-up path is broken, though 0.18V also suggests active sink or weak leakage.',
      },
      {
        id: 'pin-swap-or-csb',
        label: 'SDA/SCL pin swap or BME280 CSB/SDO floating/pulled low switching interface mode',
        plausibilityNote: 'On BME280, CSB low latches SPI mode and disables I²C until power-cycled.',
      },
      {
        id: 'dead-power-rail',
        label: 'Completely dead 3.3V regulator',
        plausibilityNote: 'Contradicted by 3.28V measured directly at VIN–GND and SCL at 3.27V.',
      },
    ],
    hints: [
      'Notice the asymmetry: SCL idles at 3.27V, whereas SDA sits at 0.18V. In open-drain I²C, both lines must idle HIGH when released.',
      'Ask yourself what keeps SDA low: either something is actively pulling/shorting it down (wiring short, stalled slave mid-byte, or CSB forcing SPI mode), or SDA lacks a pull-up path.',
      'For validation, think beyond a single passing scan: how do you confirm clean rise times and verify no intermittent breadboard fault?',
    ],
    validationChecklist: [
      'Ranked at least 2 plausible hypotheses consistent with SDA=0.18V and SCL=3.27V',
      'Explained open-drain pull-up / bus-stuck mechanics',
      'Proposed non-destructive measurement/isolation sequence before replacing parts',
      'Specified post-fix validation checks beyond a single scan',
    ],
    rubric: STANDARD_RUBRIC_CRITERIA['embedded-systems'],
    promptPlaceholder:
      '1) Rank the most likely faults and why a single scan does not uniquely prove one.\n2) Explain the electrical/I²C reasoning for SDA at 0.18V vs SCL at 3.27V.\n3) Outline your step-by-step diagnostic & corrective sequence.\n4) Define how you will validate the fix.',
    fallbackKeywords: {
      fault_identification: ['sda', 'short', 'pull-up', 'pullup', 'slave', 'csb', 'spi', 'hypothesis', 'rank'],
      technical_reasoning: ['open-drain', 'open drain', 'idle', 'high', 'low', '0.18', '3.27', 'nack', 'bus'],
      solution_correctness: ['disconnect', 'continuity', 'multimeter', 'resistor', 'clock', 'recovery', 'power', 'pin'],
      validation_strategy: ['oscilloscope', 'logic', 'rise', 'repeated', 'soak', 'register', 'chip id', 'verify'],
    },
  },
  'software-engineer': {
    id: 'sim-software-idempotency',
    careerId: 'software-engineer',
    title: 'Duplicate Charge Bug in Async Webhook Worker',
    subtitle: 'Backend trace · Concurrency & state invariants',
    estimatedMinutes: 7,
    difficultyLabel: 'Intermediate',
    rubricVersion: 'rubric-swe-v1.0',
    briefing:
      'A student SaaS billing service uses an HTTP webhook endpoint to provision course credits when a payment provider sends `invoice.paid`. Under normal traffic it behaves correctly, but during a gateway retry burst two identical credits were granted for the same `invoice_id`. Trace the handler below, explain the race condition, design an atomic fix, and define regression tests.',
    contextFacts: [
      'Runtime: Node.js API route backed by PostgreSQL (`credits_ledger` table).',
      'Payment provider guarantees at-least-once webhook delivery and retries if response > 2000ms.',
      '2 worker instances run behind a load balancer.',
    ],
    observations: [
      { label: 'Event 1 arrival', value: '14:02:11.012 UTC', note: 'Worker A starts handleWebhook(evt_901)' },
      { label: 'Event 2 arrival', value: '14:02:11.019 UTC', note: 'Worker B receives retry of evt_901 (7ms later)' },
      { label: 'SELECT existing', value: '0 rows (both)', note: 'Both workers check ledger before either inserts' },
      { label: 'Ledger result', value: '2 credit rows', note: 'credits_ledger lacks UNIQUE(invoice_id)' },
    ],
    artifactTitle: 'Webhook Handler Source & Schema Excerpt',
    artifactBody: `async function handleInvoicePaid(event: { id: string; invoiceId: string; userId: string; amount: number }) {
  const existing = await db.query(
    'SELECT id FROM credits_ledger WHERE invoice_id = $1',
    [event.invoiceId]
  );
  if (existing.rows.length > 0) return { status: 'already_processed' };

  await provisionUserCredits(event.userId, event.amount); // takes ~120ms
  await db.query(
    'INSERT INTO credits_ledger (invoice_id, user_id, amount) VALUES ($1, $2, $3)',
    [event.invoiceId, event.userId, event.amount]
  );
  return { status: 'ok' };
}`,
    hypotheses: [
      {
        id: 'toctou-race',
        label: 'Time-of-check to time-of-use (TOCTOU) race between SELECT and INSERT across workers',
        plausibilityNote: 'Directly explains why both Worker A and Worker B saw 0 rows within 7ms.',
      },
      {
        id: 'missing-unique-constraint',
        label: 'Missing database UNIQUE constraint / atomic idempotency gate + side-effect before commit',
        plausibilityNote: 'Provisioning runs before ledger lock, so concurrent workers both execute side effects.',
      },
      {
        id: 'slow-ack-retry',
        label: 'Provider retry triggered by slow processing combined with non-idempotent handler',
        plausibilityNote: 'At-least-once delivery is normal; the bug is lack of idempotency enforcement.',
      },
      {
        id: 'browser-double-click',
        label: 'User double-clicked checkout button in browser',
        plausibilityNote: 'Does not explain identical `evt_901` / `invoice_id` webhook retries.',
      },
    ],
    hints: [
      'Look at the 120ms gap between the SELECT check and the INSERT statement across two separate workers.',
      'In-memory locks (like a JS Set) only protect one Node process. What shared source of truth enforces atomicity across both workers?',
      'Think about ordering: should `provisionUserCredits` happen before acquiring the unique idempotency lock, or inside/after a transactional state claim?',
    ],
    validationChecklist: [
      'Identified the TOCTOU check-then-act race across concurrent workers',
      'Explained why in-memory checks fail across multiple instances',
      'Proposed atomic DB unique constraint / transactional idempotency claim',
      'Defined parallel concurrency tests to verify only 1 credit is provisioned',
    ],
    rubric: STANDARD_RUBRIC_CRITERIA['software-engineer'],
    promptPlaceholder:
      '1) Explain the root cause and trace how Worker A & B interleave.\n2) Design an atomic, multi-worker-safe fix (schema + handler order).\n3) Explain how you handle partial failure if provisioning fails.\n4) Describe your automated test plan.',
    fallbackKeywords: {
      fault_identification: ['race', 'toctou', 'duplicate', 'idempoten', 'concurrent', 'missing unique'],
      technical_reasoning: ['select', 'insert', '120ms', 'worker', 'interleav', '7ms', 'before commit'],
      solution_correctness: ['unique', 'constraint', 'transaction', 'on conflict', 'upsert', 'outbox', 'lock'],
      validation_strategy: ['parallel', 'promise.all', 'concurrency test', 'integration', 'assert', 'rollback'],
    },
  },
  'data-analyst': {
    id: 'sim-data-retention',
    careerId: 'data-analyst',
    title: 'Sudden Week-3 Retention Drop Investigation',
    subtitle: 'Product analytics · Instrumentation & confounder audit',
    estimatedMinutes: 7,
    difficultyLabel: 'Intermediate',
    rubricVersion: 'rubric-data-v1.0',
    briefing:
      'A learning app team noticed overall Day-7 retention dropped from 41% to 24% in Week 3 after a product update. Leadership is ready to roll back the new onboarding UI. Before recommending a rollback, inspect the cohort breakdown below, diagnose what is actually happening, explain limitations/confounders, and propose validation checks.',
    contextFacts: [
      'Metric definition: Day-7 retention = users firing `lesson_completed` event on Day 7 / users firing `signup_completed` on Day 0.',
      'Week 3 changes: (1) New onboarding checklist shipped to all platforms; (2) Android app v4.2 released on Monday of Week 3.',
      'Backend database shows total daily lesson API completions stayed flat across Week 2 and Week 3.',
    ],
    observations: [
      { label: 'Overall D7 Retention', value: '41% → 24%', note: 'Week 2 vs Week 3 aggregate' },
      { label: 'iOS D7 Retention', value: '42% → 43%', note: 'n = 1,420 signups (stable)' },
      { label: 'Android v4.1 D7', value: '40% → 39%', note: 'n = 610 signups (stable)' },
      { label: 'Android v4.2 D7', value: '0.4%', note: 'n = 1,890 signups; backend API shows 38% active' },
    ],
    artifactTitle: 'Weekly Cohort Breakdown & Event Telemetry Table',
    artifactBody: `cohort_week | platform    | app_ver | signups | client_lesson_events_d7 | backend_api_active_d7 | reported_d7
W2          | iOS         | 4.1     | 1,380   | 580                     | 585                   | 42.0%
W2          | Android     | 4.1     | 2,100   | 840                     | 846                   | 40.0%
W3          | iOS         | 4.2     | 1,420   | 611                     | 614                   | 43.0%
W3          | Android     | 4.1     | 610     | 238                     | 240                   | 39.0%
W3          | Android     | 4.2     | 1,890   | 8                       | 718                   | 0.4%`,
    hypotheses: [
      {
        id: 'android-telemetry-bug',
        label: 'Client analytics SDK / `lesson_completed` tracking broken in Android v4.2',
        plausibilityNote: 'Backend API shows 718/1,890 (38.0%) active on Day 7 while client telemetry captured only 8 events.',
      },
      {
        id: 'mix-shift-distortion',
        label: 'Aggregate metric distorted by large Android v4.2 cohort share masking steady iOS/v4.1 behavior',
        plausibilityNote: 'Simpson’s-style aggregation hides that real product retention remained ~38–43%.',
      },
      {
        id: 'onboarding-ui-failure',
        label: 'New onboarding UI caused massive user churn across all platforms',
        plausibilityNote: 'Contradicted by iOS v4.2 improving (42% → 43%) and backend API activity holding near 38%.',
      },
    ],
    hints: [
      'Compare `client_lesson_events_d7` against `backend_api_active_d7` specifically for Android v4.2 in Week 3.',
      'If iOS v4.2 retention is 43% and backend Android v4.2 activity is 718/1890 (38%), should you recommend rolling back the onboarding UI?',
      'Note limitations: we see backend API activity, which is a strong proxy, but does backend API active equal completed lesson? State that caveat.',
    ],
    validationChecklist: [
      'Separated instrumentation bug (Android v4.2) from true product retention',
      'Compared client event count (8) vs backend API active users (718 / 38%)',
      'Recommended against premature UI rollback while noting remaining uncertainty',
      'Proposed SQL / schema verification checks for Android v4.2 telemetry',
    ],
    rubric: STANDARD_RUBRIC_CRITERIA['data-analyst'],
    promptPlaceholder:
      '1) What explains the 41% -> 24% drop? Cite the exact cohort numbers.\n2) Why would rolling back the onboarding UI be the wrong first action?\n3) What limitations or confounders remain in the backend proxy metric?\n4) Write the follow-up verification SQL/checks you would run.',
    fallbackKeywords: {
      fault_identification: ['android', '4.2', 'tracking', 'telemetry', 'instrumentation', 'event', 'bug'],
      technical_reasoning: ['718', '38%', 'ios', '43%', '4.1', 'aggregate', 'mix', 'denominator'],
      solution_correctness: ['do not roll back', 'avoid rollback', 'limitation', 'proxy', 'uncertainty', 'caveat'],
      validation_strategy: ['sql', 'group by', 'app_ver', 'compare', 'backend', 'schema', 'join'],
    },
  },
};

export function getSimulationById(simulationId: string): SimulationScenario | undefined {
  return Object.values(TRIAL_SCENARIOS).find((s) => s.id === simulationId || s.careerId === simulationId);
}
