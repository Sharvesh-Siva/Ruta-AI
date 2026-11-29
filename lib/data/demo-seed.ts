import {
  SkillEvidenceEntry,
  UserProfile,
  WorkspaceState,
} from '@/lib/types/domain';
import { rebuildAllSkillSnapshots } from '@/lib/engines/evidence-engine';
import { computeSkillPriorities } from '@/lib/engines/prioritisation-engine';
import { generateAdaptedRoadmap } from '@/lib/engines/roadmap-engine';
import { buildConstrainedProjectFromTemplate } from '@/lib/engines/project-engine';

export function createEmptyWorkspaceState(uid: string): WorkspaceState {
  const nowIso = new Date().toISOString();
  return {
    profile: null,
    trials: [],
    assessments: [],
    skills: rebuildAllSkillSnapshots(uid, [], nowIso),
    evidence: [],
    roadmap: [],
    roadmapVersions: [],
    projects: [],
    interviews: [],
    jobMatches: [],
  };
}

/**
 * Clearly labelled Demo Workspace seed data for reliable judge/student walkthroughs.
 * Kept isolated from authenticated user Firestore documents.
 */
export function createDemoSeedWorkspace(): WorkspaceState {
  const uid = 'demo-workspace-user';
  const now = Date.now();
  const twoDaysAgo = new Date(now - 2 * 86400000).toISOString();
  const oneDayAgo = new Date(now - 1 * 86400000).toISOString();
  const nowIso = new Date(now).toISOString();

  const profile: UserProfile = {
    uid,
    displayName: 'Demo Learner (Embedded Track)',
    educationStage: '2nd-Year B.Eng Electronics & Computer Systems',
    targetCareer: 'embedded-systems',
    weeklyHours: 8,
    timelineWeeks: 8,
    budgetTier: 'zero',
    equipment: ['Laptop / Desktop Computer', 'ESP32 Microcontroller', 'Multimeter'],
    interests: ['Hardware & Electronics', 'Telemetry & Diagnostics'],
    selfReportedSkills: [
      { skillId: 'emb-power-signals', selfLevel: 65, note: 'Used multimeter in lab coursework' },
      { skillId: 'emb-i2c-protocol', selfLevel: 45, note: 'Read Arduino Wire examples' },
      { skillId: 'emb-validation-strategy', selfLevel: 30, note: 'Mostly visual checks so far' },
    ],
    projectExperience: 'Built a basic breadboard LED blink and UART print sketch in first-year lab.',
    onboardingComplete: true,
    aiConsentAccepted: true,
    passportVisibility: 'private',
    createdAt: twoDaysAgo,
    updatedAt: oneDayAgo,
  };

  const evidence: SkillEvidenceEntry[] = [
    {
      evidenceId: 'ev-demo-self-power',
      uid,
      skillId: 'emb-power-signals',
      sourceType: 'self-reported',
      originLabel: 'Onboarding Self-Report',
      referenceId: 'onboarding',
      score: 65,
      confidence: 25,
      assessor: 'Student (Self-Reported Claim)',
      excerpt: 'Used multimeter in lab coursework.',
      createdAt: twoDaysAgo,
    },
    {
      evidenceId: 'ev-demo-self-i2c',
      uid,
      skillId: 'emb-i2c-protocol',
      sourceType: 'self-reported',
      originLabel: 'Onboarding Self-Report',
      referenceId: 'onboarding',
      score: 45,
      confidence: 25,
      assessor: 'Student (Self-Reported Claim)',
      excerpt: 'Read Arduino Wire examples.',
      createdAt: twoDaysAgo,
    },
    {
      evidenceId: 'ev-demo-assessed-power',
      uid,
      skillId: 'emb-power-signals',
      sourceType: 'assessed',
      originLabel: 'Sample Trial · I²C Bring-Up (Attempt #1)',
      referenceId: 'demo-assessment-1',
      score: 75,
      confidence: 70,
      assessor: 'Ruta Rubric Engine (Sample Seed)',
      excerpt: 'Verified 3.28V supply rail before swapping components.',
      createdAt: oneDayAgo,
    },
    {
      evidenceId: 'ev-demo-assessed-i2c',
      uid,
      skillId: 'emb-i2c-protocol',
      sourceType: 'assessed',
      originLabel: 'Sample Trial · I²C Bring-Up (Attempt #1)',
      referenceId: 'demo-assessment-1',
      score: 50,
      confidence: 65,
      assessor: 'Ruta Rubric Engine (Sample Seed)',
      excerpt: 'Identified SDA stuck-low symptom; missed CSB mode latch alternative.',
      createdAt: oneDayAgo,
    },
  ];

  const skills = rebuildAllSkillSnapshots(uid, evidence, nowIso);
  const priorities = computeSkillPriorities(skills, 'embedded-systems');

  const { items: roadmap, newVersion } = generateAdaptedRoadmap({
    uid,
    careerId: 'embedded-systems',
    profile,
    skills,
    priorities,
    assessments: [],
    existingItems: [],
    existingVersions: [],
    reason: 'Initial Demo Workspace baseline from onboarding + sample I²C diagnostic.',
    nowIso,
  });

  const sampleProject = buildConstrainedProjectFromTemplate({
    uid,
    careerId: 'embedded-systems',
    durationDays: 14,
    budgetTier: 'zero',
    equipment: profile.equipment,
    targetSkills: ['emb-i2c-protocol', 'emb-validation-strategy'],
    profile,
    nowIso,
  });

  return {
    profile,
    trials: [],
    assessments: [],
    skills,
    evidence,
    roadmap,
    roadmapVersions: [newVersion],
    projects: [sampleProject],
    interviews: [],
    jobMatches: [],
  };
}
