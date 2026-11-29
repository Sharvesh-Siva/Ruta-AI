import {
  CareerId,
  InterviewFeedback,
  JDAnalysisOutput,
  JDRequirement,
  SkillEvidenceEntry,
  SkillSnapshot,
} from '@/lib/types/domain';
import { INTERVIEW_BANK } from '@/lib/data/projects';
import { SKILL_DEFINITIONS } from '@/lib/data/skills';

/**
 * Deterministic non-AI fallback for Interview Simulator when Gemini is unavailable.
 */
export function runFallbackInterviewEvaluation(
  careerId: CareerId,
  mode: 'technical' | 'behavioral',
  questionPrompt: string,
  userAnswer: string
): { feedback: InterviewFeedback; score: number } {
  const lower = userAnswer.toLowerCase();
  const wordCount = userAnswer.trim().split(/\s+/).filter(Boolean).length;
  const matchedQuestion = INTERVIEW_BANK.find(
    (q) => q.careerId === careerId && q.mode === mode && q.prompt === questionPrompt
  );
  const signals = matchedQuestion?.keySignals ?? [
    'evidence',
    'step',
    'verify',
    'trade-off',
    'limitation',
  ];
  const matched = signals.filter((s) => lower.includes(s));

  const structureScore = wordCount >= 60 ? 3 : wordCount >= 25 ? 2 : 1;
  const reasoningScore =
    matched.length >= 4 ? 4 : matched.length >= 2 ? 3 : matched.length === 1 ? 2 : 1;
  const validationScore =
    lower.includes('test') || lower.includes('verify') || lower.includes('check')
      ? 3
      : 1;
  const clarityScore = wordCount >= 35 ? 3 : 2;

  const criterionScores = [
    {
      criterionId: 'answer_structure',
      score0to4: structureScore,
      evidenceQuote: userAnswer.slice(0, 120),
      rationale: `Non-AI heuristic: response length (${wordCount} words) provides ${structureScore >= 3 ? 'clear' : 'brief'} framing.`,
    },
    {
      criterionId: 'technical_reasoning',
      score0to4: reasoningScore,
      evidenceQuote: matched.length > 0 ? `Matched concepts: ${matched.join(', ')}` : '',
      rationale: `Non-AI heuristic matched ${matched.length}/${signals.length} domain concepts.`,
    },
    {
      criterionId: 'verification_mindset',
      score0to4: validationScore,
      evidenceQuote: '',
      rationale:
        validationScore >= 3
          ? 'Includes explicit verification or testing language.'
          : 'Add concrete verification or edge-case checks to strengthen your answer.',
    },
    {
      criterionId: 'clarity',
      score0to4: clarityScore,
      evidenceQuote: '',
      rationale: 'Keep explanations concise, sequential, and anchored in concrete evidence.',
    },
  ];

  const total = Math.round(
    ((structureScore / 4) * 0.25 +
      (reasoningScore / 4) * 0.35 +
      (validationScore / 4) * 0.2 +
      (clarityScore / 4) * 0.2) *
      100
  );

  return {
    feedback: {
      criterionScores,
      overallFeedback:
        'Evaluated via deterministic non-AI interview heuristic. Structure and key technical concepts were checked locally.',
      followUpQuestion:
        mode === 'technical'
          ? 'What single measurement or test would immediately falsify your primary assumption here?'
          : 'If you repeated that situation today, what guardrail would you put in place earlier?',
      improvementNotes: [
        matched.length < signals.length
          ? `Consider explicitly addressing: ${signals.filter((s) => !matched.includes(s)).slice(0, 3).join(', ')}.`
          : 'Good concept coverage—pair each claim with one concrete example from your project or lab.',
        'Keep a clear Context -> Action -> Verification arc.',
      ],
    },
    score: total,
  };
}

/**
 * Enriches JD requirements with explicit 4-way provenance separation:
 * assessed vs applied vs self-reported vs unverified.
 */
export function enrichJDAnalysisWithProvenance(
  analysis: JDAnalysisOutput,
  evidence: SkillEvidenceEntry[]
): JDAnalysisOutput {
  return {
    ...analysis,
    requirements: analysis.requirements.map((req) => {
      const skillEvidence = req.mappedSkillId
        ? evidence.filter((e) => e.skillId === req.mappedSkillId)
        : [];
      const assessedCount = skillEvidence.filter((e) => e.sourceType === 'assessed').length;
      const appliedCount = skillEvidence.filter((e) => e.sourceType === 'applied').length;
      const selfReportedCount = skillEvidence.filter(
        (e) => e.sourceType === 'self-reported'
      ).length;

      let primaryProvenance: 'assessed' | 'applied' | 'self-reported' | 'unverified' =
        'unverified';
      if (appliedCount > 0) {
        primaryProvenance = 'applied';
      } else if (assessedCount > 0) {
        primaryProvenance = 'assessed';
      } else if (selfReportedCount > 0 || req.evidenceStatus === 'self-reported-only') {
        primaryProvenance = 'self-reported';
      }

      return {
        ...req,
        primaryProvenance,
        assessedCount,
        appliedCount,
        selfReportedCount,
      };
    }),
  };
}

/**
 * Deterministic non-AI fallback for Job Description Matching.
 * Extracts lines/requirements from pasted JD text and compares against
 * assessed/applied evidence vs self-reported claims separately.
 */
export function runFallbackJDAnalysis(params: {
  pastedText: string;
  skills: SkillSnapshot[];
  evidence: SkillEvidenceEntry[];
}): JDAnalysisOutput {
  const lines = params.pastedText
    .split(/\n+/)
    .map((l) => l.replace(/^[\-\*\d\.\)\s]+/, '').trim())
    .filter((l) => l.length >= 12);

  const firstTitle =
    lines[0] && lines[0].length <= 90 ? lines[0] : 'Pasted Role Description';

  const requirementLines = lines.slice(1, 10);
  const candidates = requirementLines.length > 0 ? requirementLines : lines.slice(0, 6);

  const requirements: JDRequirement[] = candidates.slice(0, 8).map((reqText, idx) => {
    const lower = reqText.toLowerCase();

    // Find best matching skill definition by keyword overlap
    let bestSkillId: string | null = null;
    let bestOverlap = 0;

    for (const def of SKILL_DEFINITIONS) {
      const tokens = `${def.name} ${def.definition}`
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((t) => t.length >= 4);
      const hits = tokens.filter((t) => lower.includes(t)).length;
      if (hits > bestOverlap) {
        bestOverlap = hits;
        bestSkillId = def.id;
      }
    }

    const mappedSkill = bestOverlap >= 1 ? bestSkillId : null;
    const skillEvidence = mappedSkill
      ? params.evidence.filter((e) => e.skillId === mappedSkill)
      : [];
    const assessedEntries = skillEvidence.filter((e) => e.sourceType === 'assessed');
    const appliedEntries = skillEvidence.filter((e) => e.sourceType === 'applied');
    const assessedOrApplied = skillEvidence.filter(
      (e) => e.sourceType !== 'self-reported'
    );
    const selfOnly = skillEvidence.filter(
      (e) => e.sourceType === 'self-reported'
    );
    const snap = mappedSkill
      ? params.skills.find((s) => s.skillId === mappedSkill)
      : undefined;

    let evidenceStatus: JDRequirement['evidenceStatus'] = 'missing-evidence';
    if (assessedOrApplied.length > 0 && (snap?.currentLevel ?? 0) >= 60) {
      evidenceStatus = 'demonstrated-evidence';
    } else if (assessedOrApplied.length > 0) {
      evidenceStatus = 'developing-evidence';
    } else if (selfOnly.length > 0) {
      evidenceStatus = 'self-reported-only';
    }

    const primaryProvenance: JDRequirement['primaryProvenance'] =
      appliedEntries.length > 0
        ? 'applied'
        : assessedEntries.length > 0
          ? 'assessed'
          : selfOnly.length > 0
            ? 'self-reported'
            : 'unverified';

    const evidenceRefs = assessedOrApplied
      .slice(0, 2)
      .map((e) => `${e.originLabel} (${e.score}/100, ${e.sourceType})`)
      .concat(
        assessedOrApplied.length === 0 && selfOnly.length > 0
          ? [`Self-reported only (${selfOnly[0].score}/100)`]
          : []
      );

    return {
      requirement: reqText.slice(0, 220),
      importance: idx < 3 ? 'core' : 'preferred',
      mappedSkillId: mappedSkill,
      mappingConfidence: bestOverlap >= 2 ? 'direct' : bestOverlap === 1 ? 'uncertain' : 'unmapped',
      evidenceStatus,
      primaryProvenance,
      assessedCount: assessedEntries.length,
      appliedCount: appliedEntries.length,
      selfReportedCount: selfOnly.length,
      evidenceRefs,
      gapSummary:
        evidenceStatus === 'demonstrated-evidence'
          ? `Backed by ${appliedEntries.length} applied and ${assessedEntries.length} assessed evidence record(s) in your ledger.`
          : evidenceStatus === 'self-reported-only'
            ? 'Claimed during onboarding, but lacks assessed simulation or applied project evidence.'
            : 'No linked assessment or project artifact in your current ledger.',
      suggestedAction: mappedSkill
        ? `Complete an assessment or project task targeting "${SKILL_DEFINITIONS.find((d) => d.id === mappedSkill)?.name ?? mappedSkill}".`
        : 'Add a focused practice task or portfolio artifact addressing this specific requirement.',
    };
  });

  return {
    roleTitle: firstTitle,
    requirements:
      requirements.length > 0
        ? requirements
        : [
            {
              requirement: 'Paste bulleted technical requirements to extract skill mappings.',
              importance: 'contextual',
              mappedSkillId: null,
              mappingConfidence: 'unmapped',
              evidenceStatus: 'missing-evidence',
              primaryProvenance: 'unverified',
              assessedCount: 0,
              appliedCount: 0,
              selfReportedCount: 0,
              evidenceRefs: [],
              gapSummary: 'Input did not contain distinct requirement lines.',
              suggestedAction: 'Paste a full role description with responsibilities and qualifications.',
            },
          ],
    caveats:
      'Generated via deterministic non-AI keyword fallback from the pasted text only. Uncertain mappings are labeled explicitly and do not predict hiring outcomes.',
  };
}
