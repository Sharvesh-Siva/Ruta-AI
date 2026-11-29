'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  History,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { SimulationScenario } from '@/lib/data/simulations';
import { ScenarioDiagram } from '@/components/simulation/ScenarioDiagram';
import { useWorkspace } from '@/components/providers/WorkspaceProvider';
import { EvaluationMode, EvaluationOutput, TrialReflection } from '@/lib/types/domain';

interface Props {
  scenario: SimulationScenario;
  isTrialMode?: boolean;
}

export function SimulationWorkspace({ scenario, isTrialMode = false }: Props) {
  const { state, recordSimulationEvaluation, updateTrialReflection } = useWorkspace();
  const draftStorageKey = `ruta_draft_${isTrialMode ? 'trial' : 'sim'}_${scenario.id}`;

  const [rawSubmission, setRawSubmission] = useState('');
  const [selectedHypotheses, setSelectedHypotheses] = useState<string[]>([]);
  const [revealedHints, setRevealedHints] = useState<number>(0);
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [mobileStep, setMobileStep] = useState<'briefing' | 'workspace'>('briefing');
  const [showRubric, setShowRubric] = useState(false);

  const [latestResult, setLatestResult] = useState<{
    deterministicScore: number;
    evaluationMode: EvaluationMode;
    evaluatorOutput: EvaluationOutput;
    fallbackReason?: string;
    attemptNumber: number;
  } | null>(null);

  // Post-trial self-reported reflection state
  const existingTrial = state.trials.find((t) => t.careerId === scenario.careerId);
  const [reflection, setReflection] = useState<TrialReflection>({
    difficultyExperienced: existingTrial?.reflection?.difficultyExperienced ?? 3,
    interestRating: existingTrial?.reflection?.interestRating ?? 4,
    confidenceRating: existingTrial?.reflection?.confidenceRating ?? 3,
    takeawayNote: existingTrial?.reflection?.takeawayNote ?? '',
  });
  const [reflectionSaved, setReflectionSaved] = useState(false);

  // Restore local draft on mount so work survives reload or failed API call
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const id = window.requestAnimationFrame(() => {
      try {
        const raw = window.localStorage.getItem(draftStorageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (typeof parsed.rawSubmission === 'string') setRawSubmission(parsed.rawSubmission);
          if (Array.isArray(parsed.selectedHypotheses)) {
            setSelectedHypotheses(parsed.selectedHypotheses);
          }
        }
      } catch {
        // ignore storage errors
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, [draftStorageKey]);

  // Save draft continuously
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        draftStorageKey,
        JSON.stringify({ rawSubmission, selectedHypotheses })
      );
    } catch {
      // ignore
    }
  }, [draftStorageKey, rawSubmission, selectedHypotheses]);

  const historicalAttempts = state.assessments.filter(
    (a) => a.simulationId === scenario.id
  );

  const toggleHypothesis = (id: string) => {
    setSelectedHypotheses((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (rawSubmission.trim().length < 20) {
      setErrorMsg(
        'Please write at least 20 characters explaining your diagnosis, reasoning, and validation steps.'
      );
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/ai/evaluate-simulation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          simulationId: scenario.id,
          rawSubmission,
          selectedHypotheses,
          allowFallback: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Evaluation request failed.');
      }

      const saved = await recordSimulationEvaluation({
        simulationId: scenario.id,
        careerId: scenario.careerId,
        rawSubmission,
        selectedHypotheses,
        rubricVersion: data.rubricVersion,
        deterministicScore: data.deterministicScore,
        evaluationMode: data.evaluationMode,
        evaluatorOutput: data.evaluatorOutput,
        isTrial: isTrialMode,
        hintsUsed: revealedHints,
        reflection: isTrialMode ? reflection : undefined,
      });

      setLatestResult({
        deterministicScore: saved.deterministicScore,
        evaluationMode: saved.evaluationMode,
        evaluatorOutput: saved.evaluatorOutput,
        fallbackReason: data.fallbackReason,
        attemptNumber: saved.attemptNumber,
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? `${err.message} Your draft has been preserved—you can retry safely.`
          : 'Network or evaluation error. Your draft is preserved.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveReflection = async () => {
    await updateTrialReflection(scenario.careerId, reflection);
    setReflectionSaved(true);
    setTimeout(() => setReflectionSaved(false), 3000);
  };

  return (
    <div className="bg-[#24143D] text-white min-h-[calc(100vh-4rem)]">
      {/* Compact Mission Header */}
      <div className="border-b border-white/16 bg-[#170C29]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs text-[#E4D7FF]/80">
              <Link
                href={isTrialMode ? '/crossroads' : '/journey'}
                className="inline-flex items-center gap-1 hover:text-white transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {isTrialMode ? 'Career Crossroads' : 'My Journey'}
              </Link>
              <span aria-hidden="true">·</span>
              <span>{scenario.subtitle}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">~{scenario.estimatedMinutes} min</span>
              <span aria-hidden="true">·</span>
              <span>{scenario.difficultyLabel}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold font-display text-white">
              {scenario.title}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowRubric((v) => !v)}
              className="px-3 py-2 text-xs font-medium rounded-md border border-white/20 text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              {showRubric ? 'Hide Rubric' : 'View Grading Rubric'}
            </button>
            <div className="text-xs text-[#E4D7FF]/80 font-mono-tabular">
              Attempts: {historicalAttempts.length}
            </div>
          </div>
        </div>

        {/* Collapsible Rubric Matrix */}
        {showRubric && (
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pb-5">
            <div className="rounded-lg border border-white/16 bg-[#311B52] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#E4D7FF]">
                <span className="font-semibold text-white">
                  Predefined Rubric ({scenario.rubricVersion})
                </span>
                <span>
                  Formula: Weighted score = Σ((score 0–4 ÷ 4) × weight) × 100 (computed deterministically in code)
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {scenario.rubric.map((c) => (
                  <div key={c.id} className="rounded border border-white/16 bg-[#170C29] p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#EDE4FF]">
                      <span>{c.name}</span>
                      <span className="font-mono-tabular">{(c.weight * 100).toFixed(0)}%</span>
                    </div>
                    <p className="text-xs text-[#E4D7FF]/85 leading-relaxed">{c.description}</p>
                    <p className="text-[11px] text-[#E4D7FF]/65">4/4: {c.descriptors[4]}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Sequential Switcher */}
      <div className="lg:hidden border-b border-white/16 bg-[#24143D] px-4 py-2.5 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setMobileStep('briefing')}
          className={`flex-1 py-2 text-xs font-semibold rounded-md min-h-[40px] ${
            mobileStep === 'briefing'
              ? 'bg-[#EDE4FF] text-[#302044]'
              : 'bg-white/10 text-[#E4D7FF]'
          }`}
        >
          1. Briefing &amp; Observations
        </button>
        <button
          type="button"
          onClick={() => setMobileStep('workspace')}
          className={`flex-1 py-2 text-xs font-semibold rounded-md min-h-[40px] ${
            mobileStep === 'workspace'
              ? 'bg-[#EDE4FF] text-[#302044]'
              : 'bg-white/10 text-[#E4D7FF]'
          }`}
        >
          2. Response &amp; Evaluation
        </button>
      </div>

      {/* Main Split Workspace */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Zone: Briefing, Observations, Schematic & Artifacts */}
        <section
          aria-label="Scenario briefing and technical observations"
          className={`lg:col-span-6 space-y-5 ${
            mobileStep === 'briefing' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="rounded-lg border border-white/16 bg-[#311B52]/80 p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#EDE4FF]">Mission Briefing</h2>
            <p className="text-sm text-white/95 leading-relaxed">{scenario.briefing}</p>
            <ul className="space-y-1.5 text-xs text-[#E4D7FF]/85 pt-2 border-t border-white/16">
              {scenario.contextFacts.map((fact) => (
                <li key={fact} className="leading-relaxed">
                  • {fact}
                </li>
              ))}
            </ul>
          </div>

          <ScenarioDiagram careerId={scenario.careerId} />

          {/* Structured Observations Grid */}
          <div className="grid grid-cols-2 gap-3">
            {scenario.observations.map((obs) => (
              <div
                key={obs.label}
                className="rounded-lg border border-white/16 bg-[#170C29] p-3.5 space-y-1"
              >
                <div className="text-[11px] text-[#E4D7FF]/70">{obs.label}</div>
                <div className="text-sm font-semibold font-mono-tabular text-white">
                  {obs.value}
                </div>
                <div className="text-[11px] text-[#E4D7FF]/65">{obs.note}</div>
              </div>
            ))}
          </div>

          {/* Code / Telemetry Artifact */}
          <div className="rounded-lg border border-white/16 bg-[#170C29] overflow-hidden">
            <div className="px-4 py-2.5 border-b border-white/16 text-xs font-medium text-[#E4D7FF]">
              {scenario.artifactTitle}
            </div>
            <pre className="p-4 text-xs font-mono-tabular text-[#EDE4FF] overflow-x-auto leading-relaxed whitespace-pre-wrap">
              {scenario.artifactBody}
            </pre>
          </div>

          {/* Mobile Continue Button */}
          <div className="lg:hidden pt-2">
            <button
              type="button"
              onClick={() => setMobileStep('workspace')}
              className="w-full py-3 rounded-md bg-[#EDE4FF] text-[#302044] font-semibold text-sm flex items-center justify-center gap-2"
            >
              Continue to Response Workspace
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* Right Zone: Hypotheses, Hints, Response Editor, Evaluation & Results */}
        <section
          aria-label="Response workspace and rubric evaluation"
          className={`lg:col-span-6 space-y-5 ${
            mobileStep === 'workspace' ? 'block' : 'hidden lg:block'
          }`}
        >
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Hypothesis Multi-Select */}
            <div className="rounded-lg border border-white/16 bg-[#311B52]/80 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">
                  1. Select Plausible Root-Cause Hypotheses
                </h2>
                <span className="text-xs text-[#E4D7FF]/70">Multi-select</span>
              </div>
              <div className="space-y-2">
                {scenario.hypotheses.map((hyp) => {
                  const checked = selectedHypotheses.includes(hyp.id);
                  return (
                    <label
                      key={hyp.id}
                      className={`flex items-start gap-3 p-3 rounded-md border text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'border-[#EDE4FF] bg-[#673AB7]/40 text-white'
                          : 'border-white/16 bg-[#170C29]/80 text-[#E4D7FF] hover:border-white/30'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleHypothesis(hyp.id)}
                        className="mt-0.5 accent-[#7E57C2]"
                      />
                      <span>{hyp.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Scaffolded Hints (tracked without unfair penalty) */}
            <div className="rounded-lg border border-white/16 bg-[#170C29] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-[#E4D7FF]">
                  <HelpCircle className="w-4 h-4 text-[#E8B56A]" />
                  <span>
                    Scaffolded Hints ({revealedHints}/{scenario.hints.length} viewed · tracked neutrally)
                  </span>
                </div>
                {revealedHints < scenario.hints.length && (
                  <button
                    type="button"
                    onClick={() => setRevealedHints((h) => h + 1)}
                    className="px-3 py-1.5 text-xs font-medium rounded border border-[#E8B56A]/50 text-[#E8B56A] hover:bg-[#E8B56A]/10 transition-colors cursor-pointer"
                  >
                    Reveal Next Hint
                  </button>
                )}
              </div>
              {revealedHints > 0 && (
                <ul className="space-y-2 text-xs text-[#E4D7FF] pt-2 border-t border-white/16">
                  {scenario.hints.slice(0, revealedHints).map((hint, i) => (
                    <li key={i} className="leading-relaxed">
                      Hint {i + 1}: {hint}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Response Editor */}
            <div className="rounded-lg border border-white/16 bg-[#311B52]/80 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <label htmlFor="sim-response" className="text-sm font-semibold text-white">
                  2. Diagnostic Reasoning, Fix &amp; Validation Strategy
                </label>
                <span className="text-[11px] text-[#E4D7FF]/70 font-mono-tabular">
                  {rawSubmission.length}/8000 · Auto-saved locally
                </span>
              </div>
              <textarea
                id="sim-response"
                rows={8}
                maxLength={8000}
                value={rawSubmission}
                onChange={(e) => setRawSubmission(e.target.value)}
                placeholder={scenario.promptPlaceholder}
                className="w-full rounded-md border border-white/20 bg-[#170C29] p-3.5 text-sm text-white placeholder:text-white/40 focus:border-[#EDE4FF] focus:outline-none leading-relaxed"
              />

              {/* Self-check validation list */}
              <div className="pt-2 space-y-1.5">
                <p className="text-xs font-medium text-[#E4D7FF]">Pre-submission checklist:</p>
                {scenario.validationChecklist.map((item, idx) => (
                  <label
                    key={item}
                    className="flex items-center gap-2.5 text-xs text-[#E4D7FF]/85 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={!!checkedItems[idx]}
                      onChange={(e) =>
                        setCheckedItems((prev) => ({ ...prev, [idx]: e.target.checked }))
                      }
                      className="accent-[#7E57C2]"
                    />
                    <span>{item}</span>
                  </label>
                ))}
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-md border border-[#E8B56A] bg-[#E8B56A]/15 p-3.5 text-xs text-[#E8B56A] flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleSubmit()}
                  className="inline-flex items-center gap-1 underline font-semibold shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setMobileStep('briefing')}
                className="lg:hidden px-4 py-2.5 rounded-md border border-white/20 text-xs font-medium text-white"
              >
                Back to Briefing
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="ml-auto inline-flex items-center gap-2 px-5 py-3 rounded-md bg-[#EDE4FF] text-[#302044] text-sm font-semibold hover:bg-white disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Evaluating Against Rubric...
                  </>
                ) : (
                  <>
                    Submit for Structured Evaluation
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Structured Evaluation Results */}
          {latestResult && (
            <div
              aria-live="polite"
              className="rounded-lg border border-[#EDE4FF]/40 bg-[#170C29] p-5 space-y-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/16 pb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#E4D7FF]">
                    <CheckCircle2 className="w-4 h-4 text-[#EDE4FF]" />
                    <span>Attempt #{latestResult.attemptNumber} Recorded to Evidence Ledger</span>
                  </div>
                  <h3 className="text-lg font-bold font-display text-white mt-1">
                    Deterministic Weighted Score:{' '}
                    <span className="font-mono-tabular text-[#EDE4FF]">
                      {latestResult.deterministicScore}/100
                    </span>
                  </h3>
                </div>
                <div className="text-right text-xs">
                  <div className="font-semibold text-white">
                    {latestResult.evaluationMode === 'ai'
                      ? 'AI Rubric Feedback + Deterministic Score'
                      : 'Fallback Evaluator · Non-AI Heuristic'}
                  </div>
                  <div className="text-[#E4D7FF]/70">Rubric {scenario.rubricVersion}</div>
                </div>
              </div>

              {latestResult.evaluationMode === 'fallback' && (
                <div className="rounded-md border border-[#E8B56A]/60 bg-[#E8B56A]/10 p-3 text-xs text-[#E8B56A]">
                  AI service fallback active ({latestResult.fallbackReason || 'key unavailable'}). Score was calculated using deterministic keyword and rubric coverage checks—not AI-generated.
                </div>
              )}

              {latestResult.evaluatorOutput.uncertaintyFlag && (
                <div className="rounded-md border border-white/16 bg-white/5 p-3 text-xs text-[#E4D7FF]">
                  <span className="font-semibold text-[#E8B56A]">Assessor Uncertainty Note: </span>
                  {latestResult.evaluatorOutput.uncertaintyReason ||
                    'Submission was brief or ambiguous; treat estimate as provisional.'}
                </div>
              )}

              <p className="text-sm text-white/95 leading-relaxed">
                {latestResult.evaluatorOutput.overallFeedback}
              </p>

              {/* 6-Point Structured Diagnostic Breakdown */}
              {latestResult.evaluatorOutput.diagnosticBreakdown && (
                <div className="rounded-md border border-white/16 bg-[#24143D] p-4 space-y-3">
                  <h4 className="text-xs font-semibold text-[#EDE4FF]">
                    Structured Diagnostic Breakdown
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="space-y-1">
                      <span className="font-semibold text-[#EDE4FF]">1. What Succeeded:</span>
                      <p className="text-[#E4D7FF]/90 leading-relaxed">
                        {latestResult.evaluatorOutput.diagnosticBreakdown.whatSucceeded}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <span className="font-semibold text-[#E8B56A]">2. What Failed:</span>
                      <p className="text-[#E4D7FF]/90 leading-relaxed">
                        {latestResult.evaluatorOutput.diagnosticBreakdown.whatFailed}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <span className="font-semibold text-[#EDE4FF]">3. Root Cause:</span>
                      <p className="text-[#E4D7FF]/90 leading-relaxed">
                        {latestResult.evaluatorOutput.diagnosticBreakdown.rootCause}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <span className="font-semibold text-[#EDE4FF]">4. What to Check Next:</span>
                      <p className="text-[#E4D7FF]/90 leading-relaxed">
                        {latestResult.evaluatorOutput.diagnosticBreakdown.whatToCheckNext}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <span className="font-semibold text-[#EDE4FF]">5. Specific Correction:</span>
                      <p className="text-[#E4D7FF]/90 leading-relaxed">
                        {latestResult.evaluatorOutput.diagnosticBreakdown.specificCorrection}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <span className="font-semibold text-[#EDE4FF]">6. Next Recommended Action:</span>
                      <p className="text-[#E4D7FF]/90 leading-relaxed">
                        {latestResult.evaluatorOutput.diagnosticBreakdown.nextRecommendedAction}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Criterion Breakdown */}
              <div className="space-y-3">
                <h4 className="text-xs font-semibold text-[#E4D7FF]">
                  Criterion Breakdown (0–4 Scale)
                </h4>
                <div className="space-y-2.5">
                  {scenario.rubric.map((crit) => {
                    const cs = latestResult.evaluatorOutput.criterionScores.find(
                      (x) => x.criterionId === crit.id
                    );
                    const scoreVal = cs?.score0to4 ?? 0;
                    return (
                      <div
                        key={crit.id}
                        className="rounded border border-white/16 bg-[#311B52]/80 p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-white">
                            {crit.name} ({(crit.weight * 100).toFixed(0)}%)
                          </span>
                          <span className="font-mono-tabular font-semibold text-[#EDE4FF]">
                            {scoreVal} / 4
                          </span>
                        </div>
                        <p className="text-xs text-[#E4D7FF]/90">{cs?.rationale}</p>
                        {cs?.evidenceQuote && (
                          <p className="text-[11px] font-mono-tabular text-[#EDE4FF]/90 bg-black/25 px-2.5 py-1.5 rounded">
                            Verified submission excerpt: &ldquo;{cs.evidenceQuote}&rdquo;
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2 border-t border-white/16">
                <div>
                  <h5 className="font-semibold text-[#EDE4FF] mb-1">Strengths</h5>
                  <ul className="space-y-1 text-[#E4D7FF]/90">
                    {latestResult.evaluatorOutput.strengths.map((s, idx) => (
                      <li key={idx}>• {s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h5 className="font-semibold text-[#E8B56A] mb-1">Gaps &amp; Next Step</h5>
                  <ul className="space-y-1 text-[#E4D7FF]/90">
                    {latestResult.evaluatorOutput.gaps.map((g, idx) => (
                      <li key={idx}>• {g}</li>
                    ))}
                  </ul>
                  <p className="mt-2 text-white/95">
                    Next: {latestResult.evaluatorOutput.recommendedNextAction}
                  </p>
                </div>
              </div>

              {/* Post-Trial Self-Reported Reflection (separate from assessment score) */}
              {isTrialMode && (
                <div className="rounded-md border border-white/16 bg-[#311B52] p-4 space-y-3">
                  <div>
                    <h4 className="text-xs font-semibold text-white">
                      Post-Trial Self-Reflection (Recorded Separately from Performance)
                    </h4>
                    <p className="text-[11px] text-[#E4D7FF]/75">
                      Interest and confidence help compare careers honestly without altering your assessed score.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <label className="space-y-1 block">
                      <span className="text-[#E4D7FF]">Difficulty (1–5)</span>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        value={reflection.difficultyExperienced}
                        onChange={(e) =>
                          setReflection((r) => ({
                            ...r,
                            difficultyExperienced: Number(e.target.value) as 1 | 2 | 3 | 4 | 5,
                          }))
                        }
                        className="w-full accent-[#EDE4FF]"
                      />
                      <span className="font-mono-tabular">{reflection.difficultyExperienced}/5</span>
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-[#E4D7FF]">Interest in this work (1–5)</span>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        value={reflection.interestRating}
                        onChange={(e) =>
                          setReflection((r) => ({
                            ...r,
                            interestRating: Number(e.target.value) as 1 | 2 | 3 | 4 | 5,
                          }))
                        }
                        className="w-full accent-[#EDE4FF]"
                      />
                      <span className="font-mono-tabular">{reflection.interestRating}/5</span>
                    </label>
                    <label className="space-y-1 block">
                      <span className="text-[#E4D7FF]">Confidence after trial (1–5)</span>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        value={reflection.confidenceRating}
                        onChange={(e) =>
                          setReflection((r) => ({
                            ...r,
                            confidenceRating: Number(e.target.value) as 1 | 2 | 3 | 4 | 5,
                          }))
                        }
                        className="w-full accent-[#EDE4FF]"
                      />
                      <span className="font-mono-tabular">{reflection.confidenceRating}/5</span>
                    </label>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <input
                      type="text"
                      maxLength={300}
                      value={reflection.takeawayNote}
                      onChange={(e) =>
                        setReflection((r) => ({ ...r, takeawayNote: e.target.value }))
                      }
                      placeholder="Optional note on what surprised you or felt engaging..."
                      className="flex-1 min-w-[220px] rounded border border-white/20 bg-[#170C29] px-3 py-2 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={handleSaveReflection}
                      className="px-4 py-2 rounded bg-white text-[#302044] text-xs font-semibold hover:bg-white/90 cursor-pointer"
                    >
                      {reflectionSaved ? 'Reflection Saved' : 'Save Reflection'}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/skills"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#EDE4FF] text-[#302044] text-xs font-semibold hover:bg-white"
                >
                  Inspect Updated Skill Gap
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/roadmap"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-white/20 text-xs font-medium text-white hover:bg-white/10"
                >
                  View Adapted Roadmap
                </Link>
                {isTrialMode && (
                  <Link
                    href="/crossroads/results"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-white/20 text-xs font-medium text-white hover:bg-white/10"
                  >
                    Compare Career Trials
                  </Link>
                )}
              </div>
            </div>
          )}

          {/* Preserved Historical Attempts */}
          {historicalAttempts.length > 0 && (
            <HistoricalAttemptsPanel attempts={historicalAttempts} />
          )}
        </section>
      </div>
    </div>
  );
}

function HistoricalAttemptsPanel({
  attempts,
}: {
  attempts: ReturnType<typeof useWorkspace>['state']['assessments'];
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-lg border border-white/16 bg-[#170C29] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-4 py-3 flex items-center justify-between text-xs font-medium text-[#E4D7FF] hover:bg-white/5 cursor-pointer"
      >
        <span className="inline-flex items-center gap-2">
          <History className="w-4 h-4 text-[#EDE4FF]" />
          Preserved Attempt History ({attempts.length})
        </span>
        {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>
      {open && (
        <div className="border-t border-white/16 divide-y divide-white/16">
          {attempts.map((a) => (
            <div key={a.assessmentId} className="p-4 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">
                  Attempt #{a.attemptNumber} · {a.evaluationMode === 'ai' ? 'AI Rubric' : 'Fallback Heuristic'}
                </span>
                <span className="font-mono-tabular text-[#EDE4FF] font-semibold">
                  {a.deterministicScore}/100
                </span>
              </div>
              <p className="text-[#E4D7FF]/70">
                {new Date(a.createdAt).toLocaleString()} · Rubric {a.rubricVersion}
              </p>
              <p className="text-[#E4D7FF]/90 line-clamp-2">{a.rawSubmission}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
