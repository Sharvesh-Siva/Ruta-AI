import {
  EvidenceSourceType,
  SelfReportedSkillInput,
  SkillEvidenceEntry,
  SkillSnapshot,
  SkillStatus,
} from '@/lib/types/domain';
import { SKILL_DEFINITIONS, SkillDefinition } from '@/lib/data/skills';

const SOURCE_WEIGHTS: Record<EvidenceSourceType, number> = {
  'self-reported': 0.35,
  assessed: 0.85,
  applied: 1.0,
  verified: 1.15,
};

export function deriveSkillStatus(
  level: number,
  evidenceEntries: SkillEvidenceEntry[]
): SkillStatus {
  const nonSelfEvidence = evidenceEntries.filter(
    (e) => e.sourceType !== 'self-reported'
  );
  if (evidenceEntries.length === 0) return 'Unassessed';
  if (nonSelfEvidence.length === 0) return 'Developing';
  if (level >= 76 && nonSelfEvidence.length >= 2) return 'Strong Evidence';
  if (level >= 55 && nonSelfEvidence.length >= 1) return 'Demonstrated';
  return 'Developing';
}

/**
 * Deterministic evidence-informed provisional skill estimator.
 * Avoids swinging wildly on a single short assessment by combining multiple observations,
 * weighting by source quality and recency, and reporting confidence transparently.
 * Includes anti-inflation guardrails so high self-reported claims never pull up low assessed performance.
 */
export function computeSkillSnapshotFromEvidence(
  uid: string,
  def: SkillDefinition,
  entries: SkillEvidenceEntry[],
  nowIso: string
): SkillSnapshot {
  const skillEntries = entries
    .filter((e) => e.skillId === def.id)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  if (skillEntries.length === 0) {
    return {
      skillId: def.id,
      uid,
      careerId: def.careerId,
      currentLevel: 0,
      targetLevel: def.targetLevel,
      confidence: 10,
      status: 'Unassessed',
      evidenceCount: 0,
      explanation:
        'No evidence recorded yet. Complete a trial, simulation, or project task to establish a baseline estimate.',
      hasConflict: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  }

  const nonSelfEntries = skillEntries.filter((e) => e.sourceType !== 'self-reported');
  const selfEntries = skillEntries.filter((e) => e.sourceType === 'self-reported');

  const avgNonSelfScore =
    nonSelfEntries.length > 0
      ? nonSelfEntries.reduce((acc, e) => acc + e.score, 0) / nonSelfEntries.length
      : null;

  const maxSelfScore =
    selfEntries.length > 0 ? Math.max(...selfEntries.map((e) => e.score)) : null;

  const hasConflict =
    avgNonSelfScore !== null &&
    maxSelfScore !== null &&
    Math.abs(maxSelfScore - avgNonSelfScore) >= 25;

  const conflictNotice =
    hasConflict && avgNonSelfScore !== null && maxSelfScore !== null
      ? maxSelfScore > avgNonSelfScore
        ? `Self-reported claim (${Math.round(maxSelfScore)}/100) exceeds assessed/applied evidence (${Math.round(avgNonSelfScore)}/100). Estimate anchored to demonstrated evidence.`
        : `Assessed/applied evidence (${Math.round(avgNonSelfScore)}/100) exceeds initial self-report (${Math.round(maxSelfScore)}/100).`
      : undefined;

  let weightedScoreSum = 0;
  let totalWeight = 0;
  const assessedOrAppliedCount = nonSelfEntries.length;
  const nowMs = new Date(nowIso).getTime();

  skillEntries.forEach((entry, index) => {
    const ageDays = Math.max(
      0,
      (nowMs - new Date(entry.createdAt).getTime()) / (1000 * 60 * 60 * 24)
    );
    const recencyFactor = Math.max(0.55, 1 - ageDays / 90);
    const orderFactor = Math.max(0.65, 1 - index * 0.08);
    // Down-weight self-reported claims when real assessed or applied evidence exists
    const sourceFactor =
      entry.sourceType === 'self-reported' && assessedOrAppliedCount > 0
        ? 0.12
        : SOURCE_WEIGHTS[entry.sourceType];
    const w = sourceFactor * recencyFactor * orderFactor;

    // Anti-inflation cap: a self-reported claim cannot inflate the score above demonstrated evidence
    const effectiveEntryScore =
      entry.sourceType === 'self-reported' && avgNonSelfScore !== null
        ? Math.min(entry.score, Math.round(avgNonSelfScore))
        : entry.score;

    weightedScoreSum += effectiveEntryScore * w;
    totalWeight += w;
  });

  const rawEstimate = totalWeight > 0 ? weightedScoreSum / totalWeight : 0;
  const currentLevel = Math.max(0, Math.min(100, Math.round(rawEstimate)));

  // Confidence reflects observation count and whether non-self-reported evidence exists
  const baseConfidence =
    assessedOrAppliedCount === 0
      ? 22
      : Math.min(92, 38 + assessedOrAppliedCount * 22 + Math.min(12, skillEntries.length * 4));

  const status = deriveSkillStatus(currentLevel, skillEntries);
  const latest = skillEntries[0];

  return {
    skillId: def.id,
    uid,
    careerId: def.careerId,
    currentLevel,
    targetLevel: def.targetLevel,
    confidence: Math.round(baseConfidence),
    status,
    evidenceCount: skillEntries.length,
    explanation: `Provisional estimate (${currentLevel}/100, heuristic) derived from ${skillEntries.length} ledger entry(s), ${assessedOrAppliedCount} assessed/applied. Latest: ${latest.originLabel} (${latest.score}/100).${conflictNotice ? ` ${conflictNotice}` : ''}`,
    hasConflict,
    conflictNotice,
    createdAt: skillEntries[skillEntries.length - 1].createdAt,
    updatedAt: nowIso,
  };
}

export function rebuildAllSkillSnapshots(
  uid: string,
  allEvidence: SkillEvidenceEntry[],
  nowIso: string
): SkillSnapshot[] {
  return SKILL_DEFINITIONS.map((def) =>
    computeSkillSnapshotFromEvidence(uid, def, allEvidence, nowIso)
  );
}

export function buildSelfReportEvidenceEntries(
  uid: string,
  selfReported: SelfReportedSkillInput[],
  nowIso: string
): SkillEvidenceEntry[] {
  return selfReported
    .filter((item) => item.selfLevel > 0)
    .map((item) => ({
      evidenceId: `ev-self-${item.skillId}`,
      uid,
      skillId: item.skillId,
      sourceType: 'self-reported',
      originLabel: 'Onboarding Self-Report',
      referenceId: 'onboarding',
      score: Math.max(0, Math.min(100, Math.round(item.selfLevel))),
      confidence: 25,
      assessor: 'Student (Self-Reported Claim)',
      excerpt: item.note?.trim()
        ? item.note.trim().slice(0, 250)
        : `Student self-rated baseline familiarity at ${item.selfLevel}/100 during onboarding.`,
      createdAt: nowIso,
    }));
}
