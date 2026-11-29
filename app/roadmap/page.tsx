'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, History, Lock, RefreshCw, RotateCcw, CheckCircle2 } from 'lucide-react';
import { useWorkspace } from '@/components/providers/WorkspaceProvider';
import { CAREERS } from '@/lib/data/careers';

export default function RoadmapPage() {
  const {
    state,
    activeCareer,
    adaptRoadmap,
    revertRoadmapVersion,
    updateRoadmapItemStatus,
  } = useWorkspace();

  const career = CAREERS[activeCareer];
  const latestVersion =
    state.roadmapVersions[state.roadmapVersions.length - 1];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#302044]/12 pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-[#673AB7]">
            Adaptive Roadmap · {career.name}
          </p>
          <h1 className="font-display text-3xl font-bold text-[#302044]">
            Sequenced Actions &amp; Progression History
          </h1>
          <p className="text-sm text-[#302044]/75">
            Paced for {state.profile?.weeklyHours ?? 6} hrs/week. Progression bands (&lt;40 foundational · 40–59 guided · 60–79 applied · 80–100 advanced) are tuneable heuristics computed deterministically from your evidence ledger.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            adaptRoadmap(
              activeCareer,
              'Manual roadmap re-sync requested from Roadmap workspace.'
            )
          }
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#673AB7] text-white text-xs font-semibold hover:bg-[#4B238B] cursor-pointer whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Recompute From Latest Evidence
        </button>
      </div>

      {state.roadmap.length === 0 ? (
        <div className="rounded-lg border border-[#302044]/12 bg-white p-8 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#302044]">
            No Roadmap Generated Yet
          </h2>
          <p className="text-sm text-[#302044]/75">
            Complete onboarding or click &ldquo;Recompute From Latest Evidence&rdquo; above to generate your sequenced learning plan.
          </p>
          <Link
            href="/onboarding"
            className="inline-flex px-4 py-2 rounded-md bg-[#673AB7] text-white text-xs font-semibold hover:bg-[#4B238B]"
          >
            Go to Onboarding
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Sequenced Action List */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between text-xs text-[#302044]/65">
              <span>
                {state.roadmap.length} action(s) · Active Version v{latestVersion?.versionNumber ?? 1}
              </span>
              <span>
                Completed:{' '}
                <strong className="font-mono-tabular text-[#302044]">
                  {state.roadmap.filter((r) => r.status === 'completed').length}/
                  {state.roadmap.length}
                </strong>
              </span>
            </div>

            {state.roadmap.map((item, idx) => {
              const isLocked = item.status === 'locked';
              const isCompleted = item.status === 'completed';

              return (
                <article
                  key={item.itemId}
                  className={`rounded-lg border p-5 space-y-3 ${
                    isLocked
                      ? 'border-[#302044]/10 bg-[#EDE4FF]/45 opacity-85'
                      : 'border-[#302044]/12 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#302044]/65">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular font-semibold text-[#302044]">
                        Step {idx + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize font-medium text-[#673AB7]">
                        {item.difficultyBand} band
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{item.estimatedMinutes} min</span>
                    </div>

                    <div className="flex items-center gap-1.5 font-medium">
                      {isLocked && <Lock className="w-3.5 h-3.5 text-[#302044]/55" />}
                      {isCompleted && <CheckCircle2 className="w-3.5 h-3.5 text-[#673AB7]" />}
                      <span className="capitalize">{item.status}</span>
                    </div>
                  </div>

                  <h2 className="font-display text-lg font-bold text-[#302044]">
                    {item.title}
                  </h2>

                  <p className="text-xs text-[#302044]/80 leading-relaxed">
                    <span className="font-semibold text-[#302044]">Why this appears: </span>
                    {item.rationale}
                  </p>

                  <p className="text-xs text-[#302044]/70">
                    <span className="font-semibold text-[#302044]">Completion criterion: </span>
                    {item.completionCriteria}
                  </p>

                  <div className="pt-3 border-t border-[#302044]/10 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Link
                        href={item.linkedRoute}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#673AB7] text-white text-xs font-semibold hover:bg-[#4B238B]"
                      >
                        Open Activity
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <Link
                        href={`/skills/${item.skillId}`}
                        className="px-3 py-2 rounded-md border border-[#302044]/15 text-xs font-medium text-[#302044] hover:bg-[#EDE4FF]/60"
                      >
                        Skill Evidence
                      </Link>
                    </div>

                    {!isLocked && (
                      <div className="flex items-center gap-2 text-xs">
                        {item.status !== 'completed' ? (
                          <button
                            type="button"
                            onClick={() => updateRoadmapItemStatus(item.itemId, 'completed')}
                            className="px-3 py-1.5 rounded border border-[#673AB7]/40 text-[#673AB7] font-medium hover:bg-[#EDE4FF] cursor-pointer"
                          >
                            Mark Completed
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => updateRoadmapItemStatus(item.itemId, 'available')}
                            className="px-3 py-1.5 rounded border border-[#302044]/20 text-[#302044]/70 font-medium hover:bg-[#F7F3FF] cursor-pointer"
                          >
                            Reopen
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {/* Versioned Adaptation History with Inspect & Undo */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-lg border border-[#302044]/12 bg-white p-5 space-y-4">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#673AB7]" />
                <h2 className="font-display text-base font-bold text-[#302044]">
                  Adaptation History ({state.roadmapVersions.length})
                </h2>
              </div>
              <p className="text-xs text-[#302044]/70">
                Every roadmap change is logged with its trigger. You can revert to any earlier version at any time.
              </p>

              <div className="space-y-3 divide-y divide-[#302044]/10">
                {[...state.roadmapVersions].reverse().map((ver, idx) => (
                  <div key={ver.versionId} className="pt-3 first:pt-0 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tabular font-semibold text-[#302044]">
                        Version v{ver.versionNumber}
                      </span>
                      <span className="text-[11px] text-[#302044]/55">
                        {new Date(ver.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-[#302044]/80 font-medium">{ver.reason}</p>
                    <ul className="space-y-0.5 text-[11px] text-[#302044]/65">
                      {ver.changes.slice(0, 3).map((ch, i) => (
                        <li key={i}>• {ch}</li>
                      ))}
                    </ul>
                    {idx > 0 && (
                      <button
                        type="button"
                        onClick={() => revertRoadmapVersion(ver.versionId)}
                        className="inline-flex items-center gap-1 pt-1 text-[11px] font-semibold text-[#673AB7] hover:underline cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Revert to v{ver.versionNumber}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
