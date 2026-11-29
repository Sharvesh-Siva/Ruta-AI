'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, AlertCircle } from 'lucide-react';
import { getSkillById, SKILL_DEFINITIONS } from '@/lib/data/skills';
import { useWorkspace } from '@/components/providers/WorkspaceProvider';
import { computeSkillPriorities } from '@/lib/engines/prioritisation-engine';

export default function SkillDetailPage() {
  const params = useParams<{ skillId: string }>();
  const skillId = params?.skillId ?? '';
  const def = getSkillById(skillId);
  const { state } = useWorkspace();

  if (!def) {
    return (
      <div className="max-w-lg mx-auto py-16 px-4 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#302044]">Skill Not Found</h1>
        <Link
          href="/skills"
          className="inline-flex px-4 py-2 rounded-md bg-[#673AB7] text-white text-xs font-semibold hover:bg-[#4B238B]"
        >
          Back to Skill Intelligence
        </Link>
      </div>
    );
  }

  const snap = state.skills.find((s) => s.skillId === def.id);
  const prio = computeSkillPriorities(state.skills, def.careerId).find(
    (p) => p.skillId === def.id
  );
  const evidenceEntries = state.evidence.filter((e) => e.skillId === def.id);
  const prereqDefs = def.prerequisites
    .map((id) => SKILL_DEFINITIONS.find((s) => s.id === id))
    .filter(Boolean);
  const relatedRoadmap = state.roadmap.find((r) => r.skillId === def.id);

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="space-y-2">
        <Link
          href="/skills"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#673AB7] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Skill Intelligence
        </Link>
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#302044]/65">
          <span>{snap?.status ?? 'Unassessed'}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">
            Provisional Estimate: {snap?.currentLevel ?? 0}/100
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">Target: {def.targetLevel}/100</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">Confidence: {snap?.confidence ?? 10}%</span>
        </div>
        <h1 className="font-display text-3xl font-bold text-[#302044]">
          {def.name}
        </h1>
        <p className="text-sm text-[#302044]/80 max-w-2xl leading-relaxed">
          {def.definition}
        </p>
      </div>

      {prio?.needsReassessment && (
        <div className="rounded-lg border border-[#E8B56A] bg-[#E8B56A]/20 p-4 flex items-start justify-between gap-4 text-xs text-[#302044]">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#92400E] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Low Evidence Confidence ({prio.confidence}%)</p>
              <p className="mt-0.5 text-[#302044]/80">
                {prio.reassessmentGuidance}
              </p>
            </div>
          </div>
          <Link
            href={`/lab/${def.relatedSimulationId}`}
            className="px-3.5 py-2 rounded-md bg-[#673AB7] text-white font-semibold hover:bg-[#4B238B] shrink-0"
          >
            Trigger Assessment
          </Link>
        </div>
      )}

      {snap?.hasConflict && snap.conflictNotice && (
        <div className="rounded-lg border border-[#673AB7]/35 bg-[#EDE4FF] p-4 text-xs text-[#302044]">
          <span className="font-semibold text-[#673AB7]">Provenance Calibration Notice: </span>
          {snap.conflictNotice}
        </div>
      )}

      {/* Priority Breakdown & Dependencies */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-lg border border-[#302044]/12 bg-white p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#302044]">
            Priority Formula Breakdown (Heuristic P_i = {prio?.priorityScore ?? 0})
          </h2>
          <dl className="space-y-2.5 text-xs">
            <div className="flex justify-between">
              <dt className="text-[#302044]/70">Gap Magnitude (G · 40%)</dt>
              <dd className="font-mono-tabular font-semibold">{prio?.gapMagnitude ?? 0}/100</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#302044]/70">Role Relevance (R · 30%)</dt>
              <dd className="font-mono-tabular font-semibold">{def.roleRelevance}/100</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#302044]/70">Dependency Importance (D · 20%)</dt>
              <dd className="font-mono-tabular font-semibold">{def.dependencyImportance}/100</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#302044]/70">Assessment Confidence (C · 10%)</dt>
              <dd className="font-mono-tabular font-semibold">{snap?.confidence ?? 10}/100</dd>
            </div>
          </dl>
          <div className="text-xs text-[#302044]/80 pt-2 border-t border-[#302044]/10 space-y-1.5">
            <p>{prio?.whyPrioritised ?? snap?.explanation}</p>
            {prio?.missingGap && (
              <p className="text-[#302044]/70">
                <span className="font-semibold text-[#302044]">Gap Analysis: </span>
                {prio.missingGap}
              </p>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-[#302044]/12 bg-white p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#302044]">
            Prerequisites &amp; Connected Action
          </h2>
          <div className="space-y-2 text-xs">
            <div className="text-[#302044]/65 font-medium">Required Prerequisite Skills:</div>
            {prereqDefs.length === 0 ? (
              <p className="text-[#302044]/80">Root skill — no prerequisites required.</p>
            ) : (
              <ul className="space-y-1.5">
                {prereqDefs.map((p) => (
                  <li key={p!.id}>
                    <Link
                      href={`/skills/${p!.id}`}
                      className="text-[#673AB7] font-medium hover:underline"
                    >
                      {p!.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {prio?.prerequisiteStatus && (
              <p className="text-[11px] text-[#302044]/70 pt-1">{prio.prerequisiteStatus}</p>
            )}
          </div>

          <div className="pt-3 border-t border-[#302044]/10 space-y-2">
            <div className="text-xs font-medium text-[#302044]/65">
              Linked Roadmap Action:
            </div>
            <p className="text-xs font-semibold text-[#302044]">
              {relatedRoadmap ? relatedRoadmap.title : prio?.recommendedAction ?? 'Practice in Simulation Lab'}
            </p>
            <Link
              href={relatedRoadmap?.linkedRoute ?? `/lab/${def.relatedSimulationId}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#673AB7] text-white text-xs font-semibold hover:bg-[#4B238B]"
            >
              Open Practice Action
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Immutable Evidence Ledger History */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-[#302044]">
          Evidence History ({evidenceEntries.length})
        </h2>
        {evidenceEntries.length === 0 ? (
          <div className="rounded-lg border border-[#302044]/12 bg-white p-6 text-xs text-[#302044]/70">
            No evidence has been recorded for this skill yet. Complete a trial, simulation, or project task to create an immutable ledger entry.
          </div>
        ) : (
          <div className="rounded-lg border border-[#302044]/12 bg-white divide-y divide-[#302044]/10">
            {evidenceEntries.map((ev) => (
              <div key={ev.evidenceId} className="p-5 space-y-1.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold text-[#302044]">
                    {ev.originLabel}
                  </div>
                  <div className="flex items-center gap-3 font-mono-tabular">
                    <span className="capitalize text-[#673AB7] font-semibold">
                      {ev.sourceType}
                    </span>
                    <span className="font-semibold">{ev.score}/100</span>
                    <span className="text-[#302044]/55">
                      {new Date(ev.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <p className="text-[#302044]/75 leading-relaxed">{ev.excerpt}</p>
                <p className="text-[11px] text-[#302044]/55">
                  Assessor: {ev.assessor} · Confidence weight: {ev.confidence}%
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
