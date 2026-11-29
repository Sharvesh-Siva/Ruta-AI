import { describe, expect, it } from 'vitest';
import {
  calculateDeterministicWeightedScore,
  runDeterministicFallbackEvaluation,
  validateAndNormalizeEvaluation,
} from '@/lib/engines/rubric-engine';
import {
  computeSkillSnapshotFromEvidence,
  deriveSkillStatus,
} from '@/lib/engines/evidence-engine';
import { computeSkillPriorities } from '@/lib/engines/prioritisation-engine';
import { generateAdaptedRoadmap, selectDifficultyBand } from '@/lib/engines/roadmap-engine';
import {
  applyTaskEvaluationToProject,
  buildConstrainedProjectFromTemplate,
  calculateProjectProgress,
} from '@/lib/engines/project-engine';
import { STANDARD_RUBRIC_CRITERIA, TRIAL_SCENARIOS } from '@/lib/data/simulations';
import { getSkillById } from '@/lib/data/skills';
import { SkillEvidenceEntry } from '@/lib/types/domain';

describe('Deterministic Rubric Engine', () => {
  const rubric = STANDARD_RUBRIC_CRITERIA['embedded-systems'];

  it('computes weighted score deterministically using formula sum((score/4)*weight)*100', () => {
    const score = calculateDeterministicWeightedScore(rubric, [
      { criterionId: 'fault_identification', score0to4: 4, evidenceQuote: '', rationale: 'ok' },
      { criterionId: 'technical_reasoning', score0to4: 2, evidenceQuote: '', rationale: 'ok' },
      { criterionId: 'solution_correctness', score0to4: 3, evidenceQuote: '', rationale: 'ok' },
      { criterionId: 'validation_strategy', score0to4: 0, evidenceQuote: '', rationale: 'ok' },
    ]);
    // (1 * 0.30 + 0.5 * 0.25 + 0.75 * 0.25 + 0 * 0.20) * 100 = (0.3 + 0.125 + 0.1875) * 100 = 61.25 -> 61
    expect(score).toBe(61);
  });

  it('rejects malformed AI outputs and prevents invented quotes', () => {
    const bad = validateAndNormalizeEvaluation({ bad: true }, rubric, 'my answer');
    expect(bad.ok).toBe(false);

    const validWithFakeQuote = validateAndNormalizeEvaluation(
      {
        criterionScores: [
          {
            criterionId: 'fault_identification',
            score0to4: 3,
            evidenceQuote: 'this text does not exist in student response',
            rationale: 'Identified short.',
          },
        ],
        overallFeedback: 'Good.',
        strengths: ['Clear check'],
        gaps: [],
        improvementSuggestion: 'Add scope check.',
        recommendedNextAction: 'Retry',
        uncertaintyFlag: false,
        uncertaintyReason: '',
      },
      rubric,
      'SDA is 0.18V so it could be shorted to ground.'
    );
    expect(validWithFakeQuote.ok).toBe(true);
    if (validWithFakeQuote.ok) {
      // Unmatched quote stripped
      expect(validWithFakeQuote.value.criterionScores[0].evidenceQuote).toBe('');
      // Missing criteria filled with 0
      expect(validWithFakeQuote.value.criterionScores).toHaveLength(4);
    }
  });

  it('provides non-AI fallback heuristic with uncertainty flag', () => {
    const res = runDeterministicFallbackEvaluation(
      TRIAL_SCENARIOS['embedded-systems'],
      'I checked SDA at 0.18V and SCL at 3.27V. Open-drain pull-up or short to ground on SDA explains NACK. I would disconnect sensor, check continuity with multimeter, verify 4.7k pull-up resistor, and validate with oscilloscope rise time and repeated reads.',
      ['sda-stuck-short-or-slave', 'missing-pullup-sda']
    );
    expect(res.score).toBeGreaterThan(50);
    expect(res.output.uncertaintyFlag).toBe(true);
  });
});

describe('Evidence & Prioritisation Engines', () => {
  const nowIso = '2026-11-28T12:00:00.000Z';
  const def = getSkillById('emb-i2c-protocol')!;

  it('keeps self-reported claims separate from verified/demonstrated status', () => {
    const selfOnly: SkillEvidenceEntry[] = [
      {
        evidenceId: 'e1',
        uid: 'u1',
        skillId: 'emb-i2c-protocol',
        sourceType: 'self-reported',
        originLabel: 'Onboarding',
        referenceId: 'onb',
        score: 90,
        confidence: 25,
        assessor: 'Self',
        excerpt: 'Confident',
        createdAt: nowIso,
      },
    ];
    expect(deriveSkillStatus(90, selfOnly)).toBe('Developing');
    const snap = computeSkillSnapshotFromEvidence('u1', def, selfOnly, nowIso);
    expect(snap.confidence).toBeLessThan(35);
    expect(snap.status).toBe('Developing');
  });

  it('computes P_i priority and flags low-confidence skills for reassessment', () => {
    const snap = computeSkillSnapshotFromEvidence('u1', def, [], nowIso);
    const priorities = computeSkillPriorities([snap], 'embedded-systems');
    expect(priorities).toHaveLength(1);
    expect(priorities[0].needsReassessment).toBe(true);
    expect(priorities[0].priorityScore).toBeGreaterThan(60);
  });
});

describe('Roadmap & Project Engines', () => {
  const nowIso = '2026-11-28T12:00:00.000Z';

  it('maps score thresholds to deterministic difficulty bands', () => {
    expect(selectDifficultyBand(25)).toBe('foundational');
    expect(selectDifficultyBand(50)).toBe('guided');
    expect(selectDifficultyBand(72)).toBe('applied');
    expect(selectDifficultyBand(88)).toBe('advanced');
  });

  it('creates constrained projects and adapts tasks with scaffolding on low scores', () => {
    const project = buildConstrainedProjectFromTemplate({
      uid: 'u1',
      careerId: 'embedded-systems',
      durationDays: 14,
      budgetTier: 'zero',
      equipment: ['Browser-Only (No Hardware Yet)'],
      targetSkills: ['emb-i2c-protocol'],
      profile: null,
      nowIso,
    });

    expect(project.budgetTier).toBe('zero');
    expect(project.scopeChanges.some((s) => s.includes('Wokwi'))).toBe(true);
    expect(calculateProjectProgress(project.tasks)).toBe(0);

    const afterLow = applyTaskEvaluationToProject({
      project,
      taskId: 't1',
      submissionText: 'Connected pins.',
      score: 35,
      feedback: 'Missing 3.3V check.',
      mode: 'fallback',
      nowIso,
    });
    expect(afterLow.tasks.some((t) => t.isScaffolding)).toBe(true);
    expect(calculateProjectProgress(afterLow.tasks)).toBe(0);

    const afterPass = applyTaskEvaluationToProject({
      project,
      taskId: 't1',
      submissionText: 'Verified 3.3V rail, GND, GPIO21 SDA, GPIO22 SCL, 4.7k pullups.',
      score: 80,
      feedback: 'Solid check.',
      mode: 'fallback',
      nowIso,
    });
    expect(afterPass.tasks.find((t) => t.id === 't1')?.status).toBe('completed');
    expect(afterPass.tasks.find((t) => t.id === 't2')?.status).toBe('available');
    expect(calculateProjectProgress(afterPass.tasks)).toBe(20);
  });

  it('generates versioned roadmap respecting weekly hours and prerequisites', () => {
    const def1 = getSkillById('emb-power-signals')!;
    const def2 = getSkillById('emb-i2c-protocol')!;
    const snap1 = computeSkillSnapshotFromEvidence('u1', def1, [], nowIso);
    const snap2 = computeSkillSnapshotFromEvidence('u1', def2, [], nowIso);
    const priorities = computeSkillPriorities([snap1, snap2], 'embedded-systems');

    const { items, newVersion } = generateAdaptedRoadmap({
      uid: 'u1',
      careerId: 'embedded-systems',
      profile: null,
      skills: [snap1, snap2],
      priorities,
      assessments: [],
      existingItems: [],
      existingVersions: [],
      reason: 'Unit test initial generation',
      nowIso,
    });

    expect(newVersion.versionNumber).toBe(1);
    const i2cItem = items.find((i) => i.skillId === 'emb-i2c-protocol');
    expect(i2cItem?.status).toBe('locked');
  });
});
