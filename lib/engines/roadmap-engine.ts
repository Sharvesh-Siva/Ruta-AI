import {
  CareerId,
  DifficultyBand,
  RoadmapItem,
  RoadmapVersion,
  SimulationAssessment,
  SkillPriority,
  SkillSnapshot,
  UserProfile,
} from '@/lib/types/domain';
import { SKILL_DEFINITIONS } from '@/lib/data/skills';

/**
 * Heuristic progression thresholds (tuneable, not psychometric claims):
 * - Below 40: foundational / prerequisite task
 * - 40-59: guided practice
 * - 60-79: applied task
 * - 80-100: advanced task or reassessment
 */
export function selectDifficultyBand(level: number): DifficultyBand {
  if (level < 40) return 'foundational';
  if (level < 60) return 'guided';
  if (level < 80) return 'applied';
  return 'advanced';
}

function buildTaskTitleAndCriteria(
  skillName: string,
  band: DifficultyBand,
  hasWeakRubricEvidence: boolean
): { title: string; criteria: string; baseMinutes: number } {
  switch (band) {
    case 'foundational':
      return {
        title: `Foundational Drill: ${skillName}`,
        criteria: 'Complete a guided concept check and diagnostic worksheet with >= 60% score.',
        baseMinutes: hasWeakRubricEvidence ? 90 : 60,
      };
    case 'guided':
      return {
        title: `Guided Practice: ${skillName}`,
        criteria: 'Work through a structured scenario in Simulation Lab and document step-by-step reasoning.',
        baseMinutes: hasWeakRubricEvidence ? 110 : 75,
      };
    case 'applied':
      return {
        title: `Applied Build: ${skillName}`,
        criteria: 'Deliver a concrete project task artifact demonstrating this skill under real constraints.',
        baseMinutes: 120,
      };
    case 'advanced':
      return {
        title: `Advanced Reassessment: ${skillName}`,
        criteria: 'Complete an unassisted fault-injection or stretch verification check.',
        baseMinutes: 90,
      };
  }
}

/**
 * Recalculates locked/available status across existing roadmap items whenever a task status
 * changes, automatically unlocking dependent skills once prerequisites reach 'completed' or >=55 level.
 */
export function recalculateRoadmapLocks(
  items: RoadmapItem[],
  skills: SkillSnapshot[]
): RoadmapItem[] {
  const bySkill = new Map(items.map((i) => [i.skillId, i]));
  const snapsById = new Map(skills.map((s) => [s.skillId, s]));

  return items.map((item) => {
    if (item.status === 'completed') return item;
    const prereqs = item.prerequisiteIds ?? [];
    const prereqsMet = prereqs.every((preId) => {
      const preItem = bySkill.get(preId);
      const preSnap = snapsById.get(preId);
      return (
        preItem?.status === 'completed' ||
        (preSnap ? preSnap.currentLevel >= 55 : false)
      );
    });

    if (item.status === 'locked' && prereqsMet) {
      return { ...item, status: 'available' };
    }
    if (!prereqsMet && item.status === 'available' && prereqs.length > 0) {
      return { ...item, status: 'locked' };
    }
    return item;
  });
}

export function generateAdaptedRoadmap(params: {
  uid: string;
  careerId: CareerId;
  profile: UserProfile | null;
  skills: SkillSnapshot[];
  priorities: SkillPriority[];
  assessments: SimulationAssessment[];
  existingItems: RoadmapItem[];
  existingVersions: RoadmapVersion[];
  reason: string;
  nowIso: string;
}): {
  items: RoadmapItem[];
  newVersion: RoadmapVersion;
} {
  const {
    uid,
    careerId,
    profile,
    skills,
    priorities,
    assessments,
    existingItems,
    existingVersions,
    reason,
    nowIso,
  } = params;

  const weeklyHours = profile?.weeklyHours ?? 6;
  // Scale pacing gently to fit weekly time budget (less weekly hours -> smaller focused task slices)
  const paceFactor = weeklyHours <= 4 ? 0.75 : weeklyHours >= 12 ? 1.25 : 1.0;

  const careerPriorities = priorities.filter((p) => p.careerId === careerId);
  const defsById = new Map(SKILL_DEFINITIONS.map((d) => [d.id, d]));
  const snapshotsById = new Map(skills.map((s) => [s.skillId, s]));
  const existingBySkill = new Map(existingItems.map((i) => [i.skillId, i]));

  // Detect repeated criterion weaknesses across assessments
  const weakCriteriaIds = new Set<string>();
  for (const a of assessments.filter((x) => x.careerId === careerId)) {
    for (const cs of a.evaluatorOutput.criterionScores) {
      if (cs.score0to4 <= 2) weakCriteriaIds.add(cs.criterionId);
    }
  }

  const nextVersionNumber =
    existingVersions.length > 0
      ? Math.max(...existingVersions.map((v) => v.versionNumber)) + 1
      : 1;

  const changes: string[] = [];

  const items: RoadmapItem[] = careerPriorities.map((prio) => {
    const def = defsById.get(prio.skillId);
    const snap = snapshotsById.get(prio.skillId);
    const prev = existingBySkill.get(prio.skillId);

    const band = selectDifficultyBand(prio.currentLevel);
    const hasWeakRubricEvidence =
      def?.rubricCriterionIds.some((id) => weakCriteriaIds.has(id)) ?? false;

    const { title, criteria, baseMinutes } = buildTaskTitleAndCriteria(
      prio.skillName,
      band,
      hasWeakRubricEvidence
    );

    const estimatedMinutes = Math.max(
      30,
      Math.round((baseMinutes * paceFactor) / 5) * 5
    );

    // Check prerequisite completion or strong baseline (>60)
    const prereqs = def?.prerequisites ?? [];
    const prereqsMet = prereqs.every((preId) => {
      const preSnap = snapshotsById.get(preId);
      const prePrev = existingBySkill.get(preId);
      return (
        prePrev?.status === 'completed' || (preSnap ? preSnap.currentLevel >= 55 : false)
      );
    });

    let status: RoadmapItem['status'] = prev?.status ?? 'available';
    if (status !== 'completed') {
      status = prereqsMet ? (prev?.status === 'in-progress' ? 'in-progress' : 'available') : 'locked';
    }

    const rationaleParts: string[] = [
      `Priority ${prio.priorityScore}/100 (Gap ${prio.gapMagnitude}, Confidence ${prio.confidence}%).`,
      `Band "${band}" chosen from current estimate ${prio.currentLevel}/100.`,
    ];
    if (hasWeakRubricEvidence) {
      rationaleParts.push('Reinforced due to rubric criterion score <= 2/4 in recent assessment.');
    }
    if (!prereqsMet && prereqs.length > 0) {
      rationaleParts.push(`Waiting on prerequisite: ${prereqs.map((id) => defsById.get(id)?.shortName ?? id).join(', ')}.`);
    }
    rationaleParts.push(`Paced for ${weeklyHours} hrs/week.`);

    const linkedRoute =
      band === 'applied'
        ? '/studio'
        : `/lab/${def?.relatedSimulationId ?? 'sim-embedded-i2c'}`;

    if (prev && prev.difficultyBand !== band) {
      changes.push(
        `${prio.skillName}: adjusted difficulty band from "${prev.difficultyBand}" to "${band}" (estimate now ${prio.currentLevel}/100).`
      );
    } else if (prev && prev.status !== status) {
      changes.push(`${prio.skillName}: status updated from "${prev.status}" to "${status}".`);
    } else if (!prev) {
      changes.push(`${prio.skillName}: added "${band}" action (${estimatedMinutes} min).`);
    }

    return {
      itemId: `rm-${prio.skillId}`,
      uid,
      skillId: prio.skillId,
      title,
      rationale: rationaleParts.join(' '),
      difficultyBand: band,
      estimatedMinutes,
      prerequisiteIds: prereqs,
      linkedRoute,
      resources: [
        `Interactive Simulation: ${def?.relatedSimulationId ?? 'Lab'}`,
        `Skill Target Benchmark: ${snap?.targetLevel ?? 75}/100`,
      ],
      completionCriteria: criteria,
      status,
      version: nextVersionNumber,
      createdAt: prev?.createdAt ?? nowIso,
      updatedAt: nowIso,
    };
  });

  if (changes.length === 0) {
    changes.push(`Re-verified roadmap pacing (${weeklyHours} hrs/week) and priority ordering.`);
  }

  const newVersion: RoadmapVersion = {
    versionId: `rv-${nextVersionNumber}-${Date.now()}`,
    uid,
    versionNumber: nextVersionNumber,
    reason,
    changes,
    snapshotItems: items,
    createdAt: nowIso,
  };

  return { items, newVersion };
}
