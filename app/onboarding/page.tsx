'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, Loader2, Shield } from 'lucide-react';
import { useWorkspace } from '@/components/providers/WorkspaceProvider';
import {
  CAREER_LIST,
  EQUIPMENT_OPTIONS,
  INTEREST_OPTIONS,
} from '@/lib/data/careers';
import { SKILL_DEFINITIONS } from '@/lib/data/skills';
import {
  BudgetTier,
  SelfReportedSkillInput,
  TargetCareer,
} from '@/lib/types/domain';

const DRAFT_KEY = 'ruta_onboarding_draft_v1';

export default function OnboardingPage() {
  const router = useRouter();
  const { state, saveOnboarding } = useWorkspace();

  const [step, setStep] = useState(1);
  const [displayName, setDisplayName] = useState('');
  const [educationStage, setEducationStage] = useState('');
  const [targetCareer, setTargetCareer] = useState<TargetCareer>('embedded-systems');
  const [weeklyHours, setWeeklyHours] = useState(8);
  const [timelineWeeks, setTimelineWeeks] = useState(8);
  const [budgetTier, setBudgetTier] = useState<BudgetTier>('zero');
  const [equipment, setEquipment] = useState<string[]>(['Laptop / Desktop Computer']);
  const [interests, setInterests] = useState<string[]>([]);
  const [projectExperience, setProjectExperience] = useState('');
  const [selfReportedSkills, setSelfReportedSkills] = useState<SelfReportedSkillInput[]>([]);
  const [aiConsentAccepted, setAiConsentAccepted] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Hydrate from existing profile or local draft after mount
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      if (state.profile) {
        setDisplayName(state.profile.displayName);
        setEducationStage(state.profile.educationStage);
        setTargetCareer(state.profile.targetCareer);
        setWeeklyHours(state.profile.weeklyHours);
        setTimelineWeeks(state.profile.timelineWeeks);
        setBudgetTier(state.profile.budgetTier);
        setEquipment(state.profile.equipment);
        setInterests(state.profile.interests);
        setProjectExperience(state.profile.projectExperience);
        setSelfReportedSkills(state.profile.selfReportedSkills);
        setAiConsentAccepted(state.profile.aiConsentAccepted);
        return;
      }

      try {
        const raw = window.localStorage.getItem(DRAFT_KEY);
        if (raw) {
          const d = JSON.parse(raw);
          if (typeof d.step === 'number') setStep(d.step);
          if (typeof d.displayName === 'string') setDisplayName(d.displayName);
          if (typeof d.educationStage === 'string') setEducationStage(d.educationStage);
          if (d.targetCareer) setTargetCareer(d.targetCareer);
          if (typeof d.weeklyHours === 'number') setWeeklyHours(d.weeklyHours);
          if (typeof d.timelineWeeks === 'number') setTimelineWeeks(d.timelineWeeks);
          if (d.budgetTier) setBudgetTier(d.budgetTier);
          if (Array.isArray(d.equipment)) setEquipment(d.equipment);
          if (Array.isArray(d.interests)) setInterests(d.interests);
          if (typeof d.projectExperience === 'string') setProjectExperience(d.projectExperience);
          if (Array.isArray(d.selfReportedSkills)) setSelfReportedSkills(d.selfReportedSkills);
        }
      } catch {
        // ignore parse errors
      }
    });
    return () => window.cancelAnimationFrame(id);
  }, [state.profile]);

  // Persist draft on every change so backward navigation and reloads never lose state
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({
          step,
          displayName,
          educationStage,
          targetCareer,
          weeklyHours,
          timelineWeeks,
          budgetTier,
          equipment,
          interests,
          projectExperience,
          selfReportedSkills,
        })
      );
    } catch {
      // ignore
    }
  }, [
    step,
    displayName,
    educationStage,
    targetCareer,
    weeklyHours,
    timelineWeeks,
    budgetTier,
    equipment,
    interests,
    projectExperience,
    selfReportedSkills,
  ]);

  const relevantSkills =
    targetCareer === 'undecided'
      ? SKILL_DEFINITIONS.filter((s) => s.prerequisites.length === 0)
      : SKILL_DEFINITIONS.filter((s) => s.careerId === targetCareer);

  const toggleItem = (list: string[], setter: (next: string[]) => void, value: string) => {
    setter(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  };

  const setSkillRating = (skillId: string, selfLevel: number) => {
    setSelfReportedSkills((prev) => {
      const rest = prev.filter((s) => s.skillId !== skillId);
      return [...rest, { skillId, selfLevel }];
    });
  };

  const validateAndNext = (nextStep: number) => {
    setErrorMsg(null);
    if (step === 1 && !educationStage.trim()) {
      setErrorMsg('Please share your course, year, or current learning stage (or click Skip optional step).');
      return;
    }
    if (step === 3 && (weeklyHours < 1 || weeklyHours > 80)) {
      setErrorMsg('Weekly learning hours must be between 1 and 80.');
      return;
    }
    setStep(nextStep);
  };

  const handleFinish = async () => {
    if (!aiConsentAccepted) {
      setErrorMsg('Please confirm the data and AI processing disclosure before continuing.');
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      await saveOnboarding({
        displayName: displayName.trim() || 'Student Explorer',
        educationStage: educationStage.trim() || 'Independent Learner',
        targetCareer,
        weeklyHours,
        timelineWeeks,
        budgetTier,
        equipment,
        interests,
        selfReportedSkills,
        projectExperience: projectExperience.trim(),
        onboardingComplete: true,
        aiConsentAccepted,
        passportVisibility: 'private',
      });
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(DRAFT_KEY);
      }
      router.push(targetCareer === 'undecided' ? '/crossroads' : '/journey');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save onboarding profile.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-[860px] mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-[#151A23]/65">
          <span>Step {step} of 4 · Progressive Setup</span>
          <span className="font-mono-tabular">Auto-saved across reloads</span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#151A23]">
          Calibrate Your Readiness Workspace
        </h1>
        <p className="text-sm text-[#151A23]/75">
          Your weekly time, budget, and equipment directly constrain your roadmap pacing and Project Studio plans.
        </p>
      </div>

      {/* Stepper Indicator */}
      <div className="grid grid-cols-4 gap-2" role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={4}>
        {['1. Background', '2. Direction', '3. Constraints', '4. Skills & Consent'].map((label, idx) => {
          const stepNum = idx + 1;
          const active = step === stepNum;
          const done = step > stepNum;
          return (
            <button
              key={label}
              type="button"
              onClick={() => setStep(stepNum)}
              className={`py-2 px-3 rounded-md text-left text-xs font-medium border transition-colors cursor-pointer ${
                active
                  ? 'border-[#101A2C] bg-[#101A2C] text-white'
                  : done
                    ? 'border-[#0F766E]/30 bg-[#D8F3EA]/70 text-[#151A23]'
                    : 'border-[#151A23]/12 bg-white text-[#151A23]/70'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="rounded-lg border border-[#151A23]/12 bg-white p-6 sm:p-8 space-y-6">
        {step === 1 && (
          <div className="space-y-5">
            <h2 className="font-display text-lg font-semibold text-[#151A23]">
              Academic Context &amp; Interests
            </h2>
            <p className="text-xs text-[#151A23]/65">
              We avoid collecting unnecessary personal details like phone numbers, addresses, or birth dates.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5 text-sm">
                <span className="font-medium text-[#151A23]">Preferred Name or Alias (optional)</span>
                <input
                  type="text"
                  maxLength={100}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g., Maya Chen"
                  className="w-full rounded-md border border-[#151A23]/20 px-3 py-2 text-sm bg-white"
                />
              </label>

              <label className="block space-y-1.5 text-sm">
                <span className="font-medium text-[#151A23]">Education / Course / Year</span>
                <input
                  type="text"
                  maxLength={120}
                  value={educationStage}
                  onChange={(e) => setEducationStage(e.target.value)}
                  placeholder="e.g., 2nd Year CS / Electronics"
                  className="w-full rounded-md border border-[#151A23]/20 px-3 py-2 text-sm bg-white"
                />
              </label>
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-medium text-[#151A23]">
                Areas You Are Curious About (optional)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {INTEREST_OPTIONS.map((opt) => {
                  const selected = interests.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleItem(interests, setInterests, opt)}
                      className={`px-3 py-2.5 rounded-md border text-left text-xs font-medium flex items-center justify-between cursor-pointer ${
                        selected
                          ? 'border-[#0F766E] bg-[#D8F3EA]/60 text-[#151A23]'
                          : 'border-[#151A23]/15 bg-white text-[#151A23]/80 hover:bg-[#F4F2ED]'
                      }`}
                    >
                      <span>{opt}</span>
                      {selected && <Check className="w-3.5 h-3.5 text-[#0F766E]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="block space-y-1.5 text-sm">
              <span className="font-medium text-[#151A23]">Prior Project Experience (optional)</span>
              <textarea
                rows={3}
                maxLength={800}
                value={projectExperience}
                onChange={(e) => setProjectExperience(e.target.value)}
                placeholder="Briefly describe anything you have built or debugged before..."
                className="w-full rounded-md border border-[#151A23]/20 px-3 py-2 text-sm bg-white"
              />
            </label>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h2 className="font-display text-lg font-semibold text-[#151A23]">
              Target Career Exploration
            </h2>
            <p className="text-xs text-[#151A23]/70">
              Choose a primary focus or stay undecided to sample all three mini-trials in Career Crossroads.
            </p>

            <div className="space-y-3">
              {CAREER_LIST.map((career) => {
                const selected = targetCareer === career.id;
                return (
                  <label
                    key={career.id}
                    className={`block p-4 rounded-md border cursor-pointer transition-colors ${
                      selected
                        ? 'border-[#0F766E] bg-[#D8F3EA]/45'
                        : 'border-[#151A23]/15 bg-white hover:bg-[#F4F2ED]/60'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="targetCareer"
                        checked={selected}
                        onChange={() => setTargetCareer(career.id)}
                        className="mt-1 accent-[#0F766E]"
                      />
                      <div>
                        <div className="font-semibold text-sm text-[#151A23]">{career.name}</div>
                        <div className="text-xs text-[#151A23]/75 mt-0.5">{career.tagline}</div>
                      </div>
                    </div>
                  </label>
                );
              })}

              <label
                className={`block p-4 rounded-md border cursor-pointer transition-colors ${
                  targetCareer === 'undecided'
                    ? 'border-[#0F766E] bg-[#D8F3EA]/45'
                    : 'border-[#151A23]/15 bg-white hover:bg-[#F4F2ED]/60'
                }`}
              >
                <div className="flex items-start gap-3">
                  <input
                    type="radio"
                    name="targetCareer"
                    checked={targetCareer === 'undecided'}
                    onChange={() => setTargetCareer('undecided')}
                    className="mt-1 accent-[#0F766E]"
                  />
                  <div>
                    <div className="font-semibold text-sm text-[#151A23]">
                      Undecided — Help me compare through real mini-trials
                    </div>
                    <div className="text-xs text-[#151A23]/75 mt-0.5">
                      Routes directly to Career Crossroads to test all three roles hands-on.
                    </div>
                  </div>
                </div>
              </label>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h2 className="font-display text-lg font-semibold text-[#151A23]">
              Time, Budget &amp; Equipment Constraints
            </h2>
            <p className="text-xs text-[#151A23]/70">
              Project Studio and Roadmap pacing adapt strictly to these limits—we never recommend unaffordable gear.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <label className="block space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="font-medium text-[#151A23]">Learning Hours / Week</span>
                  <span className="font-mono-tabular font-semibold text-[#0F766E]">
                    {weeklyHours} hrs/wk
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={25}
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(Number(e.target.value))}
                  className="w-full accent-[#0F766E]"
                />
              </label>

              <label className="block space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="font-medium text-[#151A23]">Target Timeline</span>
                  <span className="font-mono-tabular font-semibold text-[#0F766E]">
                    {timelineWeeks} weeks
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={24}
                  value={timelineWeeks}
                  onChange={(e) => setTimelineWeeks(Number(e.target.value))}
                  className="w-full accent-[#0F766E]"
                />
              </label>
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-medium text-[#151A23]">
                Project Hardware / Software Budget
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: 'zero', label: '$0 · Zero Extra Spend', note: 'Free simulators & local tools' },
                  { id: 'low', label: 'Low (< $25)', note: 'Basic dev board / sensor' },
                  { id: 'moderate', label: 'Moderate ($25+)', note: 'Full bench kit' },
                ].map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBudgetTier(b.id as BudgetTier)}
                    className={`p-3 rounded-md border text-left cursor-pointer ${
                      budgetTier === b.id
                        ? 'border-[#0F766E] bg-[#D8F3EA]/60'
                        : 'border-[#151A23]/15 bg-white hover:bg-[#F4F2ED]'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#151A23]">{b.label}</div>
                    <div className="text-[11px] text-[#151A23]/65 mt-0.5">{b.note}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-medium text-[#151A23]">
                Available Equipment &amp; Environment
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {EQUIPMENT_OPTIONS.map((item) => {
                  const selected = equipment.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleItem(equipment, setEquipment, item)}
                      className={`px-3 py-2 rounded-md border text-left text-xs font-medium flex items-center justify-between cursor-pointer ${
                        selected
                          ? 'border-[#0F766E] bg-[#D8F3EA]/60 text-[#151A23]'
                          : 'border-[#151A23]/15 bg-white text-[#151A23]/80 hover:bg-[#F4F2ED]'
                      }`}
                    >
                      <span>{item}</span>
                      {selected && <Check className="w-3.5 h-3.5 text-[#0F766E]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#151A23]">
                Baseline Self-Report &amp; Privacy Disclosure
              </h2>
              <p className="text-xs text-[#151A23]/70 mt-1">
                Self-reported ratings are recorded strictly as claims (&ldquo;Self-reported&rdquo;) with low initial confidence until verified in Simulation Lab or Project Studio.
              </p>
            </div>

            <div className="space-y-3">
              {relevantSkills.map((skill) => {
                const current =
                  selfReportedSkills.find((s) => s.skillId === skill.id)?.selfLevel ?? 0;
                return (
                  <div
                    key={skill.id}
                    className="p-3.5 rounded-md border border-[#151A23]/12 bg-[#F4F2ED]/50 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#151A23]">{skill.name}</span>
                      <span className="font-mono-tabular text-[#0F766E] font-semibold">
                        {current}/100 (Self-report)
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={current}
                      onChange={(e) => setSkillRating(skill.id, Number(e.target.value))}
                      className="w-full accent-[#0F766E]"
                    />
                  </div>
                );
              })}
            </div>

            <div className="rounded-md border border-[#151A23]/15 bg-[#F4F2ED] p-4 space-y-2.5 text-xs">
              <div className="flex items-center gap-2 font-semibold text-[#151A23]">
                <Shield className="w-4 h-4 text-[#0F766E]" />
                AI &amp; Data Use Disclosure
              </div>
              <p className="text-[#151A23]/80 leading-relaxed">
                When you submit simulations, project deliverables, interview answers, or job descriptions, only the relevant task prompt and your submitted text are sent to our server-side Gemini evaluator. If AI is unavailable, a deterministic non-AI heuristic evaluates your submission and labels the mode transparently. Your portfolio remains private by default.
              </p>
              <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={aiConsentAccepted}
                  onChange={(e) => setAiConsentAccepted(e.target.checked)}
                  className="mt-0.5 accent-[#0F766E]"
                />
                <span className="font-medium text-[#151A23]">
                  I understand how my responses are evaluated and that Ruta AI estimates are provisional heuristics, not certification.
                </span>
              </label>
            </div>
          </div>
        )}

        {errorMsg && (
          <div role="alert" className="p-3 rounded-md bg-[#E8B56A]/25 border border-[#E8B56A] text-xs text-[#151A23]">
            {errorMsg}
          </div>
        )}

        {/* Footer Controls */}
        <div className="pt-4 border-t border-[#151A23]/10 flex flex-wrap items-center justify-between gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setStep((s) => s - 1);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md border border-[#151A23]/20 text-xs font-semibold text-[#151A23] hover:bg-[#F4F2ED] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-3">
            {step < 4 && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setStep((s) => s + 1);
                  }}
                  className="px-3 py-2 text-xs font-medium text-[#151A23]/70 hover:text-[#151A23] underline underline-offset-2 cursor-pointer"
                >
                  Skip optional step
                </button>
                <button
                  type="button"
                  onClick={() => validateAndNext(step + 1)}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-[#101A2C] text-white text-xs font-semibold hover:bg-[#243449] cursor-pointer"
                >
                  Continue
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {step === 4 && (
              <button
                type="button"
                disabled={saving}
                onClick={handleFinish}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#0F766E] text-white text-xs font-semibold hover:bg-[#0F766E]/90 disabled:opacity-60 cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating Roadmap...
                  </>
                ) : (
                  <>
                    Save &amp; Build My Roadmap
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
