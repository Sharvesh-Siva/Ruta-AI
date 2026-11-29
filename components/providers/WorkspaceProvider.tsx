'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  auth,
  signInWithGoogle,
  signOutAccount,
  testFirestoreConnection,
} from '@/lib/firebase/client';
import {
  deleteAllUserWorkspaceFromFirestore,
  loadUserWorkspaceFromFirestore,
  saveAssessmentToFirestore,
  saveCareerTrialToFirestore,
  saveEvidenceEntriesToFirestore,
  saveInterviewToFirestore,
  saveJobMatchToFirestore,
  saveProfileToFirestore,
  saveProjectToFirestore,
  saveRoadmapAndVersionToFirestore,
  saveSkillsToFirestore,
} from '@/lib/firebase/persistence';
import {
  CareerId,
  CareerTrialRecord,
  EvaluationMode,
  EvaluationOutput,
  InterviewSession,
  JobMatchAnalysis,
  ProjectRecord,
  RoadmapItem,
  SimulationAssessment,
  SkillEvidenceEntry,
  SkillPriority,
  TrialReflection,
  UserProfile,
  WorkspaceState,
} from '@/lib/types/domain';
import {
  createDemoSeedWorkspace,
  createEmptyWorkspaceState,
} from '@/lib/data/demo-seed';
import {
  buildSelfReportEvidenceEntries,
  rebuildAllSkillSnapshots,
} from '@/lib/engines/evidence-engine';
import { computeSkillPriorities } from '@/lib/engines/prioritisation-engine';
import {
  generateAdaptedRoadmap,
  recalculateRoadmapLocks,
} from '@/lib/engines/roadmap-engine';
import { applyTaskEvaluationToProject } from '@/lib/engines/project-engine';
import { getSkillsForCareer } from '@/lib/data/skills';

const DEMO_STORAGE_KEY = 'ruta_demo_workspace_v1';
const GUEST_STORAGE_KEY = 'ruta_guest_workspace_v1';
const MODE_STORAGE_KEY = 'ruta_active_mode_v1';

export type WorkspaceMode = 'authenticated' | 'demo' | 'guest';

interface WorkspaceContextValue {
  user: User | null;
  mode: WorkspaceMode;
  loading: boolean;
  syncStatus: 'idle' | 'saving' | 'saved' | 'error';
  syncError: string | null;
  connectionStatus: 'online' | 'offline' | 'error';
  state: WorkspaceState;
  priorities: SkillPriority[];
  activeCareer: CareerId;
  enterDemoMode: () => void;
  exitDemoMode: () => void;
  resetDemoWorkspace: () => void;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  saveOnboarding: (profile: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  recordSimulationEvaluation: (params: {
    simulationId: string;
    careerId: CareerId;
    rawSubmission: string;
    selectedHypotheses: string[];
    rubricVersion: string;
    deterministicScore: number;
    evaluationMode: EvaluationMode;
    evaluatorOutput: EvaluationOutput;
    isTrial?: boolean;
    hintsUsed?: number;
    reflection?: TrialReflection;
  }) => Promise<SimulationAssessment>;
  updateTrialReflection: (careerId: CareerId, reflection: TrialReflection) => Promise<void>;
  adaptRoadmap: (careerId: CareerId, reason: string) => Promise<void>;
  revertRoadmapVersion: (versionId: string) => Promise<void>;
  updateRoadmapItemStatus: (itemId: string, status: RoadmapItem['status']) => Promise<void>;
  createProject: (project: ProjectRecord) => Promise<void>;
  submitProjectTaskEvaluation: (params: {
    projectId: string;
    taskId: string;
    submissionText: string;
    score: number;
    feedback: string;
    mode: EvaluationMode;
  }) => Promise<ProjectRecord | null>;
  saveInterviewSession: (session: InterviewSession) => Promise<void>;
  saveJobMatchAnalysis: (match: JobMatchAnalysis) => Promise<void>;
  updatePassportVisibility: (visibility: 'private' | 'summary-export') => Promise<void>;
  deleteAllAccountData: () => Promise<void>;
  exportWorkspaceJson: () => string;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function readLocalWorkspace(key: string): WorkspaceState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as WorkspaceState;
  } catch {
    return null;
  }
}

function writeLocalWorkspace(key: string, data: WorkspaceState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // storage quota ignored gracefully
  }
}

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<WorkspaceMode>('guest');
  const [loading, setLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'online' | 'offline' | 'error'>('online');
  const [state, setState] = useState<WorkspaceState>(() =>
    createEmptyWorkspaceState('guest-local')
  );

  // Boot connection check & auth listener
  useEffect(() => {
    let active = true;
    testFirestoreConnection().then((status) => {
      if (active) setConnectionStatus(status);
    });

    const savedMode =
      typeof window !== 'undefined'
        ? (window.localStorage.getItem(MODE_STORAGE_KEY) as WorkspaceMode | null)
        : null;

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!active) return;
      setUser(firebaseUser);

      if (firebaseUser && savedMode !== 'demo') {
        setMode('authenticated');
        setLoading(true);
        try {
          const remote = await loadUserWorkspaceFromFirestore(firebaseUser.uid);
          if (active) {
            setState(remote);
            setSyncStatus('saved');
            setSyncError(null);
          }
        } catch (err) {
          if (active) {
            setSyncStatus('error');
            setSyncError(err instanceof Error ? err.message : 'Failed to load cloud workspace.');
          }
        } finally {
          if (active) setLoading(false);
        }
      } else if (savedMode === 'demo') {
        const storedDemo = readLocalWorkspace(DEMO_STORAGE_KEY) ?? createDemoSeedWorkspace();
        writeLocalWorkspace(DEMO_STORAGE_KEY, storedDemo);
        setMode('demo');
        setState(storedDemo);
        setLoading(false);
      } else {
        const storedGuest =
          readLocalWorkspace(GUEST_STORAGE_KEY) ?? createEmptyWorkspaceState('guest-local');
        setMode('guest');
        setState(storedGuest);
        setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const persistLocalIfNeeded = useCallback(
    (nextState: WorkspaceState, targetMode: WorkspaceMode) => {
      if (targetMode === 'demo') {
        writeLocalWorkspace(DEMO_STORAGE_KEY, nextState);
      } else if (targetMode === 'guest') {
        writeLocalWorkspace(GUEST_STORAGE_KEY, nextState);
      }
    },
    []
  );

  const activeCareer: CareerId = useMemo(() => {
    const target = state.profile?.targetCareer;
    if (target && target !== 'undecided') return target;
    if (state.assessments[0]?.careerId) return state.assessments[0].careerId;
    if (state.trials[0]?.careerId) return state.trials[0].careerId;
    return 'embedded-systems';
  }, [state.profile, state.assessments, state.trials]);

  const priorities = useMemo(
    () => computeSkillPriorities(state.skills, activeCareer),
    [state.skills, activeCareer]
  );

  const enterDemoMode = useCallback(() => {
    const existing = readLocalWorkspace(DEMO_STORAGE_KEY) ?? createDemoSeedWorkspace();
    writeLocalWorkspace(DEMO_STORAGE_KEY, existing);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(MODE_STORAGE_KEY, 'demo');
    }
    setMode('demo');
    setState(existing);
    setSyncStatus('saved');
    setSyncError(null);
  }, []);

  const exitDemoMode = useCallback(async () => {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(MODE_STORAGE_KEY);
    }
    if (auth.currentUser) {
      setMode('authenticated');
      setLoading(true);
      try {
        const remote = await loadUserWorkspaceFromFirestore(auth.currentUser.uid);
        setState(remote);
      } finally {
        setLoading(false);
      }
    } else {
      const guest =
        readLocalWorkspace(GUEST_STORAGE_KEY) ?? createEmptyWorkspaceState('guest-local');
      setMode('guest');
      setState(guest);
    }
  }, []);

  const resetDemoWorkspace = useCallback(() => {
    const fresh = createDemoSeedWorkspace();
    writeLocalWorkspace(DEMO_STORAGE_KEY, fresh);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(MODE_STORAGE_KEY, 'demo');
    }
    setMode('demo');
    setState(fresh);
    setSyncStatus('saved');
  }, []);

  const signIn = useCallback(async () => {
    setSyncError(null);
    const loggedInUser = await signInWithGoogle();
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(MODE_STORAGE_KEY);
    }
    setMode('authenticated');
    setLoading(true);
    try {
      const remote = await loadUserWorkspaceFromFirestore(loggedInUser.uid);
      setState(remote);
      setSyncStatus('saved');
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Unable to sync account.');
    } finally {
      setLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    await signOutAccount();
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(MODE_STORAGE_KEY);
    }
    const guest =
      readLocalWorkspace(GUEST_STORAGE_KEY) ?? createEmptyWorkspaceState('guest-local');
    setMode('guest');
    setState(guest);
  }, []);

  const saveOnboarding = useCallback(
    async (profileInput: Omit<UserProfile, 'uid' | 'createdAt' | 'updatedAt'>) => {
      const uid =
        mode === 'authenticated' && user
          ? user.uid
          : mode === 'demo'
            ? 'demo-workspace-user'
            : 'guest-local';
      const nowIso = new Date().toISOString();
      const isNew = !state.profile;

      const fullProfile: UserProfile = {
        ...profileInput,
        uid,
        createdAt: state.profile?.createdAt ?? nowIso,
        updatedAt: nowIso,
      };

      // Build self-reported evidence entries cleanly without overwriting assessed evidence
      const nonSelfEvidence = state.evidence.filter((e) => e.sourceType !== 'self-reported');
      const newSelfEvidence = buildSelfReportEvidenceEntries(
        uid,
        fullProfile.selfReportedSkills,
        nowIso
      );
      const mergedEvidence = [...nonSelfEvidence, ...newSelfEvidence];
      const nextSkills = rebuildAllSkillSnapshots(uid, mergedEvidence, nowIso);

      const targetCareer: CareerId =
        fullProfile.targetCareer === 'undecided'
          ? 'embedded-systems'
          : fullProfile.targetCareer;
      const nextPriorities = computeSkillPriorities(nextSkills, targetCareer);
      const { items: nextRoadmap, newVersion } = generateAdaptedRoadmap({
        uid,
        careerId: targetCareer,
        profile: fullProfile,
        skills: nextSkills,
        priorities: nextPriorities,
        assessments: state.assessments,
        existingItems: state.roadmap,
        existingVersions: state.roadmapVersions,
        reason: `Personalized roadmap initialized from onboarding (${fullProfile.weeklyHours} hrs/week, ${fullProfile.budgetTier} budget).`,
        nowIso,
      });

      const nextState: WorkspaceState = {
        ...state,
        profile: fullProfile,
        evidence: mergedEvidence,
        skills: nextSkills,
        roadmap: nextRoadmap,
        roadmapVersions: [...state.roadmapVersions, newVersion],
      };

      setState(nextState);
      persistLocalIfNeeded(nextState, mode);

      if (mode === 'authenticated' && user) {
        setSyncStatus('saving');
        try {
          await saveProfileToFirestore(fullProfile, isNew);
          await saveEvidenceEntriesToFirestore(uid, newSelfEvidence);
          await saveSkillsToFirestore(uid, nextSkills);
          await saveRoadmapAndVersionToFirestore(uid, nextRoadmap, newVersion);
          setSyncStatus('saved');
          setSyncError(null);
        } catch (err) {
          setSyncStatus('error');
          setSyncError(err instanceof Error ? err.message : 'Failed to save onboarding.');
          throw err;
        }
      }
    },
    [mode, user, state, persistLocalIfNeeded]
  );

  const recordSimulationEvaluation: WorkspaceContextValue['recordSimulationEvaluation'] =
    useCallback(
      async ({
        simulationId,
        careerId,
        rawSubmission,
        selectedHypotheses,
        rubricVersion,
        deterministicScore,
        evaluationMode,
        evaluatorOutput,
        isTrial = false,
        hintsUsed = 0,
        reflection,
      }) => {
        const uid =
          mode === 'authenticated' && user
            ? user.uid
            : mode === 'demo'
              ? 'demo-workspace-user'
              : 'guest-local';
        const nowIso = new Date().toISOString();

        const priorAttempts = state.assessments.filter(
          (a) => a.simulationId === simulationId
        ).length;
        const attemptNumber = priorAttempts + 1;
        const assessmentId = `asm-${simulationId}-${attemptNumber}-${Date.now()}`;

        const assessment: SimulationAssessment = {
          assessmentId,
          uid,
          simulationId,
          careerId,
          attemptNumber,
          rubricVersion,
          rawSubmission,
          selectedHypotheses,
          deterministicScore,
          evaluationMode,
          evaluatorOutput,
          status: 'completed',
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        // Map rubric criterion scores into concrete skill evidence ledger entries
        const careerSkills = getSkillsForCareer(careerId);
        const newEvidenceEntries: SkillEvidenceEntry[] = [];

        for (const skillDef of careerSkills) {
          const matchingCriteria = evaluatorOutput.criterionScores.filter((cs) =>
            skillDef.rubricCriterionIds.includes(cs.criterionId)
          );
          if (matchingCriteria.length === 0) continue;
          const avg0to4 =
            matchingCriteria.reduce((acc, c) => acc + c.score0to4, 0) /
            matchingCriteria.length;
          const skillScore = Math.round((avg0to4 / 4) * 100);
          const quoteOrRationale =
            matchingCriteria.find((c) => c.evidenceQuote)?.evidenceQuote ||
            matchingCriteria[0].rationale;

          newEvidenceEntries.push({
            evidenceId: `ev-${assessmentId}-${skillDef.id}`,
            uid,
            skillId: skillDef.id,
            sourceType: 'assessed',
            originLabel: `${isTrial ? 'Career Trial' : 'Simulation Lab'} · ${careerId} (Attempt #${attemptNumber})`,
            referenceId: assessmentId,
            score: skillScore,
            confidence: evaluationMode === 'ai' ? 74 : 52,
            assessor:
              evaluationMode === 'ai'
                ? 'Ruta AI Rubric Evaluator + Deterministic Scorer'
                : 'Non-AI Rubric Fallback Heuristic',
            excerpt: quoteOrRationale.slice(0, 500),
            createdAt: nowIso,
          });
        }

        const nextEvidence = [...newEvidenceEntries, ...state.evidence];
        const nextSkills = rebuildAllSkillSnapshots(uid, nextEvidence, nowIso);
        const nextPriorities = computeSkillPriorities(nextSkills, careerId);
        const nextAssessments = [assessment, ...state.assessments];

        const { items: nextRoadmap, newVersion } = generateAdaptedRoadmap({
          uid,
          careerId,
          profile: state.profile,
          skills: nextSkills,
          priorities: nextPriorities,
          assessments: nextAssessments,
          existingItems: state.roadmap,
          existingVersions: state.roadmapVersions,
          reason: `Updated after ${isTrial ? 'Career Trial' : 'Simulation Lab'} attempt #${attemptNumber} (${deterministicScore}/100).`,
          nowIso,
        });

        let nextTrials = [...state.trials];
        let savedTrial: CareerTrialRecord | null = null;
        if (isTrial) {
          const existingTrial = nextTrials.find((t) => t.careerId === careerId);
          savedTrial = {
            trialId: careerId,
            uid,
            careerId,
            responseText: rawSubmission,
            hintsUsed,
            deterministicScore,
            evaluationMode,
            evaluatorOutput,
            reflection: reflection ?? existingTrial?.reflection,
            attemptCount: (existingTrial?.attemptCount ?? 0) + 1,
            createdAt: existingTrial?.createdAt ?? nowIso,
            updatedAt: nowIso,
          };
          nextTrials = [
            savedTrial,
            ...nextTrials.filter((t) => t.careerId !== careerId),
          ];
        }

        const nextState: WorkspaceState = {
          ...state,
          trials: nextTrials,
          assessments: nextAssessments,
          evidence: nextEvidence,
          skills: nextSkills,
          roadmap: nextRoadmap,
          roadmapVersions: [...state.roadmapVersions, newVersion],
        };

        setState(nextState);
        persistLocalIfNeeded(nextState, mode);

        if (mode === 'authenticated' && user) {
          setSyncStatus('saving');
          try {
            await saveAssessmentToFirestore(uid, assessment);
            if (savedTrial) {
              await saveCareerTrialToFirestore(uid, savedTrial);
            }
            await saveEvidenceEntriesToFirestore(uid, newEvidenceEntries);
            await saveSkillsToFirestore(uid, nextSkills);
            await saveRoadmapAndVersionToFirestore(uid, nextRoadmap, newVersion);
            setSyncStatus('saved');
            setSyncError(null);
          } catch (err) {
            setSyncStatus('error');
            setSyncError(err instanceof Error ? err.message : 'Failed to persist assessment.');
          }
        }

        return assessment;
      },
      [mode, user, state, persistLocalIfNeeded]
    );

  const updateTrialReflection = useCallback(
    async (careerId: CareerId, reflection: TrialReflection) => {
      const existing = state.trials.find((t) => t.careerId === careerId);
      if (!existing) return;
      const nowIso = new Date().toISOString();
      const updated: CareerTrialRecord = {
        ...existing,
        reflection,
        updatedAt: nowIso,
      };
      const nextState: WorkspaceState = {
        ...state,
        trials: [updated, ...state.trials.filter((t) => t.careerId !== careerId)],
      };
      setState(nextState);
      persistLocalIfNeeded(nextState, mode);

      if (mode === 'authenticated' && user) {
        setSyncStatus('saving');
        try {
          await saveCareerTrialToFirestore(user.uid, updated);
          setSyncStatus('saved');
        } catch (err) {
          setSyncStatus('error');
          setSyncError(err instanceof Error ? err.message : 'Failed to save reflection.');
        }
      }
    },
    [mode, user, state, persistLocalIfNeeded]
  );

  const adaptRoadmap = useCallback(
    async (careerId: CareerId, reason: string) => {
      const uid =
        mode === 'authenticated' && user
          ? user.uid
          : mode === 'demo'
            ? 'demo-workspace-user'
            : 'guest-local';
      const nowIso = new Date().toISOString();
      const careerPriorities = computeSkillPriorities(state.skills, careerId);
      const { items, newVersion } = generateAdaptedRoadmap({
        uid,
        careerId,
        profile: state.profile,
        skills: state.skills,
        priorities: careerPriorities,
        assessments: state.assessments,
        existingItems: state.roadmap,
        existingVersions: state.roadmapVersions,
        reason,
        nowIso,
      });

      const nextState: WorkspaceState = {
        ...state,
        roadmap: items,
        roadmapVersions: [...state.roadmapVersions, newVersion],
      };
      setState(nextState);
      persistLocalIfNeeded(nextState, mode);

      if (mode === 'authenticated' && user) {
        setSyncStatus('saving');
        try {
          await saveRoadmapAndVersionToFirestore(uid, items, newVersion);
          setSyncStatus('saved');
        } catch (err) {
          setSyncStatus('error');
          setSyncError(err instanceof Error ? err.message : 'Failed to save roadmap.');
        }
      }
    },
    [mode, user, state, persistLocalIfNeeded]
  );

  const revertRoadmapVersion = useCallback(
    async (versionId: string) => {
      const targetVersion = state.roadmapVersions.find((v) => v.versionId === versionId);
      if (!targetVersion) return;

      const uid =
        mode === 'authenticated' && user
          ? user.uid
          : mode === 'demo'
            ? 'demo-workspace-user'
            : 'guest-local';
      const nowIso = new Date().toISOString();
      const nextVersionNum =
        Math.max(...state.roadmapVersions.map((v) => v.versionNumber), 0) + 1;

      const restoredItems = targetVersion.snapshotItems.map((item) => ({
        ...item,
        version: nextVersionNum,
        updatedAt: nowIso,
      }));

      const revertLog = {
        versionId: `rv-${nextVersionNum}-${Date.now()}`,
        uid,
        versionNumber: nextVersionNum,
        reason: `Reverted to Roadmap v${targetVersion.versionNumber} by user request.`,
        changes: [`Restored ${restoredItems.length} roadmap actions from v${targetVersion.versionNumber}.`],
        snapshotItems: restoredItems,
        createdAt: nowIso,
      };

      const nextState: WorkspaceState = {
        ...state,
        roadmap: restoredItems,
        roadmapVersions: [...state.roadmapVersions, revertLog],
      };
      setState(nextState);
      persistLocalIfNeeded(nextState, mode);

      if (mode === 'authenticated' && user) {
        setSyncStatus('saving');
        try {
          await saveRoadmapAndVersionToFirestore(uid, restoredItems, revertLog);
          setSyncStatus('saved');
        } catch (err) {
          setSyncStatus('error');
          setSyncError(err instanceof Error ? err.message : 'Failed to revert roadmap.');
        }
      }
    },
    [mode, user, state, persistLocalIfNeeded]
  );

  const updateRoadmapItemStatus = useCallback(
    async (itemId: string, status: RoadmapItem['status']) => {
      const nowIso = new Date().toISOString();
      const updatedItems = state.roadmap.map((item) =>
        item.itemId === itemId ? { ...item, status, updatedAt: nowIso } : item
      );
      const nextRoadmap = recalculateRoadmapLocks(updatedItems, state.skills);
      const nextState: WorkspaceState = {
        ...state,
        roadmap: nextRoadmap,
      };
      setState(nextState);
      persistLocalIfNeeded(nextState, mode);

      if (mode === 'authenticated' && user && state.roadmapVersions.length > 0) {
        const latestVer = state.roadmapVersions[state.roadmapVersions.length - 1];
        setSyncStatus('saving');
        try {
          await saveRoadmapAndVersionToFirestore(user.uid, nextRoadmap, {
            ...latestVer,
            versionId: `rv-status-${Date.now()}`,
            versionNumber: latestVer.versionNumber + 1,
            reason: `Task status updated to "${status}".`,
            changes: [`Item ${itemId} marked ${status}.`],
            snapshotItems: nextRoadmap,
            createdAt: nowIso,
          });
          setSyncStatus('saved');
        } catch (err) {
          setSyncStatus('error');
          setSyncError(err instanceof Error ? err.message : 'Failed to update roadmap task.');
        }
      }
    },
    [mode, user, state, persistLocalIfNeeded]
  );

  const createProject = useCallback(
    async (project: ProjectRecord) => {
      const nextState: WorkspaceState = {
        ...state,
        projects: [project, ...state.projects],
      };
      setState(nextState);
      persistLocalIfNeeded(nextState, mode);

      if (mode === 'authenticated' && user) {
        setSyncStatus('saving');
        try {
          await saveProjectToFirestore(user.uid, project);
          setSyncStatus('saved');
        } catch (err) {
          setSyncStatus('error');
          setSyncError(err instanceof Error ? err.message : 'Failed to save project.');
        }
      }
    },
    [mode, user, state, persistLocalIfNeeded]
  );

  const submitProjectTaskEvaluation: WorkspaceContextValue['submitProjectTaskEvaluation'] =
    useCallback(
      async ({ projectId, taskId, submissionText, score, feedback, mode: evalMode }) => {
        const project = state.projects.find((p) => p.projectId === projectId);
        if (!project) return null;

        const uid =
          mode === 'authenticated' && user
            ? user.uid
            : mode === 'demo'
              ? 'demo-workspace-user'
              : 'guest-local';
        const nowIso = new Date().toISOString();

        const updatedProject = applyTaskEvaluationToProject({
          project,
          taskId,
          submissionText,
          score,
          feedback,
          mode: evalMode,
          nowIso,
        });

        const task = project.tasks.find((t) => t.id === taskId);
        const appliedEvidence: SkillEvidenceEntry[] = task
          ? [
              {
                evidenceId: `ev-proj-${projectId}-${taskId}-${Date.now()}`,
                uid,
                skillId: task.skillId,
                sourceType: 'applied',
                originLabel: `Project Studio · ${project.title} (${task.title})`,
                referenceId: `${projectId}:${taskId}`,
                score,
                confidence: evalMode === 'ai' ? 80 : 60,
                assessor:
                  evalMode === 'ai'
                    ? 'Project Studio AI Deliverable Review'
                    : 'Project Studio Heuristic Check',
                excerpt: submissionText.slice(0, 280),
                createdAt: nowIso,
              },
            ]
          : [];

        const nextEvidence = [...appliedEvidence, ...state.evidence];
        const nextSkills = rebuildAllSkillSnapshots(uid, nextEvidence, nowIso);
        const nextPriorities = computeSkillPriorities(nextSkills, project.careerId);

        const { items: nextRoadmap, newVersion } = generateAdaptedRoadmap({
          uid,
          careerId: project.careerId,
          profile: state.profile,
          skills: nextSkills,
          priorities: nextPriorities,
          assessments: state.assessments,
          existingItems: state.roadmap,
          existingVersions: state.roadmapVersions,
          reason: `Adapted after Project Studio deliverable "${task?.title ?? taskId}" (${score}/100).`,
          nowIso,
        });

        const nextProjects = state.projects.map((p) =>
          p.projectId === projectId ? updatedProject : p
        );

        const nextState: WorkspaceState = {
          ...state,
          projects: nextProjects,
          evidence: nextEvidence,
          skills: nextSkills,
          roadmap: nextRoadmap,
          roadmapVersions: [...state.roadmapVersions, newVersion],
        };

        setState(nextState);
        persistLocalIfNeeded(nextState, mode);

        if (mode === 'authenticated' && user) {
          setSyncStatus('saving');
          try {
            await saveProjectToFirestore(uid, updatedProject);
            await saveEvidenceEntriesToFirestore(uid, appliedEvidence);
            await saveSkillsToFirestore(uid, nextSkills);
            await saveRoadmapAndVersionToFirestore(uid, nextRoadmap, newVersion);
            setSyncStatus('saved');
          } catch (err) {
            setSyncStatus('error');
            setSyncError(err instanceof Error ? err.message : 'Failed to save project update.');
          }
        }

        return updatedProject;
      },
      [mode, user, state, persistLocalIfNeeded]
    );

  const saveInterviewSession = useCallback(
    async (session: InterviewSession) => {
      const nextState: WorkspaceState = {
        ...state,
        interviews: [session, ...state.interviews],
      };
      setState(nextState);
      persistLocalIfNeeded(nextState, mode);

      if (mode === 'authenticated' && user) {
        setSyncStatus('saving');
        try {
          await saveInterviewToFirestore(user.uid, session);
          setSyncStatus('saved');
        } catch (err) {
          setSyncStatus('error');
          setSyncError(err instanceof Error ? err.message : 'Failed to save interview.');
        }
      }
    },
    [mode, user, state, persistLocalIfNeeded]
  );

  const saveJobMatchAnalysis = useCallback(
    async (match: JobMatchAnalysis) => {
      const nextState: WorkspaceState = {
        ...state,
        jobMatches: [match, ...state.jobMatches],
      };
      setState(nextState);
      persistLocalIfNeeded(nextState, mode);

      if (mode === 'authenticated' && user) {
        setSyncStatus('saving');
        try {
          await saveJobMatchToFirestore(user.uid, match);
          setSyncStatus('saved');
        } catch (err) {
          setSyncStatus('error');
          setSyncError(err instanceof Error ? err.message : 'Failed to save JD match.');
        }
      }
    },
    [mode, user, state, persistLocalIfNeeded]
  );

  const updatePassportVisibility = useCallback(
    async (visibility: 'private' | 'summary-export') => {
      if (!state.profile) return;
      const updatedProfile: UserProfile = {
        ...state.profile,
        passportVisibility: visibility,
        updatedAt: new Date().toISOString(),
      };
      const nextState: WorkspaceState = {
        ...state,
        profile: updatedProfile,
      };
      setState(nextState);
      persistLocalIfNeeded(nextState, mode);

      if (mode === 'authenticated' && user) {
        setSyncStatus('saving');
        try {
          await saveProfileToFirestore(updatedProfile, false);
          setSyncStatus('saved');
        } catch (err) {
          setSyncStatus('error');
          setSyncError(err instanceof Error ? err.message : 'Failed to update privacy setting.');
        }
      }
    },
    [mode, user, state, persistLocalIfNeeded]
  );

  const deleteAllAccountData = useCallback(async () => {
    if (mode === 'authenticated' && user) {
      await deleteAllUserWorkspaceFromFirestore(user.uid);
    }
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(DEMO_STORAGE_KEY);
      window.localStorage.removeItem(GUEST_STORAGE_KEY);
    }
    const uid =
      mode === 'authenticated' && user
        ? user.uid
        : mode === 'demo'
          ? 'demo-workspace-user'
          : 'guest-local';
    setState(createEmptyWorkspaceState(uid));
  }, [mode, user]);

  const exportWorkspaceJson = useCallback(() => {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        workspaceMode: mode,
        disclaimer:
          'Ruta AI Career Passport export. Skill levels are provisional evidence-informed estimates, not formal certification.',
        profile: state.profile
          ? {
              displayName: state.profile.displayName,
              educationStage: state.profile.educationStage,
              targetCareer: state.profile.targetCareer,
              weeklyHours: state.profile.weeklyHours,
              budgetTier: state.profile.budgetTier,
              passportVisibility: state.profile.passportVisibility,
            }
          : null,
        skills: state.skills,
        evidenceLedger: state.evidence,
        projects: state.projects.map((p) => ({
          title: p.title,
          careerId: p.careerId,
          status: p.status,
          tasksCompleted: p.tasks.filter((t) => t.status === 'completed').length,
          totalTasks: p.tasks.length,
        })),
      },
      null,
      2
    );
  }, [mode, state]);

  const value: WorkspaceContextValue = {
    user,
    mode,
    loading,
    syncStatus,
    syncError,
    connectionStatus,
    state,
    priorities,
    activeCareer,
    enterDemoMode,
    exitDemoMode,
    resetDemoWorkspace,
    signIn,
    signOut,
    saveOnboarding,
    recordSimulationEvaluation,
    updateTrialReflection,
    adaptRoadmap,
    revertRoadmapVersion,
    updateRoadmapItemStatus,
    createProject,
    submitProjectTaskEvaluation,
    saveInterviewSession,
    saveJobMatchAnalysis,
    updatePassportVisibility,
    deleteAllAccountData,
    exportWorkspaceJson,
  };

  return (
    <WorkspaceContext.Provider value={value}>
      <div className="min-h-screen">{children}</div>
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider');
  }
  return ctx;
}
