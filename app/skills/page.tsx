'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowRight, Info } from 'lucide-react';
import { useWorkspace } from '@/components/providers/WorkspaceProvider';
import { CAREER_LIST } from '@/lib/data/careers';
import { computeSkillPriorities } from '@/lib/engines/prioritisation-engine';
import { SkillLandscape } from '@/components/skills/SkillLandscape';
import { CareerId } from '@/lib/types/domain';

export default function SkillIntelligencePage() {
  const { state, activeCareer } = useWorkspace();
  const [selectedCareer, setSelectedCareer] = useState<CareerId>(activeCareer);

  const careerPriorities = useMemo(
    () => computeSkillPriorities(state.skills, selectedCareer),
    [state.skills, selectedCareer]
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header + Career Switcher */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#151A23]/10 pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#0F766E]">
            Skill Intelligence &amp; Evidence Ledger
          </p>
          <h1 className="font-display text-3xl font-bold text-[#151A23]">
            Provisional Skill Estimates &amp; Gap Priorities
          </h1>
          <p className="text-sm text-[#151A23]/75">
            Every skill level (0–100) is a provisional heuristic derived from your recorded evidence—never a final rating from a single attempt.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter skills by career track"
          className="inline-flex items-center p-1 bg-white rounded-md border border-[#151A23]/12"
        >
          {CAREER_LIST.map((career) => {
            const active = selectedCareer === career.id;
            return (
              <button
                key={career.id}
                type="button"
                onClick={() => setSelectedCareer(career.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#101A2C] text-white'
                    : 'text-[#151A23]/70 hover:text-[#151A23]'
                }`}
              >
                {career.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive SVG Dependency Landscape + Accessible Table */}
      <SkillLandscape
        careerId={selectedCareer}
        snapshots={state.skills}
        priorities={careerPriorities}
      />

      {/* Explainable Priority Formula & Ranked Table */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#151A23]">
              Explainable Skill Prioritisation Queue
            </h2>
            <p className="text-xs text-[#151A23]/70 font-mono-tabular mt-0.5">
              Heuristic: P_i = 0.40·G (Gap) + 0.30·R (Role Relevance) + 0.20·D (Dependency) + 0.10·C (Confidence)
            </p>
          </div>
          <Link
            href="/roadmap"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:underline"
          >
            See How Priorities Drive Roadmap
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="space-y-3">
          {careerPriorities.map((prio, index) => (
            <div
              key={prio.skillId}
              className="rounded-lg border border-[#151A23]/12 bg-white p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 max-w-3xl">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#151A23]/65">
                  <span className="font-mono-tabular font-semibold text-[#151A23]">
                    #{index + 1}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{prio.status}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tabular">
                    Estimate {prio.currentLevel}/100 (Target {prio.targetLevel})
                  </span>
                  {prio.needsReassessment && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#92400E]">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Low Confidence — Trigger Reassessment
                      </span>
                    </>
                  )}
                </div>

                <h3 className="font-display text-base font-bold text-[#151A23]">
                  {prio.skillName}
                </h3>
                <p className="text-xs text-[#151A23]/80 leading-relaxed">
                  {prio.explanation}
                </p>
              </div>

              <div className="flex items-center gap-5 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#151A23]/10">
                <div className="text-right">
                  <div className="text-[11px] text-[#151A23]/60">Priority P_i</div>
                  <div className="font-mono-tabular text-lg font-bold text-[#0F766E]">
                    {prio.priorityScore}
                  </div>
                </div>
                <Link
                  href={`/skills/${prio.skillId}`}
                  className="px-4 py-2 rounded-md border border-[#151A23]/20 text-xs font-semibold text-[#151A23] hover:bg-[#F4F2ED]"
                >
                  Inspect Detail
                </Link>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-lg border border-[#151A23]/12 bg-[#F4F2ED] p-4 flex items-start gap-2.5 text-xs text-[#151A23]/75">
          <Info className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" />
          <span>
            Weights (0.40 / 0.30 / 0.20 / 0.10) are transparent product heuristics, not validated psychometric claims. Low-confidence skills trigger diagnostic reassessment rather than being deprioritised automatically.
          </span>
        </div>
      </section>
    </div>
  );
}
