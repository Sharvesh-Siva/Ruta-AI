import { CareerId } from '@/lib/types/domain';

export interface CareerDefinition {
  id: CareerId;
  name: string;
  shortLabel: string;
  tagline: string;
  summary: string;
  typicalWork: string;
  signalsMeasured: string[];
  recommendedEquipment: string[];
  accentSurfaceClass: string;
  simulationId: string;
  trialId: string;
}

export const CAREERS: Record<CareerId, CareerDefinition> = {
  'embedded-systems': {
    id: 'embedded-systems',
    name: 'Embedded Systems Engineer',
    shortLabel: 'Embedded Systems',
    tagline: 'Hardware bring-up, bus diagnostics, and deterministic firmware.',
    summary:
      'Diagnose real electrical and timing faults between microcontrollers, sensors, and communication buses using structured hypotheses and oscilloscope/logic evidence.',
    typicalWork:
      'Bringing up I²C/SPI peripherals, isolating pull-up or power-rail faults, writing interrupt-safe firmware, and verifying sensor telemetry under constraints.',
    signalsMeasured: [
      'Root-cause hypothesis ranking',
      'Bus-level electrical & protocol reasoning',
      'Safe diagnostic sequencing',
      'Verification & regression testing strategy',
    ],
    recommendedEquipment: ['ESP32 / Arduino / Pico', 'USB Logic Analyzer (or Simulation)', 'Multimeter'],
    accentSurfaceClass: 'border-[#14B8A6]/40 bg-[#D8F3EA]/50',
    simulationId: 'sim-embedded-i2c',
    trialId: 'embedded-systems',
  },
  'software-engineer': {
    id: 'software-engineer',
    name: 'Software Engineer',
    shortLabel: 'Software Engineering',
    tagline: 'State integrity, failure-resilient APIs, and systematic debugging.',
    summary:
      'Trace subtle concurrency and idempotency bugs across asynchronous request pipelines, design deterministic fixes, and specify boundary tests.',
    typicalWork:
      'Debugging race conditions, hardening webhook/queue handlers, designing state transitions, and writing automated regression suites.',
    signalsMeasured: [
      'Execution trace & defect isolation',
      'Concurrency & idempotency reasoning',
      'Defensive architecture design',
      'Edge-case & test coverage planning',
    ],
    recommendedEquipment: ['Laptop / Browser IDE', 'Node.js / TypeScript Runtime'],
    accentSurfaceClass: 'border-[#243449]/30 bg-[#FFFFFF]',
    simulationId: 'sim-software-idempotency',
    trialId: 'software-engineer',
  },
  'data-analyst': {
    id: 'data-analyst',
    name: 'Data Analyst',
    shortLabel: 'Data Analysis',
    tagline: 'Data quality auditing, cohort slicing, and honest uncertainty.',
    summary:
      'Inspect raw cohort tables for silent tracking bias, separate genuine retention shifts from instrumentation artifacts, and communicate limitations clearly.',
    typicalWork:
      'Auditing event schemas, writing analytical SQL/cohort breakdowns, checking sample bias, and framing decision-ready recommendations with caveats.',
    signalsMeasured: [
      'Anomaly & bias identification',
      'Quantitative cohort comparison',
      'Causal humility & limitation framing',
      'Actionable validation queries',
    ],
    recommendedEquipment: ['Laptop / Browser Spreadsheet or SQL Sandbox'],
    accentSurfaceClass: 'border-[#E8B56A]/50 bg-[#FFFFFF]',
    simulationId: 'sim-data-retention',
    trialId: 'data-analyst',
  },
};

export const CAREER_LIST: CareerDefinition[] = [
  CAREERS['embedded-systems'],
  CAREERS['software-engineer'],
  CAREERS['data-analyst'],
];

export const EQUIPMENT_OPTIONS = [
  'Laptop / Desktop Computer',
  'ESP32 Microcontroller',
  'Arduino / RP2040',
  'Multimeter',
  'Breadboard & Jumper Wires',
  'I2C Temperature/IMU Sensor',
  'Logic Analyzer',
  'Browser-Only (No Hardware Yet)',
];

export const INTEREST_OPTIONS = [
  'Hardware & Electronics',
  'Firmware & Low-Level C/C++',
  'Backend APIs & Distributed State',
  'Frontend & Product Systems',
  'Data Quality & Experimentation',
  'Telemetry & Diagnostics',
];
