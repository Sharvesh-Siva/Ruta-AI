'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Hammer, Loader2, ShieldAlert } from 'lucide-react';
import { useWorkspace } from '@/components/providers/WorkspaceProvider';
import { CAREER_LIST, EQUIPMENT_OPTIONS } from '@/lib/data/careers';
import { PROJECT_TEMPLATES } from '@/lib/data/projects';
import {
  buildConstrainedProjectFromTemplate,
  calculateProjectProgress,
} from '@/lib/engines/project-engine';
import { BudgetTier, CareerId } from '@/lib/types/domain';

export default function ProjectStudioPage() {
  const router = useRouter();
  const { state, activeCareer, createProject } = useWorkspace();

  const [careerId, setCareerId] = useState<CareerId>(activeCareer);
  const [durationDays, setDurationDays] = useState<number>(14);
  const [budgetTier, setBudgetTier] = useState<BudgetTier>(
    state.profile?.budgetTier ?? 'zero'
  );
  const [equipment, setEquipment] = useState<string[]>(
    state.profile?.equipment ?? ['Laptop / Desktop Computer', 'Browser-Only (No Hardware Yet)']
  );
  const [learningGoal, setLearningGoal] = useState('');
  const [generating, setGenerating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const template = PROJECT_TEMPLATES[careerId];

  const toggleEquip = (item: string) => {
    setEquipment((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setNotice(null);

    const uid = state.profile?.uid ?? 'guest-local';
    const nowIso = new Date().toISOString();

    try {
      const res = await fetch('/api/ai/compile-project', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          careerId,
          durationDays,
          budgetTier,
          equipment,
          learningGoal,
        }),
      });
      const data = await res.json();

      const project = buildConstrainedProjectFromTemplate({
        uid,
        careerId,
        durationDays,
        budgetTier,
        equipment,
        targetSkills: template.targetSkills,
        profile: state.profile,
        aiAdaptation: data.adaptation ?? null,
        nowIso,
      });

      await createProject(project);
      router.push(`/studio/${project.projectId}`);
    } catch {
      // Fall back cleanly to deterministic template instantiation
      const project = buildConstrainedProjectFromTemplate({
        uid,
        careerId,
        durationDays,
        budgetTier,
        equipment,
        targetSkills: template.targetSkills,
        profile: state.profile,
        aiAdaptation: null,
        nowIso,
      });
      await createProject(project);
      setNotice('AI scope adapter unavailable—created project from curated constraint template.');
      router.push(`/studio/${project.projectId}`);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="space-y-2 border-b border-[#151A23]/10 pb-6">
        <p className="text-xs font-medium text-[#0F766E]">
          Project Forge &amp; Execution Studio
        </p>
        <h1 className="font-display text-3xl font-bold text-[#151A23]">
          Constrained, Evidence-Producing Projects
        </h1>
        <p className="text-sm text-[#151A23]/75 max-w-2xl">
          Projects start from curated, safety-checked templates and adapt strictly to your time, budget, and equipment—never inventing inaccessible hardware or paid tools.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Constrained Project Generator Form */}
        <form
          onSubmit={handleGenerate}
          className="lg:col-span-7 rounded-lg border border-[#151A23]/12 bg-white p-6 sm:p-7 space-y-6"
        >
          <h2 className="font-display text-lg font-bold text-[#151A23]">
            Configure Project Constraints
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {CAREER_LIST.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCareerId(c.id)}
                className={`p-3 rounded-md border text-left text-xs font-semibold cursor-pointer ${
                  careerId === c.id
                    ? 'border-[#101A2C] bg-[#101A2C] text-white'
                    : 'border-[#151A23]/15 bg-[#F4F2ED]/50 text-[#151A23]'
                }`}
              >
                {c.shortLabel}
              </button>
            ))}
          </div>

          <div className="rounded-md border border-[#151A23]/10 bg-[#F4F2ED]/60 p-4 space-y-1">
            <div className="text-xs font-semibold text-[#0F766E]">
              Curated Template: {template.title}
            </div>
            <p className="text-xs text-[#151A23]/80 leading-relaxed">
              {template.objective}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <label className="block space-y-1.5 text-xs">
              <div className="flex justify-between font-semibold text-[#151A23]">
                <span>Duration Budget</span>
                <span className="font-mono-tabular text-[#0F766E]">{durationDays} days</span>
              </div>
              <input
                type="range"
                min={5}
                max={30}
                value={durationDays}
                onChange={(e) => setDurationDays(Number(e.target.value))}
                className="w-full accent-[#0F766E]"
              />
            </label>

            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-[#151A23] block">Spend Limit</span>
              <select
                value={budgetTier}
                onChange={(e) => setBudgetTier(e.target.value as BudgetTier)}
                className="w-full rounded-md border border-[#151A23]/20 bg-white px-3 py-2 text-xs"
              >
                <option value="zero">$0 (Zero additional spend)</option>
                <option value="low">Low (&lt;$25)</option>
                <option value="moderate">Moderate ($25+)</option>
              </select>
            </label>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-semibold text-[#151A23] block">
              Available Hardware &amp; Tools
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {EQUIPMENT_OPTIONS.map((item) => {
                const active = equipment.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleEquip(item)}
                    className={`px-3 py-2 rounded border text-left text-xs cursor-pointer ${
                      active
                        ? 'border-[#0F766E] bg-[#D8F3EA]/60 font-semibold text-[#151A23]'
                        : 'border-[#151A23]/15 bg-white text-[#151A23]/75'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block space-y-1.5 text-xs">
            <span className="font-semibold text-[#151A23]">
              Specific Focus or Weak Skill to Target (optional)
            </span>
            <input
              type="text"
              maxLength={400}
              value={learningGoal}
              onChange={(e) => setLearningGoal(e.target.value)}
              placeholder="e.g., Practice I²C bus recovery and document fault-injection tests"
              className="w-full rounded-md border border-[#151A23]/20 px-3 py-2 text-xs bg-white"
            />
          </label>

          <div className="rounded-md border border-[#E8B56A]/60 bg-[#E8B56A]/15 p-3.5 text-xs text-[#151A23] flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-[#92400E] shrink-0 mt-0.5" />
            <span>
              Safety Guardrail: All projects are constrained to safe 3.3V–5V logic or browser/local execution—no mains electricity, hazardous chemicals, or risky fabrication.
            </span>
          </div>

          {notice && <p className="text-xs text-[#92400E]">{notice}</p>}

          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-[#101A2C] text-white text-xs font-semibold hover:bg-[#243449] disabled:opacity-60 cursor-pointer"
          >
            {generating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Compiling Constrained Project...
              </>
            ) : (
              <>
                <Hammer className="w-4 h-4 text-[#14B8A6]" />
                Generate &amp; Open Project Studio
              </>
            )}
          </button>
        </form>

        {/* Active & Saved Projects */}
        <div className="lg:col-span-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-[#151A23]">
            Your Projects ({state.projects.length})
          </h2>

          {state.projects.length === 0 ? (
            <div className="rounded-lg border border-[#151A23]/12 bg-white p-6 text-xs text-[#151A23]/75 space-y-2">
              <p className="font-semibold text-[#151A23]">No active projects yet.</p>
              <p>
                Configure your constraints on the left to generate a feasible, milestone-tracked build.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {state.projects.map((proj) => {
                const progress = calculateProjectProgress(proj.tasks);
                return (
                  <div
                    key={proj.projectId}
                    className="rounded-lg border border-[#151A23]/12 bg-white p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between text-xs text-[#151A23]/65">
                      <span>{proj.careerId}</span>
                      <span className="font-mono-tabular">
                        {proj.durationDays}d · Budget: {proj.budgetTier}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#151A23]">
                      {proj.title}
                    </h3>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-[#151A23]/70">Verified Task Progress</span>
                        <span className="font-mono-tabular font-semibold text-[#0F766E]">
                          {progress}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#151A23]/10 overflow-hidden">
                        <div
                          className="h-full bg-[#0F766E] transition-all"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                    <Link
                      href={`/studio/${proj.projectId}`}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:underline"
                    >
                      Enter Execution Workspace
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
