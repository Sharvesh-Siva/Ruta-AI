'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Download, Lock, ShieldCheck, ArrowRight } from 'lucide-react';
import { useWorkspace } from '@/components/providers/WorkspaceProvider';
import { getSkillById } from '@/lib/data/skills';
import { calculateProjectProgress } from '@/lib/engines/project-engine';

export default function CareerPassportPage() {
  const { state, updatePassportVisibility, exportWorkspaceJson } = useWorkspace();
  const [filterType, setFilterType] = useState<'all' | 'assessed' | 'applied' | 'self-reported'>('all');
  const [exportSuccess, setExportSuccess] = useState(false);

  const filteredEvidence = state.evidence.filter((e) =>
    filterType === 'all' ? true : e.sourceType === filterType
  );

  const demonstratedSkills = state.skills.filter(
    (s) => s.status === 'Demonstrated' || s.status === 'Strong Evidence'
  );
  const developingSkills = state.skills.filter((s) => s.status === 'Developing');

  const handleExport = () => {
    const json = exportWorkspaceJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ruta-career-passport-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setExportSuccess(true);
    setTimeout(() => setExportSuccess(false), 3000);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#302044]/12 pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#673AB7]">
            Career Passport · Evidence-Backed Record
          </p>
          <h1 className="font-display text-3xl font-bold text-[#302044]">
            Provenance-Linked Competency Record
          </h1>
          <p className="text-sm text-[#302044]/75">
            Every skill level and project claim links directly to its underlying simulation attempt, deliverable, or self-report. Ruta AI does not fabricate certificates or external verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#302044]/20 bg-white text-xs font-semibold text-[#302044] hover:border-[#673AB7] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {exportSuccess ? 'Exported JSON' : 'Export Passport JSON'}
          </button>
          <Link
            href="/opportunities"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#673AB7] text-white text-xs font-semibold hover:bg-[#4B238B]"
          >
            Match to Job Description
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Privacy Default Banner */}
      <div className="rounded-lg border border-[#302044]/12 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3 text-xs">
          <Lock className="w-4 h-4 text-[#673AB7] shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-[#302044]">
              Privacy Setting: {state.profile?.passportVisibility === 'summary-export' ? 'Summary Export Enabled' : 'Private by Default'}
            </p>
            <p className="text-[#302044]/70 mt-0.5">
              Raw assessment drafts and reflection notes are never exposed publicly.
            </p>
          </div>
        </div>
        {state.profile && (
          <button
            type="button"
            onClick={() =>
              updatePassportVisibility(
                state.profile?.passportVisibility === 'private' ? 'summary-export' : 'private'
              )
            }
            className="px-3.5 py-2 rounded-md border border-[#302044]/20 text-xs font-medium text-[#302044] hover:bg-[#EDE4FF]/60 cursor-pointer shrink-0"
          >
            Switch to {state.profile.passportVisibility === 'private' ? 'Summary Export' : 'Private'}
          </button>
        )}
      </div>

      {/* Demonstrated vs Developing Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-lg border border-[#302044]/12 bg-white p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#302044]">
            Demonstrated &amp; Strong Evidence ({demonstratedSkills.length})
          </h2>
          {demonstratedSkills.length === 0 ? (
            <p className="text-xs text-[#302044]/70">
              No skills have reached Demonstrated status yet. Complete a Simulation Lab scenario or Project Studio deliverable to earn assessed/applied evidence.
            </p>
          ) : (
            <ul className="divide-y divide-[#302044]/10 text-xs">
              {demonstratedSkills.map((s) => {
                const def = getSkillById(s.skillId);
                return (
                  <li key={s.skillId} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <Link
                        href={`/skills/${s.skillId}`}
                        className="font-semibold text-[#302044] hover:underline"
                      >
                        {def?.name ?? s.skillId}
                      </Link>
                      <div className="text-[#302044]/60 mt-0.5">
                        {s.status} · {s.evidenceCount} record(s) · {s.confidence}% confidence
                      </div>
                    </div>
                    <span className="font-mono-tabular font-semibold text-[#673AB7]">
                      {s.currentLevel}/100 est.
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="rounded-lg border border-[#302044]/12 bg-white p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#302044]">
            Skills in Development ({developingSkills.length})
          </h2>
          {developingSkills.length === 0 ? (
            <p className="text-xs text-[#302044]/70">
              No skills currently in Developing state.
            </p>
          ) : (
            <ul className="divide-y divide-[#302044]/10 text-xs">
              {developingSkills.map((s) => {
                const def = getSkillById(s.skillId);
                return (
                  <li key={s.skillId} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <Link
                        href={`/skills/${s.skillId}`}
                        className="font-semibold text-[#302044] hover:underline"
                      >
                        {def?.name ?? s.skillId}
                      </Link>
                      <div className="text-[#302044]/60 mt-0.5">
                        {s.evidenceCount} record(s) · {s.confidence}% confidence
                      </div>
                    </div>
                    <span className="font-mono-tabular text-[#302044]">
                      {s.currentLevel}/100 est.
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Project Artifacts Summary */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#302044]">
          Project Evidence &amp; Deliverables ({state.projects.length})
        </h2>
        {state.projects.length === 0 ? (
          <div className="rounded-lg border border-[#302044]/12 bg-white p-6 text-xs text-[#302044]/70">
            No project deliverables recorded yet. Start a constrained build in Project Studio.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {state.projects.map((p) => (
              <div key={p.projectId} className="rounded-lg border border-[#302044]/12 bg-white p-5 space-y-3">
                <div className="flex items-center justify-between text-xs text-[#302044]/65">
                  <span>{p.careerId}</span>
                  <span className="font-mono-tabular">
                    {calculateProjectProgress(p.tasks)}% verified
                  </span>
                </div>
                <h3 className="font-display text-base font-bold text-[#302044]">{p.title}</h3>
                <ul className="space-y-1 text-xs text-[#302044]/80">
                  {p.tasks
                    .filter((t) => t.status === 'completed')
                    .map((t) => (
                      <li key={t.id}>
                        • Completed: {t.title} ({t.evaluationScore ?? '—'}/100)
                      </li>
                    ))}
                </ul>
                <Link
                  href={`/studio/${p.projectId}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#673AB7] hover:underline"
                >
                  Open Project Record
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Historical Simulation Assessments */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#302044]">
          Simulation Assessment History ({state.assessments.length})
        </h2>
        {state.assessments.length === 0 ? (
          <div className="rounded-lg border border-[#302044]/12 bg-white p-6 text-xs text-[#302044]/70">
            No simulation attempts recorded yet. Complete a Career Trial or Simulation Lab challenge.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.assessments.map((asm) => (
              <div
                key={asm.assessmentId}
                className="rounded-lg border border-[#302044]/12 bg-white p-5 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between text-[#302044]/65">
                  <span>
                    {asm.careerId} · Attempt #{asm.attemptNumber} ({asm.evaluationMode === 'ai' ? 'AI Rubric' : 'Fallback Heuristic'})
                  </span>
                  <span className="font-mono-tabular font-semibold text-[#673AB7]">
                    {asm.deterministicScore}/100
                  </span>
                </div>
                <p className="text-[#302044]/85 line-clamp-2">
                  {asm.evaluatorOutput.overallFeedback}
                </p>
                <div className="flex items-center justify-between pt-1 text-[11px] text-[#302044]/60">
                  <span>Rubric {asm.rubricVersion} · {new Date(asm.createdAt).toLocaleDateString()}</span>
                  <Link
                    href={`/lab/${asm.simulationId}`}
                    className="font-semibold text-[#673AB7] hover:underline"
                  >
                    Re-open Lab
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Immutable Evidence Timeline */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-[#302044]">
            Immutable Evidence Timeline ({filteredEvidence.length})
          </h2>

          <div className="inline-flex items-center p-1 bg-white rounded-md border border-[#302044]/12">
            {(['all', 'assessed', 'applied', 'self-reported'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 text-xs font-medium rounded capitalize cursor-pointer ${
                  filterType === t
                    ? 'bg-[#673AB7] text-white'
                    : 'text-[#302044]/70 hover:text-[#302044]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {filteredEvidence.length === 0 ? (
          <div className="rounded-lg border border-[#302044]/12 bg-white p-6 text-xs text-[#302044]/70">
            No ledger entries match this provenance filter.
          </div>
        ) : (
          <div className="rounded-lg border border-[#302044]/12 bg-white divide-y divide-[#302044]/10">
            {filteredEvidence.map((ev) => {
              const skillDef = getSkillById(ev.skillId);
              return (
                <div key={ev.evidenceId} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#302044]/65">
                      <span className="font-semibold capitalize text-[#673AB7]">
                        {ev.sourceType}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{skillDef?.name ?? ev.skillId}</span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(ev.createdAt).toLocaleString()}</span>
                    </div>
                    <div className="text-sm font-semibold text-[#302044]">
                      {ev.originLabel}
                    </div>
                    <p className="text-xs text-[#302044]/75">{ev.excerpt}</p>
                    <p className="text-[11px] text-[#302044]/55">
                      Assessor: {ev.assessor} · Ref: {ev.referenceId}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-tabular text-base font-bold text-[#302044]">
                      {ev.score}/100
                    </div>
                    <div className="text-[11px] text-[#302044]/55 font-mono-tabular">
                      Conf {ev.confidence}%
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="rounded-lg border border-[#302044]/12 bg-[#EDE4FF]/60 p-4 flex items-start gap-2.5 text-xs text-[#302044]/80">
          <ShieldCheck className="w-4 h-4 text-[#673AB7] shrink-0 mt-0.5" />
          <span>
            Evidence Provenance Policy: &ldquo;Verified&rdquo; is reserved strictly for independent external validation and cannot be self-issued or generated by AI.
          </span>
        </div>
      </section>
    </div>
  );
}
