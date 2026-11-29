import {
  BudgetTier,
  CareerId,
  ProjectAdaptation,
  ProjectRecord,
  ProjectTask,
  UserProfile,
} from '@/lib/types/domain';
import { PROJECT_TEMPLATES } from '@/lib/data/projects';

export function buildConstrainedProjectFromTemplate(params: {
  uid: string;
  careerId: CareerId;
  durationDays: number;
  budgetTier: BudgetTier;
  equipment: string[];
  targetSkills: string[];
  profile: UserProfile | null;
  aiAdaptation?: ProjectAdaptation | null;
  nowIso: string;
}): ProjectRecord {
  const template = PROJECT_TEMPLATES[params.careerId];
  const projectId = `proj-${params.careerId}-${Date.now()}`;

  // Determine whether hardware equipment is missing and surface safe zero-cost alternatives
  const hasEsp32 = params.equipment.some((e) => e.toLowerCase().includes('esp32'));
  const scopeChanges: string[] = [];

  if (params.budgetTier === 'zero') {
    scopeChanges.push('Budget constrained to $0: using free software / browser-based simulation workflows only.');
  }
  if (params.careerId === 'embedded-systems' && !hasEsp32) {
    scopeChanges.push('No physical ESP32 selected: adapted tasks to Wokwi browser ESP32 simulator ($0, zero hardware risk).');
  }
  if (params.durationDays < template.defaultDurationDays) {
    scopeChanges.push(`Timeline tightened to ${params.durationDays} days (from ${template.defaultDurationDays} days): focused deliverable scope.`);
  }
  if (params.aiAdaptation?.scopeChanges) {
    scopeChanges.push(...params.aiAdaptation.scopeChanges);
  }

  const durationScale = Math.max(0.6, Math.min(1.3, params.durationDays / template.defaultDurationDays));

  const tasks: ProjectTask[] = template.tasks.map((t, index) => {
    const aiTask = params.aiAdaptation?.taskAdjustments.find((a) => a.taskId === t.id);
    return {
      id: t.id,
      milestoneId: t.milestoneId,
      skillId: t.skillId,
      title: t.title,
      instructions: aiTask?.adjustedInstructions ?? t.instructions,
      deliverablePrompt: t.deliverablePrompt,
      completionCondition: t.completionCondition,
      estimatedMinutes: aiTask?.adjustedMinutes ?? Math.round(t.estimatedMinutes * durationScale),
      weight: t.weight,
      status: index === 0 ? 'available' : 'locked',
    };
  });

  const equipmentUsed =
    params.equipment.length > 0
      ? params.equipment
      : params.careerId === 'embedded-systems'
        ? ['Browser-Only (Wokwi ESP32 Simulator)', 'Serial Monitor']
        : ['Laptop / Desktop Computer'];

  return {
    projectId,
    uid: params.uid,
    templateId: template.id,
    careerId: params.careerId,
    title: template.title,
    objective: params.aiAdaptation?.adaptedObjective ?? template.objective,
    targetSkills:
      params.targetSkills.length > 0 ? params.targetSkills : template.targetSkills,
    durationDays: Math.max(3, Math.min(60, params.durationDays)),
    budgetTier: params.budgetTier,
    equipmentUsed,
    milestones: template.milestones,
    tasks,
    deliverables: template.deliverables,
    evaluationCriteria: template.evaluationCriteria,
    safetyNotes: [...template.safetyNotes, ...template.safeAlternatives],
    scopeChanges,
    status: 'active',
    createdAt: params.nowIso,
    updatedAt: params.nowIso,
  };
}

export function calculateProjectProgress(tasks: ProjectTask[]): number {
  const totalWeight = tasks.reduce((sum, t) => sum + t.weight, 0);
  if (totalWeight <= 0) return 0;
  const completedWeight = tasks
    .filter((t) => t.status === 'completed')
    .reduce((sum, t) => sum + t.weight, 0);
  return Math.round((completedWeight / totalWeight) * 100);
}

/**
 * Deterministic state progression and adaptive scaffolding/extension when a task is evaluated:
 * - Score < 55: inserts a focused scaffolding prerequisite task while keeping the project objective intact.
 * - Score >= 85: unlocks next task plus an optional stretch verification check if none exists yet.
 * - Score >= 55: marks evaluated task completed and unlocks the next locked task.
 */
export function applyTaskEvaluationToProject(params: {
  project: ProjectRecord;
  taskId: string;
  submissionText: string;
  score: number;
  feedback: string;
  mode: 'ai' | 'fallback';
  nowIso: string;
}): ProjectRecord {
  const { project, taskId, submissionText, score, feedback, mode, nowIso } = params;
  const tasks = project.tasks.map((t) => ({ ...t }));
  const targetIdx = tasks.findIndex((t) => t.id === taskId);
  if (targetIdx === -1) return project;

  const target = tasks[targetIdx];
  const passed = score >= 55;

  target.submissionText = submissionText;
  target.evaluationScore = score;
  target.evaluationFeedback = feedback;
  target.evaluationMode = mode;
  target.status = passed ? 'completed' : 'evaluated';

  const scopeChanges = [...project.scopeChanges];

  if (!passed) {
    const scaffoldId = `${target.id}-scaffold`;
    const alreadyHasScaffold = tasks.some((t) => t.id === scaffoldId);
    if (!alreadyHasScaffold) {
      const scaffoldTask: ProjectTask = {
        id: scaffoldId,
        milestoneId: target.milestoneId,
        skillId: target.skillId,
        title: `Guided Scaffolding: ${target.title}`,
        instructions: `Your attempt scored ${score}/100. Break the problem into smaller steps: write out the exact preconditions, failure modes, and expected signal/output before revising "${target.title}".`,
        deliverablePrompt: 'Provide a concise 3-bullet checklist addressing the evaluation gap.',
        completionCondition: 'Explicitly resolves the gap identified in the prior attempt.',
        estimatedMinutes: 30,
        weight: 10,
        status: 'available',
        isScaffolding: true,
      };
      tasks.splice(targetIdx, 0, scaffoldTask);
      scopeChanges.push(
        `Added scaffolding step "${scaffoldTask.title}" after ${score}/100 evaluation while retaining the core project objective.`
      );
    }
  } else {
    // Unlock next locked task
    const nextLocked = tasks.find((t, idx) => idx > targetIdx && t.status === 'locked');
    if (nextLocked) {
      nextLocked.status = 'available';
    }

    // If strong score >= 85 on last regular task, add a stretch validation extension if not already added
    const isLastTask = targetIdx === tasks.length - 1;
    const stretchId = `${target.id}-stretch`;
    if (score >= 85 && isLastTask && !tasks.some((t) => t.id === stretchId)) {
      tasks.push({
        id: stretchId,
        milestoneId: target.milestoneId,
        skillId: target.skillId,
        title: `Stretch Verification: Edge-Case Hardening`,
        instructions:
          'Strong execution (>= 85/100). Add one edge-case failure simulation and explain how your system detects and recovers from it gracefully.',
        deliverablePrompt: 'Document one adversarial edge case and its recovery verification.',
        completionCondition: 'Describes realistic edge case + repeatable pass condition.',
        estimatedMinutes: 40,
        weight: 15,
        status: 'available',
        isExtension: true,
      });
      scopeChanges.push(
        `Added stretch verification task after strong score (${score}/100) on "${target.title}".`
      );
    }
  }

  const allCompleted = tasks.every((t) => t.status === 'completed');

  return {
    ...project,
    tasks,
    scopeChanges,
    status: allCompleted ? 'completed' : 'active',
    updatedAt: nowIso,
  };
}
