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
    };
  });

  return priorities.sort((a, b) => b.priorityScore - a.priorityScore);
}
