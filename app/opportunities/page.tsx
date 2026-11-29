'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Briefcase, CheckCircle2, Loader2, MessageSquare, FileCheck2 } from 'lucide-react';
import { useWorkspace } from '@/components/providers/WorkspaceProvider';
import { CAREER_LIST } from '@/lib/data/careers';
import { INTERVIEW_BANK } from '@/lib/data/projects';
import { CareerId, InterviewSession, JobMatchAnalysis } from '@/lib/types/domain';

const SAMPLE_JD = `Junior Embedded Systems Intern
Responsibilities:
- Bring up and debug I2C and SPI sensors on ESP32 microcontrollers at 3.3V logic
- Use multimeter and oscilloscope/logic analyzer to isolate power rail or pull-up bus faults
- Write non-blocking C/C++ sensor drivers with explicit error handling and bus recovery
- Document hardware validation test runs and bench limitations clearly`;

export default function OpportunityReadinessPage() {
  const {
    state,
    activeCareer,
    saveInterviewSession,
    saveJobMatchAnalysis,
  } = useWorkspace();

  const [tab, setTab] = useState<'jd' | 'interview' | 'portfolio'>('jd');

  // JD Matcher State
  const [jdText, setJdText] = useState('');
  const [jdLoading, setJdLoading] = useState(false);
  const [jdError, setJdError] = useState<string | null>(null);
  const [latestMatch, setLatestMatch] = useState<JobMatchAnalysis | null>(
    state.jobMatches[0] ?? null
  );

  // Interview Simulator State
  const [intCareer, setIntCareer] = useState<CareerId>(activeCareer);
  const [intMode, setIntMode] = useState<'technical' | 'behavioral'>('technical');
  const [intAnswer, setIntAnswer] = useState('');
  const [intLoading, setIntLoading] = useState(false);
  const [intError, setIntError] = useState<string | null>(null);
  const [latestInterview, setLatestInterview] = useState<InterviewSession | null>(
    state.interviews[0] ?? null
  );

  const activeQuestion =
    INTERVIEW_BANK.find((q) => q.careerId === intCareer && q.mode === intMode) ??
    INTERVIEW_BANK[0];

  const handleAnalyzeJD = async (e: React.FormEvent) => {
    e.preventDefault();
    if (jdText.trim().length < 20) {
      setJdError('Paste at least 20 characters of a real job description.');
      return;
    }
    setJdLoading(true);
    setJdError(null);
    try {
      const res = await fetch('/api/ai/analyze-jd', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pastedText: jdText,
          skillsSummary: state.skills.map((s) => ({
            skillId: s.skillId,
            currentLevel: s.currentLevel,
            status: s.status,
          })),
          evidenceSummary: state.evidence.map((ev) => ({
            skillId: ev.skillId,
            sourceType: ev.sourceType,
            originLabel: ev.originLabel,
            score: ev.score,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'JD analysis failed.');

      const uid = state.profile?.uid ?? 'guest-local';
      const match: JobMatchAnalysis = {
        matchId: `jd-${Date.now()}`,
        uid,
        roleTitle: data.analysis.roleTitle,
        pastedText: jdText,
        sourceAttribution: 'User-pasted job description text (no external scraping)',
        requirements: data.analysis.requirements,
        caveats: data.analysis.caveats,
        evaluationMode: data.evaluationMode,
        createdAt: new Date().toISOString(),
      };
      await saveJobMatchAnalysis(match);
      setLatestMatch(match);
    } catch (err) {
      setJdError(err instanceof Error ? err.message : 'Unable to analyze job description.');
    } finally {
      setJdLoading(false);
    }
  };

  const handleSubmitInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (intAnswer.trim().length < 15) {
      setIntError('Please write at least 15 characters for your interview answer.');
      return;
    }
    setIntLoading(true);
    setIntError(null);
    try {
      const res = await fetch('/api/ai/evaluate-interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          careerId: intCareer,
          mode: intMode,
          questionPrompt: activeQuestion.prompt,
          userAnswer: intAnswer,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Interview evaluation failed.');

      const uid = state.profile?.uid ?? 'guest-local';
      const session: InterviewSession = {
        sessionId: `int-${Date.now()}`,
        uid,
        careerId: intCareer,
        mode: intMode,
        questionPrompt: activeQuestion.prompt,
        followUpQuestion: data.feedbackOutput.followUpQuestion,
        userAnswer: intAnswer,
        feedbackOutput: data.feedbackOutput,
        deterministicScore: data.deterministicScore,
        evaluationMode: data.evaluationMode,
        createdAt: new Date().toISOString(),
      };
      await saveInterviewSession(session);
      setLatestInterview(session);
    } catch (err) {
      setIntError(err instanceof Error ? err.message : 'Unable to evaluate interview answer.');
    } finally {
      setIntLoading(false);
    }
  };

  const completedTasks = state.projects.flatMap((p) =>
    p.tasks.filter((t) => t.status === 'completed')
  );
  const portfolioChecks = [
    {
      label: 'Problem statement & project constraints defined',
      met: state.projects.length > 0,
      detail: state.projects[0]?.objective || 'Create a constrained project in Project Studio.',
    },
    {
      label: 'Design & architecture deliverable submitted',
      met: completedTasks.length >= 1,
      detail: `${completedTasks.length} completed task deliverable(s) recorded.`,
    },
    {
      label: 'Validation & testing evidence recorded',
      met: state.assessments.length > 0 || completedTasks.length >= 2,
      detail: `${state.assessments.length} rubric assessment(s) in ledger.`,
    },
    {
      label: 'Limitations & uncertainty documented honestly',
      met: state.trials.some((t) => !!t.reflection) || state.jobMatches.length > 0,
      detail: 'Recorded via trial reflections or JD gap review.',
    },
  ];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#151A23]/10 pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#0F766E]">
            Opportunity Readiness · Evidence-Grounded Prep
          </p>
          <h1 className="font-display text-3xl font-bold text-[#151A23]">
            Job Description Matcher, Interview &amp; Portfolio Checks
          </h1>
          <p className="text-sm text-[#151A23]/75">
            Compare pasted job descriptions directly against your evidence ledger (separating verified/assessed proof from self-reported claims) and practice structured interviews.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Opportunity readiness tools"
          className="inline-flex items-center p-1 bg-white rounded-md border border-[#151A23]/12"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'jd'}
            onClick={() => setTab('jd')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'jd' ? 'bg-[#101A2C] text-white' : 'text-[#151A23]/75'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5" />
            JD Matcher
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'interview'}
            onClick={() => setTab('interview')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'interview' ? 'bg-[#101A2C] text-white' : 'text-[#151A23]/75'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Interview Simulator
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'portfolio'}
            onClick={() => setTab('portfolio')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'portfolio' ? 'bg-[#101A2C] text-white' : 'text-[#151A23]/75'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5" />
            Portfolio Checklist
          </button>
        </div>
      </div>

      {/* TAB A: Job Description Matcher */}
      {tab === 'jd' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleAnalyzeJD}
            className="lg:col-span-5 rounded-lg border border-[#151A23]/12 bg-white p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-[#151A23]">
                Paste Job Description Text
              </h2>
              <button
                type="button"
                onClick={() => setJdText(SAMPLE_JD)}
                className="text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
              >
                Insert Sample JD
              </button>
            </div>
            <p className="text-xs text-[#151A23]/70">
              Source attribution: Analysis uses strictly the text you paste below—no live job scraping or fabricated salaries.
            </p>
            <textarea
              rows={9}
              maxLength={10000}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste a real role title, responsibilities, and technical qualifications..."
              className="w-full rounded-md border border-[#151A23]/20 p-3 text-xs bg-white leading-relaxed"
            />
            {jdError && <p role="alert" className="text-xs text-[#92400E]">{jdError}</p>}
            <button
              type="submit"
              disabled={jdLoading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-[#101A2C] text-white text-xs font-semibold hover:bg-[#243449] disabled:opacity-60 cursor-pointer"
            >
              {jdLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Matching Against Evidence Ledger...
                </>
              ) : (
                'Analyze Requirements vs Evidence'
              )}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {latestMatch ? (
              <div className="rounded-lg border border-[#151A23]/12 bg-white p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#151A23]/10 pb-4">
                  <div>
                    <div className="text-xs text-[#151A23]/60">
                      {latestMatch.sourceAttribution} · {latestMatch.evaluationMode === 'ai' ? 'AI Analyzer' : 'Non-AI Fallback'}
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#151A23] mt-0.5">
                      {latestMatch.roleTitle}
                    </h3>
                  </div>
                  <span className="text-xs font-mono-tabular text-[#0F766E]">
                    {latestMatch.requirements.length} extracted requirement(s)
                  </span>
                </div>

                <div className="space-y-3">
                  {latestMatch.requirements.map((req, idx) => (
                    <div
                      key={idx}
                      className="rounded-md border border-[#151A23]/12 bg-[#F4F2ED]/50 p-4 space-y-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#151A23]">
                          {req.requirement}
                        </span>
                        <span className="font-mono-tabular capitalize text-[#0F766E] font-semibold">
                          {req.evidenceStatus.replaceAll('-', ' ')}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#151A23]/65">
                        Importance: {req.importance} · Mapping confidence: {req.mappingConfidence}
                        {req.mappedSkillId ? ` · Skill: ${req.mappedSkillId}` : ''}
                      </div>
                      {req.evidenceRefs.length > 0 && (
                        <div className="text-[11px] text-[#151A23]/80">
                          Linked records: {req.evidenceRefs.join(' | ')}
                        </div>
                      )}
                      <p className="text-[#151A23]/80">{req.gapSummary}</p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[#0F766E] font-medium">
                          Action: {req.suggestedAction}
                        </span>
                        {req.mappedSkillId && (
                          <Link
                            href={`/skills/${req.mappedSkillId}`}
                            className="font-semibold underline shrink-0 ml-2"
                          >
                            View Skill
                          </Link>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <p className="text-xs text-[#151A23]/70 border-t border-[#151A23]/10 pt-3">
                  Caveats: {latestMatch.caveats}
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-[#151A23]/12 bg-white p-8 text-xs text-[#151A23]/70">
                Paste a job description on the left to extract requirements and compare them transparently against your assessed/applied evidence vs self-reported claims.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB B: Interview Simulator */}
      {tab === 'interview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form
            onSubmit={handleSubmitInterview}
            className="lg:col-span-6 rounded-lg border border-[#151A23]/12 bg-white p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                {CAREER_LIST.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setIntCareer(c.id)}
                    className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer ${
                      intCareer === c.id
                        ? 'bg-[#101A2C] text-white'
                        : 'bg-[#F4F2ED] text-[#151A23]'
                    }`}
                  >
                    {c.shortLabel}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                {(['technical', 'behavioral'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setIntMode(m)}
                    className={`px-3 py-1.5 rounded text-xs font-medium capitalize cursor-pointer ${
                      intMode === m
                        ? 'bg-[#0F766E] text-white'
                        : 'bg-[#F4F2ED] text-[#151A23]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-md bg-[#101A2C] text-white p-4 space-y-1.5">
              <div className="text-[11px] text-[#14B8A6] font-medium capitalize">
                {intMode} Interview Prompt
              </div>
              <p className="text-sm leading-relaxed">{activeQuestion.prompt}</p>
            </div>

            <textarea
              rows={7}
              maxLength={6000}
              value={intAnswer}
              onChange={(e) => setIntAnswer(e.target.value)}
              placeholder="Explain your reasoning clearly: state your approach, trade-offs, and how you verify correctness..."
              className="w-full rounded-md border border-[#151A23]/20 p-3 text-sm bg-white"
            />
            {intError && <p role="alert" className="text-xs text-[#92400E]">{intError}</p>}
            <button
              type="submit"
              disabled={intLoading}
              className="px-5 py-2.5 rounded-md bg-[#101A2C] text-white text-xs font-semibold hover:bg-[#243449] disabled:opacity-60 cursor-pointer"
            >
              {intLoading ? 'Evaluating Response...' : 'Submit Interview Answer'}
            </button>
          </form>

          <div className="lg:col-span-6 space-y-4">
            {latestInterview ? (
              <div className="rounded-lg border border-[#151A23]/12 bg-white p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-[#151A23]/10 pb-3">
                  <div>
                    <div className="text-xs text-[#151A23]/65">
                      {latestInterview.evaluationMode === 'ai'
                        ? 'AI Interview Coach + Deterministic Rubric'
                        : 'Non-AI Interview Heuristic'}
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#151A23]">
                      Score: {latestInterview.deterministicScore}/100
                    </h3>
                  </div>
                  <span className="text-xs text-[#151A23]/55">
                    {new Date(latestInterview.createdAt).toLocaleTimeString()}
                  </span>
                </div>

                <p className="text-xs text-[#151A23]/85 leading-relaxed">
                  {latestInterview.feedbackOutput.overallFeedback}
                </p>

                <div className="rounded-md border border-[#0F766E]/25 bg-[#D8F3EA]/45 p-3.5 text-xs space-y-1">
                  <div className="font-semibold text-[#0F766E]">Follow-Up Probe:</div>
                  <p className="text-[#151A23]">{latestInterview.feedbackOutput.followUpQuestion}</p>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="font-semibold text-[#151A23]">Improvement Notes:</div>
                  <ul className="space-y-1 text-[#151A23]/75">
                    {latestInterview.feedbackOutput.improvementNotes.map((n, i) => (
                      <li key={i}>• {n}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-[#151A23]/12 bg-white p-8 text-xs text-[#151A23]/70">
                Answer a technical or behavioral prompt on the left to receive structured rubric feedback and a follow-up question.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB C: Portfolio Readiness Checklist */}
      {tab === 'portfolio' && (
        <div className="rounded-lg border border-[#151A23]/12 bg-white p-6 sm:p-8 space-y-6 max-w-3xl">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold text-[#151A23]">
              Evidence-Grounded Portfolio Readiness Check
            </h2>
            <p className="text-xs text-[#151A23]/75">
              Derived dynamically from your real projects, task deliverables, and assessments.
            </p>
          </div>
          <ul className="divide-y divide-[#151A23]/10">
            {portfolioChecks.map((item) => (
              <li key={item.label} className="py-4 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-sm font-semibold text-[#151A23] flex items-center gap-2">
                    <CheckCircle2
                      className={`w-4 h-4 ${
                        item.met ? 'text-[#0F766E]' : 'text-[#151A23]/25'
                      }`}
                    />
                    {item.label}
                  </div>
                  <p className="text-xs text-[#151A23]/70 pl-6">{item.detail}</p>
                </div>
                <span className="text-xs font-mono-tabular shrink-0">
                  {item.met ? 'Ready' : 'Needs Evidence'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
