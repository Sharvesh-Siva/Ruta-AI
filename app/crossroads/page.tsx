'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, Clock, Cpu, Code2, BarChart3, Scale } from 'lucide-react';
import { CAREER_LIST } from '@/lib/data/careers';
import { TRIAL_SCENARIOS } from '@/lib/data/simulations';
import { useWorkspace } from '@/components/providers/WorkspaceProvider';

export default function CrossroadsPage() {
  const { state } = useWorkspace();

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#151A23]/10 pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#0F766E]">
            Career Crossroads · Interactive Mini-Trials
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#151A23]">
            Test Real Workflows Before Committing
          </h1>
          <p className="text-sm text-[#151A23]/75 leading-relaxed">
            Each 5–8 minute trial places you inside a realistic engineering or analytical problem. Performance is measured against an explicit rubric; your interest and confidence are recorded separately.
          </p>
        </div>

        <Link
          href="/crossroads/results"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#151A23]/20 bg-white text-xs font-semibold text-[#151A23] hover:border-[#151A23]/40 whitespace-nowrap shrink-0"
        >
          <Scale className="w-4 h-4 text-[#0F766E]" />
          Compare Career Signals ({state.trials.length}/3 tried)
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {CAREER_LIST.map((career) => {
          const scenario = TRIAL_SCENARIOS[career.id];
          const trialRecord = state.trials.find((t) => t.careerId === career.id);
          const Icon =
            career.id === 'embedded-systems'
              ? Cpu
              : career.id === 'software-engineer'
                ? Code2
                : BarChart3;

          return (
            <article
              key={career.id}
              className={`rounded-lg border p-6 flex flex-col justify-between gap-6 ${career.accentSurfaceClass}`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs text-[#151A23]/70">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Icon className="w-4 h-4 text-[#0F766E]" />
                    {career.shortLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono-tabular">
                    <Clock className="w-3.5 h-3.5" />
                    {scenario.estimatedMinutes} min · {scenario.difficultyLabel}
                  </span>
                </div>

                <div className="space-y-2">
                  <h2 className="font-display text-xl font-bold text-[#151A23]">
                    {scenario.title}
                  </h2>
                  <p className="text-sm text-[#151A23]/80 leading-relaxed">
                    {career.typicalWork}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#151A23]/10 space-y-1.5">
                  <div className="text-xs font-semibold text-[#151A23]">
                    Signals Evaluated:
                  </div>
                  <ul className="space-y-1 text-xs text-[#151A23]/75">
                    {career.signalsMeasured.map((sig) => (
                      <li key={sig}>• {sig}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-[#151A23]/10">
                {trialRecord ? (
                  <div className="flex items-center justify-between text-xs text-[#0F766E] font-medium">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      Completed (Attempt #{trialRecord.attemptCount})
                    </span>
                    <span className="font-mono-tabular font-semibold">
                      {trialRecord.deterministicScore}/100
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-[#151A23]/60">
                    Not yet attempted · Hints available without unfair penalty
                  </p>
                )}

                <Link
                  href={`/crossroads/${career.id}`}
                  className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-md bg-[#101A2C] text-white text-xs font-semibold hover:bg-[#243449] transition-colors"
                >
                  {trialRecord ? 'Re-open or Retry Trial' : 'Start Career Trial'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
