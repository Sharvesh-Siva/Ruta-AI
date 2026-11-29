'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Info } from 'lucide-react';
import { CAREER_LIST } from '@/lib/data/careers';
import { useWorkspace } from '@/components/providers/WorkspaceProvider';

export default function CareerComparisonPage() {
  const { state } = useWorkspace();

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="space-y-2">
        <Link
          href="/crossroads"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#673AB7] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Career Crossroads
        </Link>
        <h1 className="font-display text-3xl font-bold text-[#302044]">
          Career Signal Comparison
        </h1>
        <p className="text-sm text-[#302044]/75 max-w-2xl">
          Observed performance from rubric assessments is shown separately from your self-reported interest and confidence. One short trial never determines career destiny.
        </p>
      </div>

      <div className="rounded-lg border border-[#302044]/12 bg-white overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-[#302044]/10 text-xs text-[#302044]/65">
              <th className="py-3.5 px-5 font-semibold">Career Track</th>
              <th className="py-3.5 px-5 font-semibold">Assessed Performance (Rubric)</th>
              <th className="py-3.5 px-5 font-semibold">Self-Reported Interest</th>
              <th className="py-3.5 px-5 font-semibold">Self-Reported Confidence</th>
              <th className="py-3.5 px-5 font-semibold">Difficulty Experienced</th>
              <th className="py-3.5 px-5 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#302044]/10">
            {CAREER_LIST.map((career) => {
              const trial = state.trials.find((t) => t.careerId === career.id);
              return (
                <tr key={career.id} className="hover:bg-[#F7F3FF]">
                  <td className="py-4 px-5">
                    <div className="font-semibold text-[#302044]">{career.name}</div>
                    <div className="text-xs text-[#302044]/65">{career.shortLabel}</div>
                  </td>
                  <td className="py-4 px-5 font-mono-tabular">
                    {trial ? (
                      <div>
                        <span className="font-semibold text-[#673AB7]">
                          {trial.deterministicScore}/100
                        </span>
                        <div className="text-[11px] text-[#302044]/60">
                          {trial.evaluationMode === 'ai' ? 'AI rubric' : 'Fallback heuristic'} · {trial.hintsUsed} hint(s)
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-[#302044]/55">Not yet assessed</span>
                    )}
                  </td>
                  <td className="py-4 px-5 font-mono-tabular">
                    {trial?.reflection ? `${trial.reflection.interestRating}/5` : '—'}
                  </td>
                  <td className="py-4 px-5 font-mono-tabular">
                    {trial?.reflection ? `${trial.reflection.confidenceRating}/5` : '—'}
                  </td>
                  <td className="py-4 px-5 font-mono-tabular">
                    {trial?.reflection ? `${trial.reflection.difficultyExperienced}/5` : '—'}
                  </td>
                  <td className="py-4 px-5 text-right">
                    <Link
                      href={`/crossroads/${career.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#673AB7] hover:underline"
                    >
                      {trial ? 'Retry / Reflect' : 'Start Trial'}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="rounded-lg border border-[#673AB7]/25 bg-[#EDE4FF]/70 p-5 flex items-start gap-3 text-xs text-[#302044]">
        <Info className="w-4 h-4 text-[#673AB7] shrink-0 mt-0.5" />
        <div className="space-y-1 leading-relaxed">
          <p className="font-semibold">How to Interpret These Signals Honestly</p>
          <p>
            A lower score on an unfamiliar topic (e.g., I²C pull-up behavior) often reflects missing exposure rather than lack of potential—especially if your interest rating is 4/5 or 5/5. Use Simulation Lab and Project Studio to gather repeated evidence before locking in a single path.
          </p>
        </div>
      </div>
    </div>
  );
}
