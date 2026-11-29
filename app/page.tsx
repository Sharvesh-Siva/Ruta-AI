'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useWorkspace } from '@/components/providers/WorkspaceProvider';
import { CAREERS } from '@/lib/data/careers';
import { ScenarioDiagram } from '@/components/simulation/ScenarioDiagram';
import { CareerId } from '@/lib/types/domain';

interface HeroWorkbenchConfig {
  careerId: CareerId;
  code: string;
  disciplineLabel: string;
  scenarioTitle: string;
  anomalyHeadline: string;
  telemetryLine: string;
  artifactCaption: string;
  rubricPreview: {
    criterion: string;
    weight: string;
    targetSignal: string;
  }[];
  projectCounterpart: string;
}

const WORKBENCH_TRACKS: HeroWorkbenchConfig[] = [
  {
    careerId: 'embedded-systems',
    code: '01',
    disciplineLabel: 'Embedded Systems Engineering',
    scenarioTitle: 'I²C Sensor Bus Lockup & Voltage Rail Diagnosis',
    anomalyHeadline: 'VIN holds at 3.28 V DC, SCL idles at 3.27 V, but SDA is clamped at 0.18 V and every address scan returns NACK.',
    telemetryLine: 'ESP32-WROOM-32 · BME280 (0x76/0x77) · 100 kHz Standard Mode · 3.3V Logic',
    artifactCaption: 'Fig 1.1 — Live Bench Schematic & Open-Drain Bus Capture',
    rubricPreview: [
      {
        criterion: 'Fault Identification & Ranked Hypotheses',
        weight: '30%',
        targetSignal: 'Ranks missing pull-up vs slave contention vs pin swap without blind guessing',
      },
      {
        criterion: 'Open-Drain & Bus-Level Reasoning',
        weight: '25%',
        targetSignal: 'Connects 0.18 V stuck-low SDA reading directly to pull-up physics and NACK behavior',
      },
      {
        criterion: 'Non-Destructive Isolation Sequence',
        weight: '25%',
        targetSignal: 'Orders power-off continuity and rail checks before re-soldering or swapping parts',
      },
      {
        criterion: 'Validation & 9-Clock Bus Recovery',
        weight: '20%',
        targetSignal: 'Specifies SCL clock-pulse recovery and multi-minute register read verification',
      },
    ],
    projectCounterpart: '$0 / 14-Day ESP32 Sensor Diagnostic & Telemetry Harness',
  },
  {
    careerId: 'software-engineer',
    code: '02',
    disciplineLabel: 'Software Systems Engineering',
    scenarioTitle: 'Concurrent Webhook TOCTOU Race & Idempotency Guard',
    anomalyHeadline: 'Two queue workers process invoice_id inv_4821 7 ms apart; both pass SELECT == 0 and double-credit the ledger.',
    telemetryLine: 'Node.js / TypeScript Worker Pool · PostgreSQL Read-Committed · At-Least-Once Webhook Delivery',
    artifactCaption: 'Fig 1.2 — Concurrent Worker Execution & Race Window Trace',
    rubricPreview: [
      {
        criterion: 'Race-Window & TOCTOU Isolation',
        weight: '30%',
        targetSignal: 'Pinpoints the 120 ms unprotected gap between non-locking SELECT and INSERT',
      },
      {
        criterion: 'Concurrency & Transaction Semantics',
        weight: '25%',
        targetSignal: 'Explains why application-level memory locks fail across distributed worker instances',
      },
      {
        criterion: 'Idempotent Schema & Upsert Fix',
        weight: '25%',
        targetSignal: 'Enforces unique idempotency constraint with atomic INSERT ... ON CONFLICT handling',
      },
      {
        criterion: 'Parallel Race Regression Suite',
        weight: '20%',
        targetSignal: 'Verifies single ledger mutation under Promise.all concurrent duplicate payloads',
      },
    ],
    projectCounterpart: 'Idempotent Webhook Ledger & Retry Recovery Service',
  },
  {
    careerId: 'data-analyst',
    code: '03',
    disciplineLabel: 'Product & Cohort Data Analysis',
    scenarioTitle: 'Week-3 Retention Collapse vs Android v4.2 Telemetry Drop',
    anomalyHeadline: 'Aggregate Day-7 retention drops from 41.2% to 21.8%, but backend API activity on Android v4.2 holds steady at 38.0%.',
    telemetryLine: '3,920 Cohort Users · Client Event Pipeline vs Server Auth Logs · Mix-Shift Audit',
    artifactCaption: 'Fig 1.3 — Segmented Client Telemetry vs Backend Activity Divergence',
    rubricPreview: [
      {
        criterion: 'Instrumentation vs Behavior Audit',
        weight: '30%',
        targetSignal: 'Separates Android v4.2 client event dropout (0.4%) from stable iOS and backend activity',
      },
      {
        criterion: 'Segmented Cohort & Mix-Shift Math',
        weight: '25%',
        targetSignal: 'Avoids Simpson’s paradox by comparing platform-version denominators explicitly',
      },
      {
        criterion: 'Decision Framing & Caveats',
        weight: '25%',
        targetSignal: 'Halts premature product rollback while bounding confidence on corrupted client window',
      },
      {
        criterion: 'Cross-Source SQL Reconciliation',
        weight: '20%',
        targetSignal: 'Writes verification query joining server session_start logs against client app_version',
      },
    ],
    projectCounterpart: 'Cohort Instrumentation Audit & Reconciliation Dossier',
  },
];

const LOOP_STAGES = [
  {
    index: '01',
    stage: 'Experience & Measure',
    title: 'Solve a 5–8 minute technical diagnostic instead of answering a personality survey',
    mechanism:
      'Every track begins inside a live technical artifact—an electrical schematic, a concurrent execution trace, or a corrupted cohort table. You formulate hypotheses and defend your diagnostic sequence.',
    output:
      'Weighted rubric evaluation (0–4 per criterion) computed deterministically in application code, preserving every historical attempt.',
    routeLabel: 'Inspect Simulation Lab',
    routeHref: '/lab/sim-embedded-i2c',
  },
  {
    index: '02',
    stage: 'Diagnose & Prioritise',
    title: 'Separate self-reported claims from assessed evidence and rank highest-leverage gaps',
    mechanism:
      'Ruta AI never blends what you claim on a form with what you proved under assessment. Every skill node tracks provenance across self-reported, assessed, applied, and external verification.',
    output:
      'Priority score P_i = 0.40G + 0.30R + 0.20D + 0.10C ranks your next skill target and triggers reassessment when confidence is low.',
    routeLabel: 'Explore Skill Intelligence',
    routeHref: '/skills',
  },
  {
    index: '03',
    stage: 'Build & Prove',
    title: 'Compile a project constrained to your exact budget, weekly hours, and available gear',
    mechanism:
      'Whether you have $0 and a browser simulator or an ESP32 on your desk, Project Studio adapts milestones and safety guardrails to your constraints and evaluates real task deliverables.',
    output:
      'Provenance-linked Career Passport and pasted Job Description Matcher showing demonstrated evidence versus remaining gaps.',
    routeLabel: 'Open Career Passport',
    routeHref: '/passport',
  },
];

export default function WelcomePage() {
  const router = useRouter();
  const { state, mode, enterDemoMode } = useWorkspace();
  const [selectedCareerId, setSelectedCareerId] = useState<CareerId>('embedded-systems');
  const [activeLoopIndex, setActiveLoopIndex] = useState<number>(0);

  const activeWorkbench =
    WORKBENCH_TRACKS.find((t) => t.careerId === selectedCareerId) ?? WORKBENCH_TRACKS[0];
  const activeCareerDef = CAREERS[selectedCareerId];

  const handleLaunchDemo = () => {
    enterDemoMode();
    router.push('/journey');
  };

  return (
    <div className="bg-[#F7F3FF] text-[#302044]">
      {/* SECTION 1: ASYMMETRIC EDITORIAL HERO + LIVE DIAGNOSTIC WORKBENCH */}
      <section className="technical-blueprint-grid bg-[#4B238B] text-white border-b border-white/16">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 pt-10 pb-16 lg:pt-16 lg:pb-24">
          {/* Top Editorial Issue Masthead Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-10 border-b border-white/16 text-xs text-[#E4D7FF]">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono-tabular font-semibold text-[#EDE4FF]">
                ISSUE 01 · CAREER DISCOVERY &amp; COMPETENCY SYSTEM
              </span>
              <span aria-hidden="true">·</span>
              <span>Find your direction. Prove your potential.</span>
            </div>
            <div className="font-mono-tabular text-[#E4D7FF]/85">
              3 Deep Tracks · 18 Prerequisite-Mapped Skills · Deterministic Rubric Engine
            </div>
          </div>

          {/* 12-Column Hero Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left 6 Columns: Editorial Manifesto & Primary Entry Points */}
            <div className="lg:col-span-6 flex flex-col justify-between space-y-10">
              <div className="space-y-6">
                <p className="text-xs font-semibold tracking-wide text-[#EDE4FF]">
                  Don&apos;t just plan your career. Experience it.
                </p>

                <h1 className="text-4xl sm:text-5xl xl:text-[3.65rem] font-bold leading-[1.05] tracking-tight text-white text-balance">
                  Don&apos;t choose a career you haven&apos;t{' '}
                  <span className="font-serif-editorial italic font-semibold text-[#EDE4FF]">
                    experienced.
                  </span>
                </h1>

                <p className="text-base sm:text-lg text-[#E4D7FF] max-w-xl leading-relaxed">
                  Most students pick a major or career path from generic descriptions, only to discover months later what the actual work demands. Ruta AI drops you into realistic 5–8 minute technical challenges, diagnoses your skill gaps with transparent rubrics, and adapts projects to your real budget and hours.
                </p>
              </div>

              {/* Primary & Secondary Action Architecture */}
              <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-4">
                  <Link
                    href={state.profile?.onboardingComplete ? '/journey' : '/onboarding'}
                    className="inline-flex items-center gap-3 px-7 py-4 bg-white text-[#302044] text-sm font-semibold hover:bg-[#EDE4FF] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>
                      {state.profile?.onboardingComplete
                        ? 'Continue Your Journey'
                        : 'Begin Your Career Diagnostic'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <button
                    type="button"
                    onClick={handleLaunchDemo}
                    className="inline-flex items-center gap-2.5 px-6 py-4 border border-white/30 bg-[#673AB7]/60 text-white text-sm font-semibold hover:bg-[#673AB7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>
                      {mode === 'demo'
                        ? 'Enter Active Demo Workspace'
                        : 'Inspect Seeded Demo Workspace'}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-[#EDE4FF]" />
                  </button>
                </div>

                {/* Unboxed Typographic Ledger Strip */}
                <div className="pt-6 border-t border-white/16 grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div>
                    <div className="font-mono-tabular text-xs font-semibold text-[#EDE4FF]">
                      01 · Zero Login Wall
                    </div>
                    <p className="text-xs text-[#E4D7FF]/85 mt-1 leading-relaxed">
                      Run any career trial or simulation immediately in your browser before creating an account.
                    </p>
                  </div>
                  <div>
                    <div className="font-mono-tabular text-xs font-semibold text-[#EDE4FF]">
                      02 · Provenance Ledger
                    </div>
                    <p className="text-xs text-[#E4D7FF]/85 mt-1 leading-relaxed">
                      Self-reported ratings never masquerade as assessed simulation or project proof.
                    </p>
                  </div>
                  <div>
                    <div className="font-mono-tabular text-xs font-semibold text-[#EDE4FF]">
                      03 · $0 Constraint Ready
                    </div>
                    <p className="text-xs text-[#E4D7FF]/85 mt-1 leading-relaxed">
                      Every hardware and software project adapts to zero-budget browser toolchains.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right 6 Columns: Interactive Technical Diagnostic Workbench */}
            <div className="lg:col-span-6 bg-[#24143D] text-white border border-white/16 flex flex-col justify-between">
              {/* Workbench Header & Discipline Switcher */}
              <div className="border-b border-white/16 p-5 sm:p-6 space-y-4 bg-[#311B52]/70">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono-tabular text-[#EDE4FF] font-medium">
                    LIVE CHALLENGE PREVIEW · INTERACTIVE WORKBENCH
                  </span>
                  <span className="font-mono-tabular text-[#E4D7FF]/75">
                    5–8 MIN DIAGNOSTIC
                  </span>
                </div>

                {/* Interactive Segmented Discipline Selector */}
                <div
                  role="tablist"
                  aria-label="Preview career track challenge"
                  className="grid grid-cols-3 gap-1.5 p-1 bg-[#170C29] border border-white/16"
                >
                  {WORKBENCH_TRACKS.map((track) => {
                    const active = track.careerId === selectedCareerId;
                    const mobileLabel =
                      track.careerId === 'embedded-systems'
                        ? 'Embedded'
                        : track.careerId === 'software-engineer'
                          ? 'Software'
                          : 'Data';
                    return (
                      <button
                        key={track.careerId}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedCareerId(track.careerId)}
                        className={`px-2.5 sm:px-3 py-2 text-xs font-semibold text-left transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#EDE4FF] text-[#302044]'
                            : 'text-[#E4D7FF]/80 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        <span className="font-mono-tabular mr-1 opacity-75">
                          {track.code}.
                        </span>
                        <span className="sm:hidden">{mobileLabel}</span>
                        <span className="hidden sm:inline">
                          {CAREERS[track.careerId].shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Workbench Stage Body */}
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeWorkbench.careerId}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.14 }}
                  className="p-5 sm:p-6 space-y-5 flex-1 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="text-xs font-mono-tabular text-[#E4D7FF]/75">
                      {activeWorkbench.telemetryLine}
                    </div>
                    <h2 className="text-lg sm:text-xl font-bold text-white leading-snug">
                      {activeWorkbench.scenarioTitle}
                    </h2>
                    <p className="text-xs sm:text-sm text-[#E8B56A] leading-relaxed">
                      Observed Anomaly: {activeWorkbench.anomalyHeadline}
                    </p>
                  </div>

                  {/* Interactive Technical Schematic / Trace Diagram */}
                  <div className="space-y-1.5">
                    <ScenarioDiagram careerId={activeWorkbench.careerId} />
                    <p className="text-[11px] font-mono-tabular text-[#E4D7FF]/65">
                      {activeWorkbench.artifactCaption}
                    </p>
                  </div>

                  {/* Predefined Rubric Criteria Preview Table */}
                  <div className="border-t border-white/16 pt-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white/95">
                        What This Trial Measures (Predefined Rubric)
                      </span>
                      <span className="font-mono-tabular text-[#EDE4FF]">
                        Weighted 0–100 Score
                      </span>
                    </div>

                    <div className="divide-y divide-white/12 border-t border-b border-white/12 text-xs">
                      {activeWorkbench.rubricPreview.map((row) => (
                        <div
                          key={row.criterion}
                          className="py-2 flex items-start justify-between gap-4"
                        >
                          <div className="space-y-0.5">
                            <div className="font-medium text-white/95">
                              {row.criterion}
                            </div>
                            <div className="text-[#E4D7FF]/75 text-[11px]">
                              {row.targetSignal}
                            </div>
                          </div>
                          <span className="font-mono-tabular text-[#EDE4FF] font-semibold shrink-0">
                            {row.weight}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Workbench Action Footer */}
              <div className="border-t border-white/16 px-5 sm:px-6 py-4 bg-[#170C29] flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs text-[#E4D7FF]/80">
                  <span>Direct Entry · </span>
                  <span className="text-white font-medium">
                    {activeCareerDef.name} Trial
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <Link
                    href={`/lab/${activeCareerDef.simulationId}`}
                    className="text-xs font-mono-tabular text-[#E4D7FF] hover:text-white underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Full Simulation Lab
                  </Link>
                  <Link
                    href={`/crossroads/${activeCareerDef.trialId}`}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-[#EDE4FF] text-[#302044] text-xs font-bold hover:bg-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Launch This 5-Min Trial</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: THE RUTA READINESS LOOP — INTERACTIVE ARCHITECTURAL BLUEPRINT */}
      <section className="border-b border-[#302044]/15 bg-white">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-16 lg:py-24 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end border-b border-[#302044]/12 pb-8">
            <div className="lg:col-span-7 space-y-3">
              <p className="font-mono-tabular text-xs font-semibold text-[#673AB7]">
                SYSTEM ARCHITECTURE · CLOSED-LOOP COMPETENCY ENGINE
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#302044] text-balance">
                How Ruta turns a 5-minute diagnostic into{' '}
                <span className="font-serif-editorial italic font-semibold text-[#673AB7]">
                  verifiable career readiness.
                </span>
              </h2>
            </div>
            <p className="lg:col-span-5 text-sm text-[#302044]/75 leading-relaxed">
              Every action in Ruta AI feeds a deterministic evidence ledger. AI assists with structured qualitative feedback, while application logic owns your scores, skill gap priority, and roadmap progression.
            </p>
          </div>

          {/* 3-Chapter Interactive Editorial Ledger */}
          <div className="grid grid-cols-1 lg:grid-cols-12 border border-[#302044]/15 bg-[#F7F3FF]">
            {/* Left 5 Columns: Chapter Selector Rail */}
            <div className="lg:col-span-5 divide-y divide-[#302044]/15 border-b lg:border-b-0 lg:border-r border-[#302044]/15">
              {LOOP_STAGES.map((item, idx) => {
                const active = activeLoopIndex === idx;
                return (
                  <button
                    key={item.index}
                    type="button"
                    onClick={() => setActiveLoopIndex(idx)}
                    className={`w-full text-left p-6 sm:p-8 transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                      active
                        ? 'bg-[#4B238B] text-white'
                        : 'bg-[#F7F3FF] text-[#302044] hover:bg-[#EDE4FF]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-mono-tabular">
                      <span className={active ? 'text-[#EDE4FF]' : 'text-[#673AB7]'}>
                        PHASE {item.index} · {item.stage.toUpperCase()}
                      </span>
                      <span>{active ? 'Selected' : 'Inspect →'}</span>
                    </div>
                    <h3 className="text-lg font-bold leading-snug">
                      {item.title}
                    </h3>
                  </button>
                );
              })}
            </div>

            {/* Right 7 Columns: Active Chapter Specification & Formula Proof */}
            <div className="lg:col-span-7 p-7 sm:p-10 lg:p-12 bg-white flex flex-col justify-between space-y-8">
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#302044]/12 pb-4">
                  <span className="font-mono-tabular text-xs font-semibold text-[#673AB7]">
                    PHASE {LOOP_STAGES[activeLoopIndex].index} SPECIFICATION
                  </span>
                  <span className="font-mono-tabular text-xs text-[#302044]/60">
                    Experience → Measure → Diagnose → Prioritise → Build → Retest
                  </span>
                </div>

                <h3 className="font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#302044] leading-snug">
                  {LOOP_STAGES[activeLoopIndex].title}
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                  <div className="space-y-2">
                    <div className="text-xs font-mono-tabular font-semibold text-[#302044]/60">
                      HOW IT OPERATES
                    </div>
                    <p className="text-sm text-[#302044]/85 leading-relaxed">
                      {LOOP_STAGES[activeLoopIndex].mechanism}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <div className="text-xs font-mono-tabular font-semibold text-[#673AB7]">
                      DETERMINISTIC ARTIFACT PRODUCED
                    </div>
                    <p className="text-sm text-[#302044]/85 leading-relaxed">
                      {LOOP_STAGES[activeLoopIndex].output}
                    </p>
                  </div>
                </div>
              </div>

              {/* Mathematical & Architectural Transparency Bar */}
              <div className="border-t border-[#302044]/12 pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-mono-tabular text-[#302044]/65">
                    {activeLoopIndex === 0 &&
                      'Formula: Weighted Score = Σ((criterion_score_0_to_4 / 4) × criterion_weight) × 100'}
                    {activeLoopIndex === 1 &&
                      'Formula: Priority P_i = 0.40(Gap) + 0.30(RoleWeight) + 0.20(DownstreamUnlock) + 0.10(LowConfidence)'}
                    {activeLoopIndex === 2 &&
                      'Progression Bands: <40 Foundational · 40–59 Guided · 60–79 Applied · 80–100 Advanced'}
                  </div>
                </div>

                <Link
                  href={LOOP_STAGES[activeLoopIndex].routeHref}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#673AB7] text-white text-xs font-semibold hover:bg-[#4B238B] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{LOOP_STAGES[activeLoopIndex].routeLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: THREE DEEPLY DESIGNED CAREER DOSSIERS (EDITORIAL INDEX) */}
      <section className="border-b border-[#302044]/15 bg-[#F7F3FF]">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-16 lg:py-24 space-y-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#302044]/15 pb-8">
            <div className="space-y-2 max-w-2xl">
              <p className="font-mono-tabular text-xs font-semibold text-[#673AB7]">
                CURATED DISCIPLINE INDEX · DEPTH OVER SUPERFICIAL BREADTH
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#302044]">
                Three Engineering &amp; Analytics Tracks, Built End-to-End
              </h2>
            </div>
            <Link
              href="/crossroads"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#673AB7] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              <span>Compare All Tracks in Career Crossroads</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Architectural Editorial Rows instead of 3 generic cards */}
          <div className="divide-y divide-[#302044]/15 border-t border-b border-[#302044]/15">
            {WORKBENCH_TRACKS.map((track) => {
              const career = CAREERS[track.careerId];
              return (
                <article
                  key={track.careerId}
                  className="py-10 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
                >
                  {/* Column 1–3: Editorial Number & Track Identity */}
                  <div className="lg:col-span-3 space-y-2">
                    <div className="font-mono-tabular text-xs font-semibold text-[#673AB7]">
                      TRACK {track.code} · {career.shortLabel.toUpperCase()}
                    </div>
                    <h3 className="font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#302044]">
                      {career.name}
                    </h3>
                    <p className="text-xs text-[#302044]/70 leading-relaxed pt-1">
                      {career.tagline}
                    </p>
                  </div>

                  {/* Column 4–8: Concrete Diagnostic & Project Breakdown */}
                  <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <div className="text-xs font-mono-tabular font-semibold text-[#302044]/60">
                        DIAGNOSTIC SCENARIO
                      </div>
                      <p className="text-sm font-semibold text-[#302044]">
                        {track.scenarioTitle}
                      </p>
                      <p className="text-xs text-[#302044]/75 leading-relaxed">
                        {career.summary}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="text-xs font-mono-tabular font-semibold text-[#302044]/60">
                        SIGNALS MEASURED &amp; PROJECT STUDIO
                      </div>
                      <ul className="space-y-1 text-xs text-[#302044]/80">
                        {career.signalsMeasured.map((sig) => (
                          <li key={sig}>· {sig}</li>
                        ))}
                      </ul>
                      <p className="text-xs font-mono-tabular text-[#673AB7] pt-1">
                        Studio Build: {track.projectCounterpart}
                      </p>
                    </div>
                  </div>

                  {/* Column 9–12: Direct Action Entry Points */}
                  <div className="lg:col-span-3 flex flex-col sm:flex-row lg:flex-col items-stretch justify-end gap-3">
                    <Link
                      href={`/crossroads/${career.trialId}`}
                      className="inline-flex items-center justify-between px-5 py-3.5 bg-[#673AB7] text-white text-xs font-semibold hover:bg-[#4B238B] transition-colors whitespace-nowrap"
                    >
                      <span>Start 5–8 Min Career Trial</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      href={`/lab/${career.simulationId}`}
                      className="inline-flex items-center justify-between px-5 py-3 border border-[#302044]/25 bg-white text-[#302044] text-xs font-semibold hover:border-[#673AB7] transition-colors whitespace-nowrap"
                    >
                      <span>Open Technical Lab Directly</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#673AB7]" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4: PROVENANCE & HONESTY MANIFESTO FOOTER CTA */}
      <section className="bg-[#4B238B] text-white">
        <div className="max-w-[1440px] mx-auto px-5 sm:px-8 lg:px-12 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-8 space-y-4">
            <p className="font-mono-tabular text-xs font-semibold text-[#EDE4FF]">
              EVIDENCE PROVENANCE CONTRACT · NO FABRICATED CREDENTIALS
            </p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white text-balance">
              Ready to replace guesswork with{' '}
              <span className="font-serif-editorial italic font-normal text-[#EDE4FF]">
                demonstrated engineering &amp; analytical evidence?
              </span>
            </h2>
            <p className="text-sm text-[#E4D7FF] max-w-2xl leading-relaxed">
              Configure your weekly hours, budget tier ($0 supported), and available equipment in 60 seconds—or jump straight into a career trial to see how you reason under realistic constraints.
            </p>
          </div>

          <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3.5 justify-end">
            <Link
              href="/onboarding"
              className="inline-flex items-center justify-between px-6 py-4 bg-white text-[#302044] text-sm font-bold hover:bg-[#EDE4FF] transition-colors whitespace-nowrap"
            >
              <span>Configure Constraints &amp; Start</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/crossroads"
              className="inline-flex items-center justify-between px-6 py-4 border border-white/25 text-white text-sm font-semibold hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              <span>Explore Career Crossroads First</span>
              <ArrowUpRight className="w-4 h-4 text-[#EDE4FF]" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
