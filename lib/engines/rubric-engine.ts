import {
  CriterionScore,
  DiagnosticBreakdown,
  EvaluationOutput,
  EvaluationOutputSchema,
  RubricCriterion,
} from '@/lib/types/domain';
import { SimulationScenario } from '@/lib/data/simulations';

/**
 * Deterministic weighted rubric score:
 * Weighted score = sum((criterionScore / 4) * criterionWeight) * 100
 * Never trusts an AI-generated numeric total.
 */
export function calculateDeterministicWeightedScore(
  rubric: RubricCriterion[],
  criterionScores: CriterionScore[]
): number {
  const totalWeight = rubric.reduce((acc, c) => acc + c.weight, 0);
  if (totalWeight <= 0) return 0;

  let weightedSum = 0;
  for (const criterion of rubric) {
    const found = criterionScores.find((cs) => cs.criterionId === criterion.id);
    const boundedScore = found
      ? Math.max(0, Math.min(4, Math.round(found.score0to4)))
      : 0;
    const normalizedWeight = criterion.weight / totalWeight;
    weightedSum += (boundedScore / 4) * normalizedWeight;
  }

  return Math.round(weightedSum * 100);
}

/**
 * Deterministically derives the 6-point diagnostic breakdown from rubric criterion scores
 * so both AI and fallback evaluations guarantee structured diagnostic feedback.
 */
export function buildDiagnosticBreakdownFromScores(
  rubric: RubricCriterion[],
  criterionScores: CriterionScore[],
  improvementSuggestion: string,
  recommendedNextAction: string
): DiagnosticBreakdown {
  const enriched = rubric.map((r) => {
    const cs = criterionScores.find((c) => c.criterionId === r.id);
    return {
      criterion: r,
      score: cs?.score0to4 ?? 0,
      rationale: cs?.rationale ?? 'Criterion was not evidenced clearly in the submission.',
    };
  });

  const sortedByScoreDesc = [...enriched].sort((a, b) => b.score - a.score);
  const sortedByScoreAsc = [...enriched].sort((a, b) => a.score - b.score);

  const strongest = sortedByScoreDesc[0];
  const weakest = sortedByScoreAsc[0];

  const whatSucceeded =
    strongest && strongest.score >= 2
      ? `${strongest.criterion.name} (${strongest.score}/4): ${strongest.rationale}`.slice(0, 440)
      : 'Initial attempt recorded; foundational problem framing was initiated but requires deeper diagnostic evidence.';

  const whatFailed =
    weakest && weakest.score <= 2
      ? `${weakest.criterion.name} (${weakest.score}/4): ${weakest.rationale}`.slice(0, 440)
      : 'Minor precision gaps across higher-tier rubric descriptors (level 4 mastery criteria).';

  const rootCause = weakest
    ? `Submission did not fully satisfy the level-4 requirement for ${weakest.criterion.name}: "${weakest.criterion.descriptors[4]}"`.slice(
        0,
        440
      )
    : 'Reasoning stopped before providing falsifiable verification steps.';

  const whatToCheckNext = weakest
    ? `Verify ${weakest.criterion.name.toLowerCase()} by cross-checking observations against: ${weakest.criterion.description}`.slice(
        0,
        440
      )
    : 'Cross-check all telemetry observations against the validation checklist before finalizing root cause.';

  return {
    whatSucceeded,
    whatFailed,
    rootCause,
    whatToCheckNext,
    specificCorrection: improvementSuggestion.slice(0, 440),
    nextRecommendedAction: recommendedNextAction.slice(0, 440),
  };
}

function normalizeWhitespace(s: string): string {
  return s.toLowerCase().replace(/\s+/g, ' ').trim();
}

/**
 * Validates and repairs AI evaluation output against predefined rubric criterion IDs
 * so missing criteria or out-of-range scores cannot corrupt downstream calculations.
 * Enforces full-substring quote verification against the raw submission to prevent hallucinated quotes.
 */
export function validateAndNormalizeEvaluation(
  raw: unknown,
  rubric: RubricCriterion[],
  rawSubmission: string
): { ok: true; value: EvaluationOutput; score: number } | { ok: false; error: string } {
  const parsed = EvaluationOutputSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues.map((i) => i.message).join('; ') };
  }

  const normalizedSubmission = normalizeWhitespace(rawSubmission);
  const normalizedCriteria: CriterionScore[] = rubric.map((criterion) => {
    const match = parsed.data.criterionScores.find(
      (cs) => cs.criterionId === criterion.id
    );
    if (!match) {
      return {
        criterionId: criterion.id,
        score0to4: 0,
        evidenceQuote: '',
        rationale: 'Criterion was not evidenced clearly enough in the response.',
      };
    }

    // Strict full-quote verification: entire normalized quote must appear in normalized submission
    const quoteTrimmed = match.evidenceQuote.trim();
    const normalizedQuote = normalizeWhitespace(quoteTrimmed);
    const quotePresent =
      normalizedQuote.length >= 4 && normalizedSubmission.includes(normalizedQuote);

    return {
      criterionId: criterion.id,
      score0to4: Math.max(0, Math.min(4, Math.round(match.score0to4))),
      evidenceQuote: quotePresent ? quoteTrimmed : '',
      rationale: match.rationale,
    };
  });

  const diagnosticBreakdown =
    parsed.data.diagnosticBreakdown ??
    buildDiagnosticBreakdownFromScores(
      rubric,
      normalizedCriteria,
      parsed.data.improvementSuggestion,
      parsed.data.recommendedNextAction
    );

  const normalizedOutput: EvaluationOutput = {
    ...parsed.data,
    criterionScores: normalizedCriteria,
    diagnosticBreakdown,
  };

  const score = calculateDeterministicWeightedScore(rubric, normalizedCriteria);
  return { ok: true, value: normalizedOutput, score };
}

/**
 * Non-AI deterministic fallback evaluator used ONLY when the AI gateway is unavailable
 * or returns malformed output after retries. Always explicitly labeled as fallback.
 */
export function runDeterministicFallbackEvaluation(
  scenario: SimulationScenario,
  rawSubmission: string,
  selectedHypotheses: string[] = []
): { output: EvaluationOutput; score: number } {
  const text = rawSubmission.trim();
  const lower = text.toLowerCase();
  const wordCount = text.split(/\s+/).filter(Boolean).length;

  const criterionScores: CriterionScore[] = scenario.rubric.map((criterion) => {
    const keywords = scenario.fallbackKeywords[criterion.id] ?? [];
    const matchedKeywords = keywords.filter((kw) => lower.includes(kw));

    let score0to4 = 0;
    if (wordCount < 12) {
      score0to4 = matchedKeywords.length > 0 ? 1 : 0;
    } else if (matchedKeywords.length === 0) {
      score0to4 = wordCount > 35 ? 1 : 0;
    } else if (matchedKeywords.length === 1) {
      score0to4 = 2;
    } else if (matchedKeywords.length === 2 || matchedKeywords.length === 3) {
      score0to4 = 3;
    } else {
      score0to4 = 4;
    }

    // Hypothesis selection alignment boost only if written reasoning exists
    if (
      criterion.id === 'fault_identification' &&
      selectedHypotheses.length >= 2 &&
      wordCount >= 20 &&
      score0to4 < 4
    ) {
      score0to4 = Math.min(4, score0to4 + 1);
    }

    const excerpt =
      text.length > 0 ? text.slice(0, Math.min(140, text.length)) : '';

    return {
      criterionId: criterion.id,
      score0to4,
      evidenceQuote: matchedKeywords.length > 0 ? excerpt : '',
      rationale:
        matchedKeywords.length > 0
          ? `Non-AI rubric check matched ${matchedKeywords.length} domain signal(s): ${matchedKeywords.slice(0, 4).join(', ')}.`
          : `Non-AI rubric check found limited explicit coverage of ${criterion.name.toLowerCase()}.`,
    };
  });

  const sortedLow = [...criterionScores].sort((a, b) => a.score0to4 - b.score0to4);
  const weakest = scenario.rubric.find((r) => r.id === sortedLow[0]?.criterionId);
  const strongest = scenario.rubric.find(
    (r) => r.id === sortedLow[sortedLow.length - 1]?.criterionId
  );

  const improvementSuggestion = weakest
    ? `Strengthen "${weakest.name}": ${weakest.descriptors[4]}`
    : 'Add step-by-step diagnostic evidence and explicit validation criteria.';

  const recommendedNextAction = weakest
    ? `Review the rubric target for ${weakest.name} and practice an applied task in your roadmap.`
    : 'Proceed to Skill Intelligence to review updated priorities.';

  const diagnosticBreakdown = buildDiagnosticBreakdownFromScores(
    scenario.rubric,
    criterionScores,
    improvementSuggestion,
    recommendedNextAction
  );

  const output: EvaluationOutput = {
    criterionScores,
    overallFeedback:
      'Evaluated using the deterministic non-AI rubric fallback (keyword and structural signal check). Use the rubric descriptors to verify reasoning depth and technical accuracy.',
    strengths: strongest
      ? [`Strongest signal in ${strongest.name} (${sortedLow[sortedLow.length - 1]?.score0to4 ?? 0}/4).`]
      : [],
    gaps: weakest
      ? [`Weakest coverage in ${weakest.name} (${sortedLow[0]?.score0to4 ?? 0}/4).`]
      : [],
    improvementSuggestion,
    recommendedNextAction,
    uncertaintyFlag: true,
    uncertaintyReason:
      'Assessed by non-AI fallback heuristic while AI evaluator was unavailable; treat score as provisional.',
    diagnosticBreakdown,
  };

  const score = calculateDeterministicWeightedScore(scenario.rubric, criterionScores);
  return { output, score };
}
