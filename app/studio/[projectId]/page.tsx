'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { useWorkspace } from '@/components/providers/WorkspaceProvider';
import { calculateProjectProgress } from '@/lib/engines/project-engine';
import { ProjectTask } from '@/lib/types/domain';

export default function ProjectExecutionPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params?.projectId ?? '';
  const { state, submitProjectTaskEvaluation } = useWorkspace();

  const project = state.projects.find((p) => p.projectId === projectId);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [submissionText, setSubmissionText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!project) {
    return (
      <div className="bg-[#24143D] text-white min-h-[70vh] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold">Project Not Found</h1>
        <Link
          href="/studio"
          className="px-4 py-2 rounded-md bg-[#EDE4FF] text-[#302044] text-xs font-semibold"
        >
          Back to Project Studio
        </Link>
      </div>
    );
  }

  const activeTask: ProjectTask =
    project.tasks.find((t) => t.id === selectedTaskId) ??
    project.tasks.find((t) => t.status === 'available' || t.status === 'evaluated') ??
    project.tasks[0];

  const progress = calculateProjectProgress(project.tasks);

  const handleSubmitDeliverable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submissionText.trim().length < 15) {
      setErrorMsg('Please enter at least 15 characters documenting your task deliverable.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/evaluate-task', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskTitle: activeTask.title,
          completionCondition: activeTask.completionCondition,
          submissionText,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Task evaluation failed');

      await submitProjectTaskEvaluation({
        projectId: project.projectId,
        taskId: activeTask.id,
        submissionText,
        score: data.score,
        feedback: data.feedback,
        mode: data.evaluationMode,
      });
      setSubmissionText('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to evaluate deliverable right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#24143D] text-white min-h-[calc(100vh-4rem)]">
      {/* Studio Top Bar */}
      <div className="border-b border-white/16 bg-[#170C29]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 text-xs text-[#EDE4FF] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All Projects
            </Link>
            <h1 className="font-display text-2xl font-bold text-white">
              {project.title}
            </h1>
            <p className="text-xs text-[#E4D7FF]/80">
              Duration: {project.durationDays} days · Budget: {project.budgetTier} · Gear: {project.equipmentUsed.join(', ')}
            </p>
          </div>

          <div className="min-w-[180px] space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#E4D7FF]/80">Completed Progress</span>
              <span className="font-mono-tabular font-semibold text-[#EDE4FF]">
                {progress}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full bg-[#EDE4FF] transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Execution Workspace */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Milestone & Task Queue + Constraints */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="rounded-lg border border-white/16 bg-[#311B52]/80 p-5 space-y-2">
            <h2 className="text-xs font-semibold text-[#EDE4FF]">Project Objective</h2>
            <p className="text-xs text-[#E4D7FF]/90 leading-relaxed">{project.objective}</p>
            {project.scopeChanges.length > 0 && (
              <div className="pt-2 border-t border-white/16 space-y-1">
                <div className="text-[11px] font-semibold text-[#E8B56A]">
                  Constraint &amp; Difficulty Adaptations:
                </div>
                <ul className="space-y-1 text-[11px] text-[#E4D7FF]/80">
                  {project.scopeChanges.map((sc, i) => (
                    <li key={i}>• {sc}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-semibold text-[#E4D7FF]">
              Milestone Tasks ({project.tasks.filter((t) => t.status === 'completed').length}/{project.tasks.length} completed)
            </h2>
            {project.tasks.map((task, idx) => {
              const isSelected = activeTask.id === task.id;
              const isLocked = task.status === 'locked';
              const isDone = task.status === 'completed';

              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => setSelectedTaskId(task.id)}
                  className={`w-full text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#EDE4FF] bg-[#673AB7]/40'
                      : 'border-white/16 bg-[#170C29] hover:border-white/30'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-[#E4D7FF]/75 mb-1">
                    <span>
                      Task {idx + 1} · {task.estimatedMinutes}m · Weight {task.weight}%
                    </span>
                    <span className="inline-flex items-center gap-1 capitalize font-semibold">
                      {isLocked && <Lock className="w-3 h-3" />}
                      {isDone && <CheckCircle2 className="w-3 h-3 text-[#EDE4FF]" />}
                      {task.status}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-white">{task.title}</div>
                  {task.isScaffolding && (
                    <div className="text-[11px] text-[#E8B56A] mt-1">
                      Adaptive Scaffolding Step
                    </div>
                  )}
                  {task.isExtension && (
                    <div className="text-[11px] text-[#EDE4FF] mt-1">
                      Stretch Verification Extension
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          <div className="rounded-lg border border-white/16 bg-[#170C29] p-4 space-y-2 text-xs text-[#E4D7FF]/85">
            <div className="flex items-center gap-1.5 font-semibold text-white">
              <ShieldCheck className="w-4 h-4 text-[#EDE4FF]" />
              Safety &amp; Zero-Cost Alternatives
            </div>
            <ul className="space-y-1 text-[11px]">
              {project.safetyNotes.map((n, i) => (
                <li key={i}>• {n}</li>
              ))}
            </ul>
          </div>
        </aside>

        {/* Right: Current Task Execution & Evidence Submission */}
        <section className="lg:col-span-7 space-y-6">
          <div className="rounded-lg border border-white/16 bg-[#170C29] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/16 pb-4">
              <div>
                <span className="text-xs text-[#EDE4FF] font-medium">
                  Active Task · Skill: {activeTask.skillId}
                </span>
                <h2 className="font-display text-xl font-bold text-white mt-0.5">
                  {activeTask.title}
                </h2>
              </div>
              <span className="text-xs font-mono-tabular px-2.5 py-1 rounded bg-white/10 text-white capitalize">
                State: {activeTask.status}
              </span>
            </div>

            <div className="space-y-3 text-sm text-[#E4D7FF]/95 leading-relaxed">
              <p>{activeTask.instructions}</p>
              <div className="rounded border border-white/16 bg-[#311B52]/80 p-3.5 text-xs space-y-1">
                <div className="font-semibold text-white">Completion Condition:</div>
                <p className="text-[#E4D7FF]">{activeTask.completionCondition}</p>
              </div>
            </div>

            {activeTask.evaluationFeedback && (
              <div
                aria-live="polite"
                className="rounded-md border border-[#EDE4FF]/40 bg-[#673AB7]/25 p-4 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between font-semibold text-white">
                  <span>
                    Latest Evaluation ({activeTask.evaluationMode === 'ai' ? 'AI Review' : 'Heuristic Check'})
                  </span>
                  <span className="font-mono-tabular text-[#EDE4FF]">
                    {activeTask.evaluationScore}/100
                  </span>
                </div>
                <p className="text-[#E4D7FF] leading-relaxed">{activeTask.evaluationFeedback}</p>
                {activeTask.submissionText && (
                  <p className="text-[11px] text-[#E4D7FF]/70 pt-1">
                    Preserved submission: {activeTask.submissionText.slice(0, 180)}
                    {activeTask.submissionText.length > 180 ? '...' : ''}
                  </p>
                )}
              </div>
            )}

            {activeTask.status === 'locked' ? (
              <div className="rounded-md border border-white/16 bg-white/5 p-4 text-xs text-[#E4D7FF] flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#E8B56A] shrink-0" />
                <span>
                  This task unlocks automatically after completing the preceding available task.
                </span>
              </div>
            ) : (
              <form onSubmit={handleSubmitDeliverable} className="space-y-4 pt-2 border-t border-white/16">
                <label className="block space-y-1.5 text-xs">
                  <span className="font-semibold text-white">
                    Deliverable Evidence: {activeTask.deliverablePrompt}
                  </span>
                  <textarea
                    rows={6}
                    maxLength={6000}
                    value={submissionText}
                    onChange={(e) => setSubmissionText(e.target.value)}
                    placeholder="Paste your pinout, code snippet, SQL query, test log, or verification notes..."
                    className="w-full rounded-md border border-white/20 bg-[#24143D] p-3.5 text-sm text-white placeholder:text-white/40 focus:border-[#EDE4FF] focus:outline-none"
                  />
                </label>

                {errorMsg && (
                  <p role="alert" className="text-xs text-[#E8B56A]">
                    {errorMsg}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Link
                    href="/passport"
                    className="text-xs text-[#EDE4FF] hover:underline inline-flex items-center gap-1"
                  >
                    View Career Passport Evidence
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#EDE4FF] text-[#302044] text-xs font-semibold hover:bg-white disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Evaluating Deliverable...
                      </>
                    ) : (
                      'Submit Deliverable & Update Evidence'
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
