'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, GitBranch, Table2, AlertCircle } from 'lucide-react';
import { CareerId, SkillPriority, SkillSnapshot } from '@/lib/types/domain';
import { getSkillsForCareer } from '@/lib/data/skills';

interface Props {
  careerId: CareerId;
  snapshots: SkillSnapshot[];
  priorities: SkillPriority[];
}

const STATUS_STYLE: Record<
  SkillSnapshot['status'],
  { fill: string; stroke: string; text: string; badgeText: string }
> = {
  Unassessed: {
    fill: '#FFFFFF',
    stroke: '#9A7FD1',
    text: '#302044',
    badgeText: 'Unassessed',
  },
  Developing: {
    fill: '#FEF3C7',
    stroke: '#D97706',
    text: '#92400E',
    badgeText: 'Developing',
  },
  Demonstrated: {
    fill: '#EDE4FF',
    stroke: '#673AB7',
    text: '#4B238B',
    badgeText: 'Demonstrated',
  },
  'Strong Evidence': {
    fill: '#4B238B',
    stroke: '#7E57C2',
    text: '#FFFFFF',
    badgeText: 'Strong Evidence',
  },
};

export function SkillLandscape({ careerId, snapshots, priorities }: Props) {
  const [viewMode, setViewMode] = useState<'graph' | 'table'>('graph');
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);

  const defs = getSkillsForCareer(careerId);
  const snapMap = new Map(snapshots.map((s) => [s.skillId, s]));
  const prioMap = new Map(priorities.map((p) => [p.skillId, p]));

  const activeDef =
    defs.find((d) => d.id === selectedSkillId) ?? defs[0];
  const activeSnap = activeDef ? snapMap.get(activeDef.id) : undefined;
  const activePrio = activeDef ? prioMap.get(activeDef.id) : undefined;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-[#302044]">
            Skill Dependency Landscape
          </h2>
          <p className="text-xs text-[#302044]/70">
            Provisional estimates (0–100) linked to evidence records. Select any node to inspect prerequisites and gap reasoning.
          </p>
        </div>

        <div
          role="group"
          aria-label="Skill visualization view mode"
          className="inline-flex items-center p-1 bg-[#EDE4FF]/70 rounded-md border border-[#302044]/12"
        >
          <button
            type="button"
            onClick={() => setViewMode('graph')}
            aria-pressed={viewMode === 'graph'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'graph'
                ? 'bg-white text-[#302044] shadow-xs'
                : 'text-[#302044]/70 hover:text-[#302044]'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            Dependency Graph
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            aria-pressed={viewMode === 'table'}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'table'
                ? 'bg-white text-[#302044] shadow-xs'
                : 'text-[#302044]/70 hover:text-[#302044]'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            Accessible Table
          </button>
        </div>
      </div>

      {viewMode === 'graph' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          <div className="lg:col-span-2 rounded-lg border border-[#302044]/12 bg-white p-4 overflow-x-auto">
            <svg
              viewBox="0 0 1000 420"
              className="w-full min-w-[600px] h-auto"
              role="img"
              aria-label="Interactive skill dependency graph"
            >
              <defs>
                <marker
                  id="arrow-link"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#7E57C2" />
                </marker>
              </defs>

              {/* Dependency Edges */}
              {defs.map((skill) =>
                skill.prerequisites.map((preId) => {
                  const pre = defs.find((d) => d.id === preId);
                  if (!pre) return null;
                  return (
                    <line
                      key={`${preId}->${skill.id}`}
                      x1={pre.graphPos.x + 75}
                      y1={pre.graphPos.y + 34}
                      x2={skill.graphPos.x - 10}
                      y2={skill.graphPos.y + 34}
                      stroke="#D1C4E9"
                      strokeWidth="2"
                      markerEnd="url(#arrow-link)"
                    />
                  );
                })
              )}

              {/* Skill Nodes */}
              {defs.map((skill) => {
                const snap = snapMap.get(skill.id);
                const status = snap?.status ?? 'Unassessed';
                const style = STATUS_STYLE[status];
                const isSelected = activeDef?.id === skill.id;
                const level = snap?.currentLevel ?? 0;

                return (
                  <g
                    key={skill.id}
                    transform={`translate(${skill.graphPos.x - 80}, ${skill.graphPos.y - 10})`}
                    onClick={() => setSelectedSkillId(skill.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedSkillId(skill.id);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`${skill.name}: ${status}, provisional estimate ${level} out of 100`}
                    className="cursor-pointer focus:outline-none"
                  >
                    <rect
                      width="176"
                      height="84"
                      rx="8"
                      fill={style.fill}
                      stroke={isSelected ? '#24143D' : style.stroke}
                      strokeWidth={isSelected ? 3 : 1.75}
                    />
                    <text
                      x="12"
                      y="24"
                      fill={style.text}
                      fontSize="12"
                      fontWeight="600"
                    >
                      {skill.shortName}
                    </text>
                    <text
                      x="12"
                      y="45"
                      fill={style.text}
                      fontSize="11"
                      opacity="0.85"
                    >
                      {status}
                    </text>
                    <text
                      x="12"
                      y="67"
                      fill={style.text}
                      fontSize="12"
                      fontWeight="700"
                    >
                      {level}/{skill.targetLevel} est.
                    </text>
                    <text
                      x="164"
                      y="67"
                      fill={style.text}
                      fontSize="10"
                      textAnchor="end"
                      opacity="0.75"
                    >
                      {snap?.confidence ?? 10}% conf
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Selected Node Detail Inspector */}
          {activeDef && (
            <div className="rounded-lg border border-[#302044]/12 bg-white p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#302044]/65">
                  <span>{activeSnap?.status ?? 'Unassessed'}</span>
                  <span className="font-mono-tabular">
                    Est. {activeSnap?.currentLevel ?? 0} / Target {activeDef.targetLevel}
                  </span>
                </div>
                <h3 className="text-base font-semibold text-[#302044]">
                  {activeDef.name}
                </h3>
                <p className="text-xs text-[#302044]/80 leading-relaxed">
                  {activeDef.definition}
                </p>

                {activePrio?.needsReassessment && (
                  <div className="p-3 rounded-md bg-[#E8B56A]/25 border border-[#E8B56A] text-xs text-[#302044] flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#92400E]" />
                    <span>
                      Low evidence confidence ({activePrio.confidence}%). Complete an assessment before relying on this estimate.
                    </span>
                  </div>
                )}

                {activeSnap?.hasConflict && activeSnap.conflictNotice && (
                  <div className="p-3 rounded-md bg-[#EDE4FF] border border-[#673AB7]/35 text-xs text-[#302044]">
                    {activeSnap.conflictNotice}
                  </div>
                )}

                <div className="pt-2 border-t border-[#302044]/10 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#302044]/65">Priority Score (P_i)</span>
                    <span className="font-mono-tabular font-semibold">
                      {activePrio?.priorityScore ?? 0}/100
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#302044]/65">Evidence Entries</span>
                    <span className="font-mono-tabular font-semibold">
                      {activeSnap?.evidenceCount ?? 0}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#302044]/65">Prerequisites</span>
                    <span className="text-right">
                      {activeDef.prerequisites.length > 0
                        ? activeDef.prerequisites.join(', ')
                        : 'None'}
                    </span>
                  </div>
                </div>
              </div>

              <Link
                href={`/skills/${activeDef.id}`}
                className="inline-flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-md bg-[#673AB7] text-white text-xs font-semibold hover:bg-[#4B238B] transition-colors"
              >
                Inspect Evidence &amp; History
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-lg border border-[#302044]/12 bg-white overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#302044]/10 text-xs text-[#302044]/65">
                <th className="py-3 px-4 font-semibold">Skill</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">Estimate / Target</th>
                <th className="py-3 px-4 font-semibold">Confidence</th>
                <th className="py-3 px-4 font-semibold">Priority (P_i)</th>
                <th className="py-3 px-4 font-semibold">Prerequisites</th>
                <th className="py-3 px-4 font-semibold text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#302044]/8">
              {defs.map((skill) => {
                const snap = snapMap.get(skill.id);
                const prio = prioMap.get(skill.id);
                return (
                  <tr key={skill.id} className="hover:bg-[#F7F3FF]">
                    <td className="py-3 px-4 font-medium text-[#302044]">
                      {skill.name}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {snap?.status ?? 'Unassessed'}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular">
                      {snap?.currentLevel ?? 0} / {skill.targetLevel}
                    </td>
                    <td className="py-3 px-4 font-mono-tabular">
                      {snap?.confidence ?? 10}%
                    </td>
                    <td className="py-3 px-4 font-mono-tabular font-semibold">
                      {prio?.priorityScore ?? 0}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#302044]/70">
                      {skill.prerequisites.length > 0
                        ? skill.prerequisites
                            .map((id) => defs.find((d) => d.id === id)?.shortName ?? id)
                            .join(', ')
                        : 'Root skill'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/skills/${skill.id}`}
                        className="text-xs font-semibold text-[#673AB7] hover:underline"
                      >
                        Inspect
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
