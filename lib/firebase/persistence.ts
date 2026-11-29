'use client';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase/client';
import {
  CareerTrialRecord,
  InterviewSession,
  JobMatchAnalysis,
  ProjectRecord,
  RoadmapItem,
  RoadmapVersion,
  SimulationAssessment,
  SkillEvidenceEntry,
  SkillSnapshot,
  UserProfile,
  WorkspaceState,
} from '@/lib/types/domain';
import { rebuildAllSkillSnapshots } from '@/lib/engines/evidence-engine';

function toIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function normalizeDocTimestamps<T extends Record<string, unknown>>(data: T): T {
  const copy = { ...data } as Record<string, unknown>;
  if ('createdAt' in copy) copy.createdAt = toIso(copy.createdAt);
  if ('updatedAt' in copy) copy.updatedAt = toIso(copy.updatedAt);
  return copy as T;
}

export async function loadUserWorkspaceFromFirestore(
  uid: string
): Promise<WorkspaceState> {
  const profilePath = `users/${uid}`;
  let profile: UserProfile | null = null;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (snap.exists()) {
      profile = normalizeDocTimestamps(snap.data()) as unknown as UserProfile;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, profilePath);
  }

  async function fetchSubcollection<T>(subName: string): Promise<T[]> {
    const colPath = `users/${uid}/${subName}`;
    try {
      const q = query(collection(db, 'users', uid, subName), where('uid', '==', uid));
      const snap = await getDocs(q);
      return snap.docs.map((d) => normalizeDocTimestamps(d.data()) as unknown as T);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, colPath);
    }
  }

  const [
    trials,
    assessments,
    storedSkills,
    evidence,
    roadmap,
    roadmapVersions,
    projects,
    interviews,
    jobMatches,
  ] = await Promise.all([
    fetchSubcollection<CareerTrialRecord>('careerTrials'),
    fetchSubcollection<SimulationAssessment>('assessments'),
    fetchSubcollection<SkillSnapshot>('skills'),
    fetchSubcollection<SkillEvidenceEntry>('evidence'),
    fetchSubcollection<RoadmapItem>('roadmap'),
    fetchSubcollection<RoadmapVersion>('roadmapVersions'),
    fetchSubcollection<ProjectRecord>('projects'),
    fetchSubcollection<InterviewSession>('interviews'),
    fetchSubcollection<JobMatchAnalysis>('jobMatches'),
  ]);

  const nowIso = new Date().toISOString();
  const rebuiltSkills = rebuildAllSkillSnapshots(uid, evidence, nowIso);
  const storedBySkillId = new Map(storedSkills.map((s) => [s.skillId, s]));
  const skills =
    evidence.length > 0 || storedSkills.length === 0
      ? rebuiltSkills.map((snap) => {
          const prev = storedBySkillId.get(snap.skillId);
          return prev ? { ...snap, createdAt: prev.createdAt } : snap;
        })
      : storedSkills;

  return {
    profile,
    trials,
    assessments: assessments.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
    skills,
    evidence: evidence.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
    roadmap,
    roadmapVersions: roadmapVersions.sort((a, b) => a.versionNumber - b.versionNumber),
    projects: projects.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    ),
    interviews: interviews.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
    jobMatches: jobMatches.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
  };
}

export async function saveProfileToFirestore(
  profile: UserProfile,
  isNew: boolean
): Promise<void> {
  const path = `users/${profile.uid}`;
  try {
    const ref = doc(db, 'users', profile.uid);
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists() || isNew) {
      await setDoc(ref, {
        uid: profile.uid,
        displayName: profile.displayName.slice(0, 100),
        educationStage: profile.educationStage.slice(0, 120),
        targetCareer: profile.targetCareer,
        weeklyHours: profile.weeklyHours,
        timelineWeeks: profile.timelineWeeks,
        budgetTier: profile.budgetTier,
        equipment: profile.equipment.slice(0, 25),
        interests: profile.interests.slice(0, 20),
        selfReportedSkills: profile.selfReportedSkills.slice(0, 30),
        projectExperience: profile.projectExperience.slice(0, 800),
        onboardingComplete: profile.onboardingComplete,
        aiConsentAccepted: profile.aiConsentAccepted,
        passportVisibility: profile.passportVisibility,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        ref,
        {
          uid: profile.uid,
          displayName: profile.displayName.slice(0, 100),
          educationStage: profile.educationStage.slice(0, 120),
          targetCareer: profile.targetCareer,
          weeklyHours: profile.weeklyHours,
          timelineWeeks: profile.timelineWeeks,
          budgetTier: profile.budgetTier,
          equipment: profile.equipment.slice(0, 25),
          interests: profile.interests.slice(0, 20),
          selfReportedSkills: profile.selfReportedSkills.slice(0, 30),
          projectExperience: profile.projectExperience.slice(0, 800),
          onboardingComplete: profile.onboardingComplete,
          aiConsentAccepted: profile.aiConsentAccepted,
          passportVisibility: profile.passportVisibility,
          createdAt: existingSnap.data().createdAt,
          updatedAt: serverTimestamp(),
        },
        { merge: false }
      );
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveCareerTrialToFirestore(
  uid: string,
  trial: CareerTrialRecord
): Promise<void> {
  const path = `users/${uid}/careerTrials/${trial.trialId}`;
  try {
    const ref = doc(db, 'users', uid, 'careerTrials', trial.trialId);
    const existingSnap = await getDoc(ref);
    await setDoc(ref, {
      trialId: trial.trialId,
      uid,
      careerId: trial.careerId,
      responseText: trial.responseText.slice(0, 8000),
      hintsUsed: trial.hintsUsed,
      deterministicScore: trial.deterministicScore,
      evaluationMode: trial.evaluationMode,
      evaluatorOutput: trial.evaluatorOutput,
      ...(trial.reflection ? { reflection: trial.reflection } : {}),
      attemptCount: trial.attemptCount,
      createdAt: existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveAssessmentToFirestore(
  uid: string,
  assessment: SimulationAssessment
): Promise<void> {
  const path = `users/${uid}/assessments/${assessment.assessmentId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'assessments', assessment.assessmentId), {
      assessmentId: assessment.assessmentId,
      uid,
      simulationId: assessment.simulationId,
      careerId: assessment.careerId,
      attemptNumber: assessment.attemptNumber,
      rubricVersion: assessment.rubricVersion,
      rawSubmission: assessment.rawSubmission.slice(0, 8000),
      selectedHypotheses: assessment.selectedHypotheses.slice(0, 10),
      deterministicScore: assessment.deterministicScore,
      evaluationMode: assessment.evaluationMode,
      evaluatorOutput: assessment.evaluatorOutput,
      status: assessment.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveEvidenceEntriesToFirestore(
  uid: string,
  entries: SkillEvidenceEntry[]
): Promise<void> {
  for (const entry of entries) {
    if (entry.sourceType === 'verified') continue; // Client never writes verified status
    const path = `users/${uid}/evidence/${entry.evidenceId}`;
    try {
      const ref = doc(db, 'users', uid, 'evidence', entry.evidenceId);
      const existingSnap = await getDoc(ref);
      if (!existingSnap.exists()) {
        await setDoc(ref, {
          evidenceId: entry.evidenceId,
          uid,
          skillId: entry.skillId,
          sourceType: entry.sourceType,
          originLabel: entry.originLabel.slice(0, 200),
          referenceId: entry.referenceId.slice(0, 128),
          score: entry.score,
          confidence: entry.confidence,
          assessor: entry.assessor.slice(0, 100),
          excerpt: entry.excerpt.slice(0, 600),
          createdAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }
}

export async function saveSkillsToFirestore(
  uid: string,
  skills: SkillSnapshot[]
): Promise<void> {
  for (const skill of skills) {
    const path = `users/${uid}/skills/${skill.skillId}`;
    try {
      const ref = doc(db, 'users', uid, 'skills', skill.skillId);
      const existingSnap = await getDoc(ref);
      await setDoc(ref, {
        skillId: skill.skillId,
        uid,
        careerId: skill.careerId,
        currentLevel: skill.currentLevel,
        targetLevel: skill.targetLevel,
        confidence: skill.confidence,
        status: skill.status,
        evidenceCount: skill.evidenceCount,
        explanation: skill.explanation.slice(0, 600),
        createdAt: existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }
}

export async function saveRoadmapAndVersionToFirestore(
  uid: string,
  items: RoadmapItem[],
  version: RoadmapVersion
): Promise<void> {
  for (const item of items) {
    const path = `users/${uid}/roadmap/${item.itemId}`;
    try {
      const ref = doc(db, 'users', uid, 'roadmap', item.itemId);
      const existingSnap = await getDoc(ref);
      await setDoc(ref, {
        itemId: item.itemId,
        uid,
        skillId: item.skillId,
        title: item.title.slice(0, 180),
        rationale: item.rationale.slice(0, 600),
        difficultyBand: item.difficultyBand,
        estimatedMinutes: item.estimatedMinutes,
        prerequisiteIds: item.prerequisiteIds.slice(0, 10),
        linkedRoute: item.linkedRoute.slice(0, 200),
        resources: item.resources.slice(0, 10),
        completionCriteria: item.completionCriteria.slice(0, 400),
        status: item.status,
        version: item.version,
        createdAt: existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }

  const verPath = `users/${uid}/roadmapVersions/${version.versionId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'roadmapVersions', version.versionId), {
      versionId: version.versionId,
      uid,
      versionNumber: version.versionNumber,
      reason: version.reason.slice(0, 500),
      changes: version.changes.slice(0, 25),
      snapshotItems: version.snapshotItems.slice(0, 40),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, verPath);
  }
}

export async function saveProjectToFirestore(
  uid: string,
  project: ProjectRecord
): Promise<void> {
  const path = `users/${uid}/projects/${project.projectId}`;
  try {
    const ref = doc(db, 'users', uid, 'projects', project.projectId);
    const existingSnap = await getDoc(ref);
    await setDoc(ref, {
      projectId: project.projectId,
      uid,
      templateId: project.templateId.slice(0, 128),
      careerId: project.careerId,
      title: project.title.slice(0, 180),
      objective: project.objective.slice(0, 800),
      targetSkills: project.targetSkills.slice(0, 15),
      durationDays: project.durationDays,
      budgetTier: project.budgetTier,
      equipmentUsed: project.equipmentUsed.slice(0, 20),
      milestones: project.milestones.slice(0, 15),
      tasks: project.tasks.slice(0, 40),
      deliverables: project.deliverables.slice(0, 20),
      evaluationCriteria: project.evaluationCriteria.slice(0, 20),
      safetyNotes: project.safetyNotes.slice(0, 15),
      scopeChanges: project.scopeChanges.slice(0, 30),
      status: project.status,
      createdAt: existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveInterviewToFirestore(
  uid: string,
  session: InterviewSession
): Promise<void> {
  const path = `users/${uid}/interviews/${session.sessionId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'interviews', session.sessionId), {
      sessionId: session.sessionId,
      uid,
      careerId: session.careerId,
      mode: session.mode,
      questionPrompt: session.questionPrompt.slice(0, 1000),
      followUpQuestion: session.followUpQuestion.slice(0, 1000),
      userAnswer: session.userAnswer.slice(0, 6000),
      feedbackOutput: session.feedbackOutput,
      deterministicScore: session.deterministicScore,
      evaluationMode: session.evaluationMode,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveJobMatchToFirestore(
  uid: string,
  match: JobMatchAnalysis
): Promise<void> {
  const path = `users/${uid}/jobMatches/${match.matchId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'jobMatches', match.matchId), {
      matchId: match.matchId,
      uid,
      roleTitle: match.roleTitle.slice(0, 180),
      pastedText: match.pastedText.slice(0, 10000),
      sourceAttribution: match.sourceAttribution.slice(0, 200),
      requirements: match.requirements.slice(0, 30),
      caveats: match.caveats.slice(0, 1000),
      evaluationMode: match.evaluationMode,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteAllUserWorkspaceFromFirestore(uid: string): Promise<void> {
  const subcollections = [
    'careerTrials',
    'assessments',
    'skills',
    'evidence',
    'roadmap',
    'roadmapVersions',
    'projects',
    'interviews',
    'jobMatches',
  ];

  for (const sub of subcollections) {
    const colPath = `users/${uid}/${sub}`;
    try {
      const q = query(collection(db, 'users', uid, sub), where('uid', '==', uid));
      const snap = await getDocs(q);
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      if (!snap.empty) await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, colPath);
    }
  }

  try {
    await deleteDoc(doc(db, 'users', uid));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
  }
}
