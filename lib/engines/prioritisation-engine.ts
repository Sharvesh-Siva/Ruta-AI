import { CareerId, SkillPriority, SkillSnapshot } from '@/lib/types/domain';
import { SKILL_DEFINITIONS } from '@/lib/data/skills';

/**
 * Explainable Skill Prioritisation Heuristic (documented as provisional heuristic, not validated science):
 * P_i = 0.40 * G_i + 0.30 * R_i + 0.20 * D_i + 0.10 * C_i
 * where G = gap magnitude, R = role relevance, D = dependency importance, C = assessment confidence (0-100).
 * Safeguard: low-confidence skills (< 45) are flagged for reassessment rather than deprioritised.
 */
export function computeSkillPriorities(
  skills: SkillSnapshot[],
  careerFilter?: CareerId
): SkillPriority[] {
  const defsById = new Map(SKILL_DEFINITIONS.map((d) => [d.id, d]));
  const snapsById = new Map(skills.map((s) => [s.skillId, s]));

  const relevant = skills.filter((s) =>
    careerFilter ? s.careerId === careerFilter : true
  );

  const priorities: SkillPriority[] = relevant.map((snap) => {
    const def = defsById.get(snap.skillId);
    const target = def?.targetLevel ?? snap.targetLevel;
    const rawGap = Math.max(0, target - snap.currentLevel);
    // Normalize gap relative to target (or 0-100 scale)
    const gapMagnitude = Math.min(100, Math.round((rawGap / Math.max(1, target)) * 100));
    const roleRelevance = def?.roleRelevance ?? 75;
    const dependencyImportance = def?.dependencyImportance ?? 60;
    const confidence = Math.max(0, Math.min(100, snap.confidence));

    const needsReassessment = confidence < 45;
    // Safeguard: low-confidence skills retain a minimum confidence floor in P_i so lack of evidence never hides a critical skill
    const effectiveC = needsReassessment ? Math.max(50, confidence) : confidence;

    const priorityScore = Math.round(
      0.4 * gapMagnitude +
        0.3 * roleRelevance +
        0.2 * dependencyImportance +
        0.1 * effectiveC
    );

    const prereqIds = def?.prerequisites ?? [];
    const unmetPrereqs = prereqIds.filter((preId) => {
      const preSnap = snapsById.get(preId);
      return !preSnap || preSnap.currentLevel < 55;
    });

    const prerequisiteStatus =
      prereqIds.length === 0
        ? 'Foundational root skill (no prerequisites).'
        : unmetPrereqs.length === 0
          ? `All prerequisites met (${prereqIds.map((id) => defsById.get(id)?.shortName ?? id).join(', ')} >= 55/100).`
          : `Prerequisite gap: ${unmetPrereqs.map((id) => defsById.get(id)?.shortName ?? id).join(', ')} below 55/100 threshold.`;

    const whyPrioritised = `Priority ${priorityScore}/100 driven by ${rawGap}pt target deficit (${gapMagnitude}% relative gap, 0.40 weight), ${roleRelevance}/100 role criticality (0.30 weight), and ${dependencyImportance}/100 downstream dependency impact (0.20 weight).`;

    const evidenceSummary =
      snap.evidenceCount === 0
        ? '0 evidence entries recorded (Unassessed baseline).'
        : `${snap.evidenceCount} ledger entry(s) · Status: ${snap.status} · Confidence ${confidence}%.${snap.conflictNotice ? ` ${snap.conflictNotice}` : ''}`;

    const missingGap =
      rawGap > 0
        ? `Need +${rawGap} pts (${snap.currentLevel}/100 current vs ${target}/100 role target) across rubric criteria: ${(def?.rubricCriterionIds ?? []).join(', ') || 'core domain checks'}.`
        : `Target threshold (${target}/100) met; focus on maintaining applied consistency.`;

    const recommendedAction =
      snap.currentLevel < 60
        ? `Run Simulation Lab (${def?.relatedSimulationId ?? 'diagnostic lab'}) to record assessed rubric evidence.`
        : `Complete an applied deliverable in Project Forge targeting ${def?.shortName ?? snap.skillId} to validate real-world execution.`;

    const reassessmentGuidance = needsReassessment
      ? `Low confidence (${confidence}% < 45% threshold): priority floor applied so this skill is not hidden by missing or self-reported-only data. Complete an assessed simulation attempt to calibrate.`
      : `Confidence (${confidence}%) is above the 45% calibration threshold; reassess after completing your next Project Forge milestone.`;

    const explanation = needsReassessment
      ? `Gap ${rawGap} pts (${snap.currentLevel}/${target}) with low assessment confidence (${confidence}%). Flagged for diagnostic assessment before assuming capability.`
      : `Gap ${rawGap} pts (${snap.currentLevel}/${target}) · Role relevance ${roleRelevance}/100 · Dependency impact ${dependencyImportance}/100 · Confidence ${confidence}%.`;

    return {
      skillId: snap.skillId,
      skillName: def?.name ?? snap.skillId,
      careerId: snap.careerId,
      currentLevel: snap.currentLevel,
      targetLevel: target,
      gapMagnitude,
      roleRelevance,
      dependencyImportance,
      confidence,
      priorityScore,
      needsReassessment,
      status: snap.status,
      explanation,
      whyPrioritised,
      evidenceSummary,
      missingGap,
      prerequisiteStatus,
      recommendedAction,
      reassessmentGuidance,
    };
  });

  return priorities.sort((a, b) => b.priorityScore - a.priorityScore);
}
