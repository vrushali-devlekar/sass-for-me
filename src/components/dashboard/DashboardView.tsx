import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  Droplets,
  Dumbbell,
  GitCommitHorizontal,
  HeartPulse,
  Mic,
  Plus,
  Sparkles,
} from 'lucide-react';
import { CURRICULUM_21_DAYS } from '../../data/curriculum';
import {
  DAILY_ROUTINE_TIMELINE,
  getActiveRoutineTiming,
  type HealthSubTab,
} from '../../data/routine';
import {
  SKINCARE_AM_STEPS,
  SKINCARE_PM_STEPS,
  SKINCARE_POST_WORKOUT_STEPS,
} from '../../data/skincare';
import { WORKOUT_SPLIT } from '../../data/workout';
import { createEmptyDayProgress } from '../../storage/repository';
import type { DevPulseState, NavTab, StomachStatus, WellnessDailyLog } from '../../types';
import { getCurrentHHMM, getTodayKey } from '../../utils/date';
import { Card, ProgressBar } from '../ui/Primitives';

interface DashboardViewProps {
  state: DevPulseState;
  onNavigate: (tab: NavTab, healthSub?: HealthSubTab) => void;
  onAddWater: (amountMl: number) => void;
  onLogCommit: (payload: { message: string; repo: string; branch: string; url?: string }) => void;
  onToggleSkincareBlock: (block: 'am' | 'pw' | 'pm') => void;
  onSetStomachStatus: (status: StomachStatus) => void;
}

const COMMIT_PREFIXES = ['feat:', 'fix:', 'chore:'];
const STOMACH_QUICK: StomachStatus[] = ['Calm', 'Bloated', 'Acidity'];

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  onNavigate,
  onAddWater,
  onLogCommit,
  onToggleSkincareBlock,
  onSetStomachStatus,
}) => {
  const [nowClock, setNowClock] = useState<Date>(() => new Date());
  const [showTimeline, setShowTimeline] = useState<boolean>(false);
  const [commitMsg, setCommitMsg] = useState('');
  const [commitError, setCommitError] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => setNowClock(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const todayKey = getTodayKey();
  const { block: activeBlock, elapsedMin, remainingMin } = getActiveRoutineTiming(nowClock);

  const activeDay =
    CURRICULUM_21_DAYS.find((d) => d.day === state.activeCodingDay) ?? CURRICULUM_21_DAYS[5];
  const dayProgress = state.codingProgress[activeDay.day] ?? createEmptyDayProgress();
  const codingDone = dayProgress.completed;

  const todayWorkout =
    WORKOUT_SPLIT.find((w) => w.dayIndex === nowClock.getDay()) ?? WORKOUT_SPLIT[0];
  const workoutLog = state.workoutLogs[todayKey];
  const workoutDoneCount = workoutLog?.exercisesDone.length ?? 0;
  const workoutTotal = todayWorkout.exercises.length;
  const workoutComplete = workoutTotal > 0 && workoutDoneCount >= workoutTotal;

  const todayWaterMl = (state.waterLogs[todayKey] ?? []).reduce((s, e) => s + e.amountMl, 0);
  const waterPct = Math.min(100, Math.round((todayWaterMl / state.waterTargetMl) * 100));

  const talkingDone = state.talkingCompletedDates.includes(todayKey);

  const wellnessLog: WellnessDailyLog = state.wellnessLogs[todayKey] ?? {
    amStepsDone: [],
    postWorkoutStepsDone: [],
    pmStepsDone: [],
    postureResetsCount: 0,
    faceMassageDone: false,
    gutHabitsDone: [],
    triggerNote: '',
  };
  const amDone = wellnessLog.amStepsDone.length === SKINCARE_AM_STEPS.length;
  const pwDone = wellnessLog.postWorkoutStepsDone.length === SKINCARE_POST_WORKOUT_STEPS.length;
  const pmDone = wellnessLog.pmStepsDone.length === SKINCARE_PM_STEPS.length;
  const skincareBlocksDone = [amDone, pwDone, pmDone].filter(Boolean).length;

  const todayCommitsCount = state.commits.filter((c) => c.dateKey === todayKey).length;

  const handleQuickCommit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commitMsg.trim();
    if (!/^(feat|fix|chore|docs|refactor)(\(.+\))?:\s+.+/.test(trimmed)) {
      setCommitError('Start with feat:, fix:, or chore:');
      return;
    }
    setCommitError('');
    onLogCommit({
      message: trimmed,
      repo: 'vrushali-saas',
      branch: 'main',
    });
    setCommitMsg('');
  };

  return (
    <div className="space-y-5">
      {/* 1. Top Focus Banner (Live Clock-Aware) */}
      <Card className="border-[#F5C563]/30 bg-gradient-to-br from-[#131316] to-[#0B0B0C]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
              <span className="inline-flex items-center gap-1.5 rounded bg-[#F5C563]/15 px-2 py-0.5 text-[#FAF3D3] font-semibold">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F5C563] animate-pulse" />
                RIGHT NOW
              </span>
              <span className="text-[#F5F5F7]">{activeBlock.timeLabel}</span>
              <span className="text-[#8E8E98]">•</span>
              <span className="text-[#8E8E98]">
                {elapsedMin}m elapsed · {remainingMin}m left
              </span>
            </div>
            <h1 className="text-lg font-semibold tracking-tight text-[#F5F5F7] sm:text-xl">
              {activeBlock.title}
            </h1>
            <p className="text-xs text-[#8E8E98]">{activeBlock.detail}</p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate(activeBlock.targetTab, activeBlock.healthSubTab)}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg bg-[#F5C563] px-4 py-2.5 text-xs font-semibold text-[#0B0B0C] hover:bg-[#FAF3D3] transition-colors duration-150"
          >
            <span>{activeBlock.ctaLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </Card>

      {/* 2. Compact Daily Progress Strip (5 clickable pills) */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onNavigate('code')}
          className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
            codingDone
              ? 'border-[#F5C563]/40 bg-[#F5C563]/10 text-[#FAF3D3]'
              : 'border-[#232329] bg-[#131316] text-[#F5F5F7] hover:border-[#F5C563]/40'
          }`}
        >
          <Code2 className="h-3.5 w-3.5 text-[#F5C563]" />
          <span>Coding (Day {activeDay.day})</span>
          {codingDone && <Check className="h-3 w-3" />}
        </button>

        <button
          type="button"
          onClick={() => onNavigate('health', 'workout')}
          className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
            workoutComplete
              ? 'border-[#F5C563]/40 bg-[#F5C563]/10 text-[#FAF3D3]'
              : 'border-[#232329] bg-[#131316] text-[#F5F5F7] hover:border-[#F5C563]/40'
          }`}
        >
          <Dumbbell className="h-3.5 w-3.5 text-[#F5C563]" />
          <span>
            Workout ({workoutDoneCount}/{workoutTotal})
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('health', 'nutrition')}
          className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
            waterPct >= 100
              ? 'border-[#F5C563]/40 bg-[#F5C563]/10 text-[#FAF3D3]'
              : 'border-[#232329] bg-[#131316] text-[#F5F5F7] hover:border-[#F5C563]/40'
          }`}
        >
          <Droplets className="h-3.5 w-3.5 text-[#F5C563]" />
          <span className="font-mono">
            Water ({todayWaterMl}/{state.waterTargetMl} ml)
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('speak')}
          className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
            talkingDone
              ? 'border-[#F5C563]/40 bg-[#F5C563]/10 text-[#FAF3D3]'
              : 'border-[#232329] bg-[#131316] text-[#F5F5F7] hover:border-[#F5C563]/40'
          }`}
        >
          <Mic className="h-3.5 w-3.5 text-[#F5C563]" />
          <span>Talking Skills {talkingDone ? '✓' : ''}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('health', 'wellness')}
          className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
            skincareBlocksDone === 3
              ? 'border-[#F5C563]/40 bg-[#F5C563]/10 text-[#FAF3D3]'
              : 'border-[#232329] bg-[#131316] text-[#F5F5F7] hover:border-[#F5C563]/40'
          }`}
        >
          <Sparkles className="h-3.5 w-3.5 text-[#F5C563]" />
          <span>
            Skincare & Posture ({skincareBlocksDone}/3)
          </span>
        </button>
      </div>

      {/* 3. Quick-Action Row (Zero page reloads) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Water 1-Tap Card */}
        <Card className="flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F5F5F7]">
              <Droplets className="h-4 w-4 text-[#F5C563]" />
              <span>Hydration</span>
            </div>
            <span className="font-mono text-xs text-[#FAF3D3]">
              {todayWaterMl} / {state.waterTargetMl} ml ({waterPct}%)
            </span>
          </div>
          <ProgressBar value={waterPct} />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onAddWater(250)}
              className="flex-1 min-h-[44px] rounded-lg border border-[#F5C563]/30 bg-[#F5C563]/10 font-mono text-xs font-semibold text-[#FAF3D3] hover:bg-[#F5C563] hover:text-[#0B0B0C] transition-colors duration-150"
            >
              +250 ml
            </button>
            <button
              type="button"
              onClick={() => onAddWater(500)}
              className="flex-1 min-h-[44px] rounded-lg border border-[#F5C563]/30 bg-[#F5C563]/10 font-mono text-xs font-semibold text-[#FAF3D3] hover:bg-[#F5C563] hover:text-[#0B0B0C] transition-colors duration-150"
            >
              +500 ml
            </button>
          </div>
        </Card>

        {/* Quick Git Commit Input Bar */}
        <Card className="flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F5F5F7]">
              <GitCommitHorizontal className="h-4 w-4 text-[#F5C563]" />
              <span>Daily Git Commit</span>
            </div>
            <span className="font-mono text-[11px] text-[#8E8E98]">
              {todayCommitsCount > 0 ? `${todayCommitsCount} logged today` : 'Pending today'}
            </span>
          </div>
          <form onSubmit={handleQuickCommit} className="space-y-2">
            <div className="flex gap-1.5">
              {COMMIT_PREFIXES.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    const clean = commitMsg.replace(/^(feat|fix|chore|docs|refactor):\s*/, '');
                    setCommitMsg(`${p} ${clean}`);
                  }}
                  className="rounded border border-[#232329] bg-[#0B0B0C] px-2 py-1 font-mono text-[11px] text-[#F5C563] hover:border-[#F5C563]/40"
                >
                  {p}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={commitMsg}
                onChange={(e) => setCommitMsg(e.target.value)}
                placeholder="feat: implement express error handler"
                className="min-h-[44px] flex-1 rounded-lg border border-[#232329] bg-[#0B0B0C] px-3 font-mono text-xs text-[#F5F5F7] placeholder-[#8E8E98] focus:border-[#F5C563]/50 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-[#F5C563] px-3.5 text-xs font-semibold text-[#0B0B0C] hover:bg-[#FAF3D3] transition-colors duration-150"
              >
                <Plus className="h-3.5 w-3.5" />
                Log
              </button>
            </div>
            {commitError && <p className="font-mono text-[11px] text-red-400">{commitError}</p>}
          </form>
        </Card>

        {/* 1-Tap AM / Post-Workout / Night Skincare Checkboxes */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F5F5F7]">
              <Sparkles className="h-4 w-4 text-[#F5C563]" />
              <span>1-Tap Skincare</span>
            </div>
            <span className="font-mono text-[11px] text-[#FAF3D3]">{skincareBlocksDone}/3</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'am', label: 'AM', done: amDone },
                { id: 'pw', label: 'Post-Workout', done: pwDone },
                { id: 'pm', label: 'Night', done: pmDone },
              ] as const
            ).map((blk) => (
              <button
                key={blk.id}
                type="button"
                onClick={() => onToggleSkincareBlock(blk.id)}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-medium transition-colors duration-150 ${
                  blk.done
                    ? 'border-[#F5C563] bg-[#F5C563]/15 text-[#FAF3D3]'
                    : 'border-[#232329] bg-[#0B0B0C] text-[#A1A1AA] hover:border-[#F5C563]/40'
                }`}
              >
                {blk.done && <Check className="h-3.5 w-3.5" />}
                <span className="truncate">{blk.label}</span>
              </button>
            ))}
          </div>
        </Card>

        {/* 1-Tap Stomach Status Pill */}
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F5F5F7]">
              <HeartPulse className="h-4 w-4 text-[#F5C563]" />
              <span>Stomach Check-In</span>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('health', 'wellness')}
              className="font-mono text-[11px] text-[#8E8E98] hover:text-[#FAF3D3]"
            >
              Details →
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {STOMACH_QUICK.map((status) => {
              const active = wellnessLog.stomachStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => onSetStomachStatus(status)}
                  className={`min-h-[44px] rounded-lg border px-3 py-2 text-xs font-medium transition-colors duration-150 ${
                    active
                      ? 'border-[#F5C563] bg-[#F5C563]/15 text-[#FAF3D3]'
                      : 'border-[#232329] bg-[#0B0B0C] text-[#A1A1AA] hover:border-[#F5C563]/40'
                  }`}
                >
                  {status}
                </button>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Collapsible Compact Today's Schedule (09:00 AM - 01:00 AM) */}
      <Card className="p-3 sm:p-4">
        <button
          type="button"
          onClick={() => setShowTimeline((v) => !v)}
          className="flex min-h-[40px] w-full items-center justify-between text-left"
        >
          <span className="flex items-center gap-2 text-xs font-semibold text-[#F5F5F7]">
            <Clock className="h-4 w-4 text-[#F5C563]" />
            Today’s Schedule (09:00 AM – 01:00 AM)
            <span className="font-mono text-[11px] text-[#8E8E98]">
              · {getCurrentHHMM(nowClock)}
            </span>
          </span>
          {showTimeline ? (
            <ChevronDown className="h-4 w-4 text-[#8E8E98]" />
          ) : (
            <ChevronRight className="h-4 w-4 text-[#8E8E98]" />
          )}
        </button>

        {showTimeline && (
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {DAILY_ROUTINE_TIMELINE.map((blk) => {
              const isCurrent = blk.id === activeBlock.id;
              return (
                <button
                  key={blk.id}
                  type="button"
                  onClick={() => onNavigate(blk.targetTab, blk.healthSubTab)}
                  className={`rounded-lg border p-2.5 text-left transition-colors duration-150 ${
                    isCurrent
                      ? 'border-[#F5C563]/50 bg-[#F5C563]/10'
                      : 'border-[#232329] bg-[#0B0B0C] hover:border-[#2E2E36]'
                  }`}
                >
                  <div className="font-mono text-[11px] text-[#F5C563]">{blk.timeLabel}</div>
                  <div className="mt-0.5 text-xs font-medium text-[#F5F5F7]">{blk.title}</div>
                </button>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
};
