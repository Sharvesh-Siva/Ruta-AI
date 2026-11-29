'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Briefcase,
  Compass,
  FlaskConical,
  Hammer,
  ListChecks,
  Network,
  FileBadge2,
} from 'lucide-react';
import { useWorkspace } from '@/components/providers/WorkspaceProvider';
import { CAREERS } from '@/lib/data/careers';
import { calculateProjectProgress } from '@/lib/engines/project-engine';

export default function MyJourneyPage() {
  const { state, priorities, activeCareer, loading } = useWorkspace();
  const career = CAREERS[activeCareer];
  const topPriority = priorities[0];
  const activeProject = state.projects[0];
  const nextRoadmapItem =
    state.roadmap.find((r) => r.status === 'in-progress') ??
    state.roadmap.find((r) => r.status === 'available');

  if (loading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-8 w-64 bg-[#302044]/10 rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-44 bg-white rounded-lg border border-[#302044]/10 animate-pulse" />
          <div className="h-44 bg-white rounded-lg border border-[#302044]/10 animate-pulse" />
          <div className="h-44 bg-white rounded-lg border border-[#302044]/10 animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#302044]/12 pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#673AB7]">
            My Journey · {career.name}
          </p>
          <h1 className="font-display text-3xl font-bold text-[#302044]">
            {state.profile?.displayName
              ? `${state.profile.displayName}'s Readiness Workspace`
              : 'Your Career Readiness Hub'}
          </h1>
          <p className="text-sm text-[#302044]/75">
            {state.profile
              ? `${state.profile.weeklyHours} hrs/week · Budget: ${state.profile.budgetTier} · ${state.evidence.length} ledger record(s)`
              : 'Complete onboarding or launch a Career Trial to personalize your readiness loop.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/opportunities"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#302044]/20 bg-white text-xs font-semibold text-[#302044] hover:border-[#673AB7]"
          >
            <Briefcase className="w-4 h-4 text-[#673AB7]" />
            Opportunity Readiness
          </Link>
          <Link
            href={`/lab/${career.simulationId}`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#673AB7] text-white text-xs font-semibold hover:bg-[#4B238B]"
          >
            <FlaskConical className="w-4 h-4 text-[#EDE4FF]" />
            Open Simulation Lab
          </Link>
        </div>
      </div>

      {/* Empty State Onboarding Prompt if no evidence & no profile */}
      {!state.profile && state.evidence.length === 0 && (
        <div className="rounded-lg border border-[#673AB7]/30 bg-[#EDE4FF]/70 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#302044]">
              Start with Onboarding or a 6-Minute Career Trial
            </h2>
            <p className="text-xs text-[#302044]/80 max-w-xl">
              Your skill estimates and roadmap are currently blank because no trials, simulations, or self-reports have been recorded yet.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/onboarding"
              className="px-4 py-2 rounded-md bg-[#673AB7] text-white text-xs font-semibold hover:bg-[#4B238B]"
            >
              Complete Onboarding
            </Link>
            <Link
              href="/crossroads"
              className="px-4 py-2 rounded-md border border-[#302044]/20 bg-white text-xs font-semibold text-[#302044]"
            >
              Try a Career
            </Link>
          </div>
        </div>
      )}

      {/* Primary Focal Action Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-lg bg-[#4B238B] text-white p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <span className="text-xs font-medium text-[#EDE4FF]">
              Recommended Next Step
            </span>
            <h2 className="font-display text-2xl font-bold text-white">
              {nextRoadmapItem
                ? nextRoadmapItem.title
                : `Run ${career.shortLabel} Diagnostic Simulation`}
            </h2>
            <p className="text-sm text-[#E4D7FF] leading-relaxed">
              {nextRoadmapItem
                ? nextRoadmapItem.rationale
                : 'Establish assessed baseline evidence in Simulation Lab so your priority gaps and adaptive roadmap reflect real performance.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/16">
            <span className="text-xs text-[#E4D7FF]/80 font-mono-tabular">
              {nextRoadmapItem
                ? `${nextRoadmapItem.estimatedMinutes} min · Band: ${nextRoadmapItem.difficultyBand}`
                : '~7 min · Rubric-scored'}
            </span>
            <Link
              href={nextRoadmapItem?.linkedRoute || `/lab/${career.simulationId}`}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-white text-[#302044] text-xs font-semibold hover:bg-[#EDE4FF]"
            >
              Launch Action
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Top Priority Skill Card */}
        <div className="lg:col-span-5 rounded-lg border border-[#302044]/12 bg-white p-6 flex flex-col justify-between gap-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#302044]/65">
              <span>Top Skill Priority (Heuristic P_i)</span>
              <span className="font-mono-tabular font-semibold text-[#673AB7]">
                P = {topPriority?.priorityScore ?? 0}/100
              </span>
            </div>
            <h2 className="font-display text-xl font-bold text-[#302044]">
              {topPriority?.skillName ?? 'No priority computed yet'}
            </h2>
            <p className="text-xs text-[#302044]/75 leading-relaxed">
              {topPriority?.explanation ??
                'Complete an assessment to compute gap magnitude, role relevance, dependency importance, and confidence.'}
            </p>
          </div>

          <div className="pt-4 border-t border-[#302044]/10 flex items-center justify-between">
            <Link
              href="/skills"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#673AB7] hover:underline"
            >
              <Network className="w-4 h-4" />
              Open Skill Intelligence
            </Link>
            <Link
              href="/roadmap"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#302044] hover:underline"
            >
              <ListChecks className="w-4 h-4" />
              Roadmap ({state.roadmapVersions.length} v)
            </Link>
          </div>
        </div>
      </div>

      {/* Three Connected Modules Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Active Project */}
        <div className="rounded-lg border border-[#302044]/12 bg-white p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#302044]/65">
              <span>Project Studio</span>
              <Hammer className="w-4 h-4 text-[#673AB7]" />
            </div>
            <h3 className="font-display text-base font-bold text-[#302044]">
              {activeProject ? activeProject.title : 'No Active Project Yet'}
            </h3>
            <p className="text-xs text-[#302044]/75">
              {activeProject
                ? `${calculateProjectProgress(activeProject.tasks)}% complete · ${activeProject.durationDays} days · Budget: ${activeProject.budgetTier}`
                : 'Generate a constrained, zero-spend or gear-matched project with milestone verification.'}
            </p>
          </div>
          <Link
            href={activeProject ? `/studio/${activeProject.projectId}` : '/studio'}
            className="text-xs font-semibold text-[#673AB7] hover:underline inline-flex items-center gap-1"
          >
            {activeProject ? 'Continue Project Tasks' : 'Open Project Studio'}
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Evidence Ledger */}
        <div className="rounded-lg border border-[#302044]/12 bg-white p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#302044]/65">
              <span>Career Passport</span>
              <FileBadge2 className="w-4 h-4 text-[#673AB7]" />
            </div>
            <h3 className="font-display text-base font-bold text-[#302044]">
              {state.evidence.length} Evidence Record(s)
            </h3>
            <p className="text-xs text-[#302044]/75">
              {state.assessments.length} simulation attempt(s) ·{' '}
              {state.evidence.filter((e) => e.sourceType === 'applied').length} applied task artifact(s).
            </p>
          </div>
          <Link
            href="/passport"
            className="text-xs font-semibold text-[#673AB7] hover:underline inline-flex items-center gap-1"
          >
            Inspect Career Passport
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Crossroads Comparison */}
        <div className="rounded-lg border border-[#302044]/12 bg-white p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#302044]/65">
              <span>Career Crossroads</span>
              <Compass className="w-4 h-4 text-[#673AB7]" />
            </div>
            <h3 className="font-display text-base font-bold text-[#302044]">
              {state.trials.length}/3 Trials Experienced
            </h3>
            <p className="text-xs text-[#302044]/75">
              Compare assessed performance against interest and confidence across Embedded, Software, and Data tracks.
            </p>
          </div>
          <Link
            href="/crossroads/results"
            className="text-xs font-semibold text-[#673AB7] hover:underline inline-flex items-center gap-1"
          >
            View Comparison
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
