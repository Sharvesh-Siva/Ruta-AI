import { z } from 'zod';

export const CareerIdSchema = z.enum([
  'embedded-systems',
  'software-engineer',
  'data-analyst',
]);
export type CareerId = z.infer<typeof CareerIdSchema>;

export const TargetCareerSchema = z.enum([
  'embedded-systems',
  'software-engineer',
  'data-analyst',
  'undecided',
]);
export type TargetCareer = z.infer<typeof TargetCareerSchema>;

export const BudgetTierSchema = z.enum(['zero', 'low', 'moderate']);
export type BudgetTier = z.infer<typeof BudgetTierSchema>;

export const EvidenceSourceTypeSchema = z.enum([
  'self-reported',
  'assessed',
  'applied',
  'verified',
]);
export type EvidenceSourceType = z.infer<typeof EvidenceSourceTypeSchema>;

export const SkillStatusSchema = z.enum([
  'Unassessed',
  'Developing',
  'Demonstrated',
  'Strong Evidence',
]);
export type SkillStatus = z.infer<typeof SkillStatusSchema>;

export const DifficultyBandSchema = z.enum([
  'foundational',
  'guided',
  'applied',
  'advanced',
]);
export type DifficultyBand = z.infer<typeof DifficultyBandSchema>;

export const EvaluationModeSchema = z.enum(['ai', 'fallback']);
export type EvaluationMode = z.infer<typeof EvaluationModeSchema>;

export interface SelfReportedSkillInput {
  skillId: string;
  selfLevel: number; // 0-100
  note?: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  educationStage: string;
  targetCareer: TargetCareer;
  weeklyHours: number;
  timelineWeeks: number;
  budgetTier: BudgetTier;
  equipment: string[];
  interests: string[];
  selfReportedSkills: SelfReportedSkillInput[];
  projectExperience: string;
  onboardingComplete: boolean;
  aiConsentAccepted: boolean;
  passportVisibility: 'private' | 'summary-export';
  createdAt: string;
  updatedAt: string;
}

export interface RubricCriterion {
  id: string;
  name: string;
  weight: number; // sums to 1.0
  description: string;
  descriptors: Record<0 | 1 | 2 | 3 | 4, string>;
}

export const CriterionScoreSchema = z.object({
  criterionId: z.string().min(1).max(64),
  score0to4: z.number().int().min(0).max(4),
  evidenceQuote: z.string().max(400),
  rationale: z.string().min(1).max(500),
});
export type CriterionScore = z.infer<typeof CriterionScoreSchema>;

export const DiagnosticBreakdownSchema = z.object({
  whatSucceeded: z.string().min(1).max(450),
  whatFailed: z.string().min(1).max(450),
  rootCause: z.string().min(1).max(450),
  whatToCheckNext: z.string().min(1).max(450),
  specificCorrection: z.string().min(1).max(450),
  nextRecommendedAction: z.string().min(1).max(450),
});
export type DiagnosticBreakdown = z.infer<typeof DiagnosticBreakdownSchema>;

export const EvaluationOutputSchema = z.object({
  criterionScores: z.array(CriterionScoreSchema).min(1).max(8),
  overallFeedback: z.string().min(1).max(1200),
  strengths: z.array(z.string().max(300)).max(6),
  gaps: z.array(z.string().max(300)).max(6),
  improvementSuggestion: z.string().min(1).max(600),
  recommendedNextAction: z.string().min(1).max(400),
  uncertaintyFlag: z.boolean(),
  uncertaintyReason: z.string().max(400),
  diagnosticBreakdown: DiagnosticBreakdownSchema.optional(),
});
export type EvaluationOutput = z.infer<typeof EvaluationOutputSchema>;

export interface TrialReflection {
  difficultyExperienced: 1 | 2 | 3 | 4 | 5;
  interestRating: 1 | 2 | 3 | 4 | 5;
  confidenceRating: 1 | 2 | 3 | 4 | 5;
  takeawayNote: string;
}

export interface CareerTrialRecord {
  trialId: string;
  uid: string;
  careerId: CareerId;
  responseText: string;
  hintsUsed: number;
  deterministicScore: number;
  evaluationMode: EvaluationMode;
  evaluatorOutput: EvaluationOutput;
  reflection?: TrialReflection;
  attemptCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SimulationAssessment {
  assessmentId: string;
  uid: string;
  simulationId: string;
  careerId: CareerId;
  attemptNumber: number;
  rubricVersion: string;
  rawSubmission: string;
  selectedHypotheses: string[];
  deterministicScore: number;
  evaluationMode: EvaluationMode;
  evaluatorOutput: EvaluationOutput;
  status: 'submitted' | 'evaluating' | 'evaluated' | 'failed' | 'completed';
  createdAt: string;
  updatedAt: string;
}

export interface SkillSnapshot {
  skillId: string;
  uid: string;
  careerId: CareerId;
  currentLevel: number; // 0-100 provisional estimate
  targetLevel: number; // 0-100
  confidence: number; // 0-100
  status: SkillStatus;
  evidenceCount: number;
  explanation: string;
  hasConflict?: boolean;
  conflictNotice?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SkillEvidenceEntry {
  evidenceId: string;
  uid: string;
  skillId: string;
  sourceType: EvidenceSourceType;
  originLabel: string;
  referenceId: string;
  score: number; // 0-100
  confidence: number; // 0-100
  assessor: string;
  excerpt: string;
  createdAt: string;
}

export interface SkillPriority {
  skillId: string;
  skillName: string;
  careerId: CareerId;
  currentLevel: number;
  targetLevel: number;
  gapMagnitude: number; // G (0-100)
  roleRelevance: number; // R (0-100)
  dependencyImportance: number; // D (0-100)
  confidence: number; // C (0-100)
  priorityScore: number; // P_i = 0.40G + 0.30R + 0.20D + 0.10C
  needsReassessment: boolean;
  status: SkillStatus;
  explanation: string;
  whyPrioritised: string;
  evidenceSummary: string;
  missingGap: string;
  prerequisiteStatus: string;
  recommendedAction: string;
  reassessmentGuidance: string;
}

export interface RoadmapItem {
  itemId: string;
  uid: string;
  skillId: string;
  title: string;
  rationale: string;
  difficultyBand: DifficultyBand;
  estimatedMinutes: number;
  prerequisiteIds: string[];
  linkedRoute: string;
  resources: string[];
  completionCriteria: string;
  status: 'locked' | 'available' | 'in-progress' | 'completed';
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface RoadmapVersion {
  versionId: string;
  uid: string;
  versionNumber: number;
  reason: string;
  changes: string[];
  snapshotItems: RoadmapItem[];
  createdAt: string;
}

export type ProjectTaskStatus =
  | 'locked'
  | 'available'
  | 'active'
  | 'submitted'
  | 'evaluated'
  | 'completed';

export interface ProjectMilestone {
  id: string;
  title: string;
  description: string;
  order: number;
}

export interface ProjectTask {
  id: string;
  milestoneId: string;
  skillId: string;
  title: string;
  instructions: string;
  deliverablePrompt: string;
  completionCondition: string;
  estimatedMinutes: number;
  weight: number;
  status: ProjectTaskStatus;
  submissionText?: string;
  artifactUrlOrSummary?: string;
  evaluationScore?: number;
  evaluationFeedback?: string;
  evaluationMode?: EvaluationMode;
  isScaffolding?: boolean;
  isExtension?: boolean;
}

export interface ProjectRecord {
  projectId: string;
  uid: string;
  templateId: string;
  careerId: CareerId;
  title: string;
  objective: string;
  targetSkills: string[];
  durationDays: number;
  budgetTier: BudgetTier;
  equipmentUsed: string[];
  milestones: ProjectMilestone[];
  tasks: ProjectTask[];
  deliverables: string[];
  evaluationCriteria: string[];
  safetyNotes: string[];
  scopeChanges: string[];
  status: 'active' | 'completed';
  createdAt: string;
  updatedAt: string;
}

export const ProjectAdaptationSchema = z.object({
  adaptedObjective: z.string().min(10).max(600),
  scopeChanges: z.array(z.string().max(240)).min(1).max(6),
  taskAdjustments: z
    .array(
      z.object({
        taskId: z.string().min(1).max(64),
        adjustedInstructions: z.string().min(10).max(600),
        adjustedMinutes: z.number().int().min(15).max(600),
      })
    )
    .max(12),
});
export type ProjectAdaptation = z.infer<typeof ProjectAdaptationSchema>;

export const InterviewFeedbackSchema = z.object({
  criterionScores: z.array(CriterionScoreSchema).min(1).max(5),
  overallFeedback: z.string().min(1).max(1000),
  followUpQuestion: z.string().min(1).max(500),
  improvementNotes: z.array(z.string().max(260)).min(1).max(5),
});
export type InterviewFeedback = z.infer<typeof InterviewFeedbackSchema>;

export interface InterviewSession {
  sessionId: string;
  uid: string;
  careerId: CareerId;
  mode: 'technical' | 'behavioral';
  questionPrompt: string;
  followUpQuestion: string;
  userAnswer: string;
  feedbackOutput: InterviewFeedback;
  deterministicScore: number;
  evaluationMode: EvaluationMode;
  createdAt: string;
}

export const JDRequirementSchema = z.object({
  requirement: z.string().min(1).max(240),
  importance: z.enum(['core', 'preferred', 'contextual']),
  mappedSkillId: z.string().max(128).nullable(),
  mappingConfidence: z.enum(['direct', 'uncertain', 'unmapped']),
  evidenceStatus: z.enum([
    'demonstrated-evidence',
    'developing-evidence',
    'self-reported-only',
    'missing-evidence',
  ]),
  primaryProvenance: z
    .enum(['assessed', 'applied', 'self-reported', 'unverified'])
    .optional(),
  assessedCount: z.number().int().min(0).optional(),
  appliedCount: z.number().int().min(0).optional(),
  selfReportedCount: z.number().int().min(0).optional(),
  evidenceRefs: z.array(z.string().max(200)).max(5),
  gapSummary: z.string().max(300),
  suggestedAction: z.string().max(300),
});
export type JDRequirement = z.infer<typeof JDRequirementSchema>;

export const JDAnalysisOutputSchema = z.object({
  roleTitle: z.string().min(1).max(180),
  requirements: z.array(JDRequirementSchema).min(1).max(15),
  caveats: z.string().min(1).max(800),
});
export type JDAnalysisOutput = z.infer<typeof JDAnalysisOutputSchema>;

export interface JobMatchAnalysis {
  matchId: string;
  uid: string;
  roleTitle: string;
  pastedText: string;
  sourceAttribution: string;
  requirements: JDRequirement[];
  caveats: string;
  evaluationMode: EvaluationMode;
  createdAt: string;
}

export interface WorkspaceState {
  profile: UserProfile | null;
  trials: CareerTrialRecord[];
  assessments: SimulationAssessment[];
  skills: SkillSnapshot[];
  evidence: SkillEvidenceEntry[];
  roadmap: RoadmapItem[];
  roadmapVersions: RoadmapVersion[];
  projects: ProjectRecord[];
  interviews: InterviewSession[];
  jobMatches: JobMatchAnalysis[];
}
