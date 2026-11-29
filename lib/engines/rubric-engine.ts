import {
  CriterionScore,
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
 * Validates and repairs AI evaluation output against predefined rubric criterion IDs
 * so missing criteria or out-of-range scores cannot corrupt downstream calculations.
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

  const normalizedSubmission = rawSubmission.toLowerCase();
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

    // Guardrail: verify quote appears in submission or flag as paraphrase without inventing quotes
    const quoteTrimmed = match.evidenceQuote.trim();
    const quotePresent =
      quoteTrimmed.length > 0 &&
      normalizedSubmission.includes(quoteTrimmed.toLowerCase().slice(0, 24));

    return {
      criterionId: criterion.id,
      score0to4: Math.max(0, Math.min(4, Math.round(match.score0to4))),
      evidenceQuote: quotePresent ? quoteTrimmed : '',
      rationale: match.rationale,
    };
  });

  const normalizedOutput: EvaluationOutput = {
    ...parsed.data,
    criterionScores: normalizedCriteria,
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
      text.length > 0
        ? text.slice(0, Math.min(140, text.length)) + (text.length > 140 ? '...' : '')
        : '';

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
    improvementSuggestion: weakest
      ? `Strengthen "${weakest.name}": ${weakest.descriptors[4]}`
      : 'Add step-by-step diagnostic evidence and explicit validation criteria.',
    recommendedNextAction: weakest
      ? `Review the rubric target for ${weakest.name} and practice an applied task in your roadmap.`
      : 'Proceed to Skill Intelligence to review updated priorities.',
    uncertaintyFlag: true,
    uncertaintyReason:
      'Assessed by non-AI fallback heuristic while AI evaluator was unavailable; treat score as provisional.',
  };

  const score = calculateDeterministicWeightedScore(scenario.rubric, criterionScores);
  return { output, score };
}
