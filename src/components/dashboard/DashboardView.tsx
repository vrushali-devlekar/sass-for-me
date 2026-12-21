import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  GitCommitHorizontal,
  Plus,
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
import {
  formatHM,
  formatHMS,
  getActiveStudyElapsedMs,
  getCompletedStudyMs,
  getCurrentBreakElapsedMs,
} from '../../storage/checkins';
import { createEmptyDayProgress } from '../../storage/repository';
import type {
  DailyCheckInLog,
  DevPulseState,
  NavTab,
  StomachStatus,
  WellnessDailyLog,
} from '../../types';
import { computeSprintWeeksSummary, computeWeeklyActivity } from '../../utils/codingMetrics';
import { getCurrentHHMM, getLastNDaysKeys, getTodayKey } from '../../utils/date';

interface DashboardViewProps {
  state: DevPulseState;
  todayCheckIn?: DailyCheckInLog;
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
  todayCheckIn,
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
    const hasLiveTimer =
      Boolean(todayCheckIn?.activeStudy) ||
      todayCheckIn?.lunch.status === 'eating' ||
      todayCheckIn?.dinner.status === 'eating';
    const id = window.setInterval(
      () => setNowClock(new Date()),
      hasLiveTimer ? 1000 : 30000
    );
    return () => window.clearInterval(id);
  }, [todayCheckIn]);

  const todayKey = getTodayKey();
  const nowMs = nowClock.getTime();
  const { block: activeBlock, elapsedMin, remainingMin } = getActiveRoutineTiming(nowClock);

  const activeDay =
    CURRICULUM_21_DAYS.find((d) => d.day === state.activeCodingDay) ?? CURRICULUM_21_DAYS[5];
  const dayProgress = state.codingProgress[activeDay.day] ?? createEmptyDayProgress();
  const codingDone = dayProgress.completed;

  const activeWeekNum: 1 | 2 | 3 = activeDay.day <= 7 ? 1 : activeDay.day <= 14 ? 2 : 3;
  const activeWeekSummary = computeSprintWeeksSummary(state.codingProgress).find(
    (w) => w.week === activeWeekNum
  );
  const weeklyActivity = computeWeeklyActivity(state.codingProgress, state.codingItemTimestamps);

  const activeStudy = todayCheckIn?.activeStudy ?? null;
  const totalLoggedStudyMs =
    (todayCheckIn?.completedStudies ?? []).reduce((s, item) => s + getCompletedStudyMs(item), 0) +
    (activeStudy ? getActiveStudyElapsedMs(activeStudy, nowMs) : 0);

  const checkInPillLabel = activeStudy
    ? activeStudy.status === 'STUDYING'
      ? `STUDYING · ${formatHMS(getActiveStudyElapsedMs(activeStudy, nowMs))}`
      : `ON BREAK · ${formatHMS(getCurrentBreakElapsedMs(activeStudy, nowMs))}`
    : todayCheckIn?.lunch.status === 'eating' && todayCheckIn.lunch.startMs !== undefined
      ? `LUNCH · ${formatHMS(nowMs - todayCheckIn.lunch.startMs)}`
      : todayCheckIn?.dinner.status === 'eating' && todayCheckIn.dinner.startMs !== undefined
        ? `DINNER · ${formatHMS(nowMs - todayCheckIn.dinner.startMs)}`
        : totalLoggedStudyMs > 0
          ? `LOGGED · ${formatHM(totalLoggedStudyMs)}`
          : 'CHECK-IN · IDLE';

  const todayWorkout =
    WORKOUT_SPLIT.find((w) => w.dayIndex === nowClock.getDay()) ?? WORKOUT_SPLIT[0];
  const workoutLog = state.workoutLogs[todayKey];
  const workoutDoneCount = workoutLog?.exercisesDone.length ?? 0;
  const workoutTotal = todayWorkout.exercises.length;
  const workoutComplete = workoutTotal > 0 && workoutDoneCount >= workoutTotal;
  const workoutPct = workoutTotal > 0 ? Math.round((workoutDoneCount / workoutTotal) * 100) : 0;

  const todayWaterMl = (state.waterLogs[todayKey] ?? []).reduce((s, e) => s + e.amountMl, 0);
  const waterPct = Math.min(100, Math.round((todayWaterMl / state.waterTargetMl) * 100));
  const waterDotsFilled = Math.round((waterPct / 100) * 10);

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
  const last7Keys = getLastNDaysKeys(7);

  const dailyPillars = [
    codingDone,
    workoutComplete,
    waterPct >= 100,
    talkingDone,
    skincareBlocksDone === 3,
  ];
  const dailyDoneCount = dailyPillars.filter(Boolean).length;
  const dailyOverallPct = Math.round((dailyDoneCount / dailyPillars.length) * 100);
  const segmentedTotal = 12;
  const segmentedFilled = Math.round((dailyOverallPct / 100) * segmentedTotal);

  const sparkMax = Math.max(1, ...weeklyActivity.days.map((d) => d.count));
  const sparkPoints = weeklyActivity.days
    .map((d, idx) => {
      const x = (idx / 6) * 220 + 10;
      const y = 52 - (d.count / sparkMax) * 40;
      return `${x},${y}`;
    })
    .join(' ');

  const studySessionsCount =
    (todayCheckIn?.completedStudies.length ?? 0) + (activeStudy ? 1 : 0);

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
    <div className="space-y-4">
      {/* Top Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onNavigate('log')}
          className={`inline-flex min-h-[36px] items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-[11px] font-medium transition-colors ${
            activeStudy?.status === 'STUDYING'
              ? 'border-[#3B82F6] bg-[#1E293B] text-[#60A5FA]'
              : activeStudy?.status === 'ON_BREAK'
                ? 'border-[#92400E] bg-[#271C11] text-[#FBBF24]'
                : 'border-[#2A2A32] bg-[#1E1E24] text-[#F4F4F5] hover:bg-[#27272F]'
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          <span>{checkInPillLabel}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate(activeBlock.targetTab, activeBlock.healthSubTab)}
          className="inline-flex min-h-[38px] items-center justify-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-1.5 text-xs font-semibold text-[#FFFFFF] transition-colors duration-150 hover:bg-[#2563EB]"
        >
          <span>{activeBlock.ctaLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Main 2/3 + 1/3 Solid Bento Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left 2/3 Column */}
        <div className="space-y-4 lg:col-span-8">
          {/* Active Focus Card */}
          <div className="rounded-2xl border border-[#242429] bg-[#141417] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-[11px]">
                <span className="inline-flex items-center gap-1.5 rounded bg-[#1E293B] px-2 py-0.5 font-semibold text-[#60A5FA]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#3B82F6] animate-pulse" />
                  ACTIVE BLOCK
                </span>
                <span className="text-[#F4F4F5]">{activeBlock.timeLabel}</span>
              </div>
              <span className="font-mono text-[11px] text-[#A1A1AA]">
                {elapsedMin}m elapsed · {remainingMin}m left
              </span>
            </div>
            <div className="mt-2.5 text-base font-semibold tracking-tight text-[#F4F4F5] sm:text-lg">
              {activeBlock.title}
            </div>
            <p className="mt-1 text-xs text-[#A1A1AA]">{activeBlock.detail}</p>
          </div>

          {/* 6-Tile Dot-Matrix Telemetry Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {/* Tile 1: Coding Sprint */}
            <button
              type="button"
              onClick={() => onNavigate('code')}
              className="flex flex-col justify-between rounded-2xl border border-[#242429] bg-[#141417] p-5 text-left transition-colors duration-150 hover:border-[#3A3A46] hover:bg-[#19191D]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#A1A1AA]">Coding Sprint</span>
                <span className="rounded bg-[#1E293B] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#60A5FA]">
                  W{activeWeekNum} {activeWeekSummary?.pct ?? 0}%
                </span>
              </div>
              <div className="my-3 flex items-baseline gap-2">
                <span className="font-mono text-3xl font-semibold tracking-tight text-[#F4F4F5]">
                  D{String(activeDay.day).padStart(2, '0')}
                </span>
                <span className="font-mono text-[11px] text-[#71717A]">/ 21</span>
              </div>
              <div className="space-y-1.5">
                <div className="grid grid-cols-10 gap-1">
                  {Array.from({ length: 10 }).map((_, idx) => {
                    const filled =
                      idx < Math.round(((activeWeekSummary?.pct ?? 0) / 100) * 10);
                    return (
                      <span
                        key={idx}
                        className={`h-2 rounded-sm ${
                          filled ? 'bg-[#3B82F6]' : 'bg-[#1E1E24]'
                        }`}
                      />
                    );
                  })}
                </div>
                <div className="truncate text-[10px] text-[#71717A]">{activeDay.title}</div>
              </div>
            </button>

            {/* Tile 2: Study Timer + Dotted Session Strip */}
            <button
              type="button"
              onClick={() => onNavigate('log')}
              className="flex flex-col justify-between rounded-2xl border border-[#242429] bg-[#141417] p-5 text-left transition-colors duration-150 hover:border-[#3A3A46] hover:bg-[#19191D]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#A1A1AA]">Study Logged</span>
                <span
                  className={`h-2 w-2 rounded-full ${
                    activeStudy?.status === 'STUDYING'
                      ? 'bg-[#3B82F6] animate-pulse'
                      : activeStudy?.status === 'ON_BREAK'
                        ? 'bg-[#FBBF24]'
                        : 'bg-[#2A2A32]'
                  }`}
                />
              </div>
              <div className="my-3 font-mono text-2xl font-semibold tracking-tight text-[#F4F4F5]">
                {activeStudy
                  ? formatHMS(getActiveStudyElapsedMs(activeStudy, nowMs))
                  : formatHM(totalLoggedStudyMs)}
              </div>
              <div className="space-y-1.5">
                <div className="grid grid-cols-8 gap-1">
                  {Array.from({ length: 8 }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-2 rounded-full ${
                        idx < studySessionsCount ? 'bg-[#60A5FA]' : 'bg-[#1E1E24]'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between font-mono text-[10px] text-[#71717A]">
                  <span>{studySessionsCount} session(s)</span>
                  <span className="text-[#60A5FA]">/log</span>
                </div>
              </div>
            </button>

            {/* Tile 3: Workout */}
            <button
              type="button"
              onClick={() => onNavigate('health', 'workout')}
              className="flex flex-col justify-between rounded-2xl border border-[#242429] bg-[#141417] p-5 text-left transition-colors duration-150 hover:border-[#3A3A46] hover:bg-[#19191D]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#A1A1AA]">Training</span>
                <span className="font-mono text-[10px] text-[#A1A1AA]">{workoutPct}%</span>
              </div>
              <div className="my-3 flex items-baseline gap-1.5">
                <span className="font-mono text-3xl font-semibold tracking-tight text-[#F4F4F5]">
                  {workoutDoneCount}
                </span>
                <span className="font-mono text-xs text-[#71717A]">/ {workoutTotal} ex</span>
              </div>
              <div className="grid grid-cols-8 gap-1">
                {Array.from({ length: Math.max(1, workoutTotal) })
                  .slice(0, 8)
                  .map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-2 rounded-sm ${
                        idx < workoutDoneCount ? 'bg-[#60A5FA]' : 'bg-[#1E1E24]'
                      }`}
                    />
                  ))}
              </div>
            </button>

            {/* Tile 4: 1 L Water Dot-Matrix */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#242429] bg-[#141417] p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#A1A1AA]">Water (1 L)</span>
                <span className="font-mono text-[10px] text-[#60A5FA]">{waterPct}%</span>
              </div>
              <div className="my-2.5 flex items-baseline gap-1.5">
                <span className="font-mono text-2xl font-semibold tracking-tight text-[#F4F4F5]">
                  {todayWaterMl}
                </span>
                <span className="font-mono text-[11px] text-[#71717A]">
                  / {state.waterTargetMl} ml
                </span>
              </div>
              <div className="mb-2.5 grid grid-cols-10 gap-1">
                {Array.from({ length: 10 }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`h-2 rounded-full ${
                      idx < waterDotsFilled ? 'bg-[#60A5FA]' : 'bg-[#1E1E24]'
                    }`}
                  />
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onAddWater(250)}
                  className="min-h-[34px] rounded-lg border border-[#2A2A32] bg-[#1E1E24] font-mono text-[11px] font-medium text-[#F4F4F5] hover:bg-[#27272F]"
                >
                  +250
                </button>
                <button
                  type="button"
                  onClick={() => onAddWater(500)}
                  className="min-h-[34px] rounded-lg bg-[#3B82F6] font-mono text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#2563EB]"
                >
                  +500
                </button>
              </div>
            </div>

            {/* Tile 5: Git Commits (7-day cell strip) */}
            <button
              type="button"
              onClick={() => onNavigate('code')}
              className="flex flex-col justify-between rounded-2xl border border-[#242429] bg-[#141417] p-5 text-left transition-colors duration-150 hover:border-[#3A3A46] hover:bg-[#19191D]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#A1A1AA]">Git Commits</span>
                <span className="font-mono text-[10px] text-[#A1A1AA]">
                  {state.streakDays}d streak
                </span>
              </div>
              <div className="my-3 flex items-baseline gap-1.5">
                <span className="font-mono text-3xl font-semibold tracking-tight text-[#F4F4F5]">
                  {todayCommitsCount}
                </span>
                <span className="font-mono text-[11px] text-[#71717A]">today</span>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {last7Keys.map((dk) => {
                  const count = state.commits.filter((c) => c.dateKey === dk).length;
                  return (
                    <span
                      key={dk}
                      title={`${dk}: ${count} commit(s)`}
                      className={`h-3 rounded-sm ${
                        count >= 2
                          ? 'bg-[#60A5FA]'
                          : count === 1
                            ? 'bg-[#2563EB]'
                            : 'bg-[#1E1E24]'
                      }`}
                    />
                  );
                })}
              </div>
            </button>

            {/* Tile 6: Wellness & Gut 1-Tap (Solid Buttons) */}
            <div className="flex flex-col justify-between rounded-2xl border border-[#242429] bg-[#141417] p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#A1A1AA]">Wellness &amp; Gut</span>
                <button
                  type="button"
                  onClick={() => onNavigate('health', 'wellness')}
                  className="rounded bg-[#1E1E24] px-1.5 py-0.5 font-mono text-[10px] text-[#60A5FA] hover:bg-[#27272F]"
                >
                  {skincareBlocksDone}/3
                </button>
              </div>
              <div className="my-2.5 grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'am', label: 'AM', done: amDone },
                    { id: 'pw', label: 'PW', done: pwDone },
                    { id: 'pm', label: 'PM', done: pmDone },
                  ] as const
                ).map((blk) => (
                  <button
                    key={blk.id}
                    type="button"
                    onClick={() => onToggleSkincareBlock(blk.id)}
                    className={`min-h-[32px] rounded-lg border font-mono text-[10px] font-medium transition-colors ${
                      blk.done
                        ? 'border-[#3B82F6] bg-[#3B82F6] text-[#FFFFFF]'
                        : 'border-[#2A2A32] bg-[#1E1E24] text-[#A1A1AA] hover:bg-[#27272F] hover:text-[#F4F4F5]'
                    }`}
                  >
                    {blk.done ? `✓ ${blk.label}` : blk.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {STOMACH_QUICK.map((status) => {
                  const active = wellnessLog.stomachStatus === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => onSetStomachStatus(status)}
                      className={`min-h-[30px] rounded-lg border font-mono text-[10px] font-medium transition-colors ${
                        active
                          ? 'border-[#F4F4F5] bg-[#F4F4F5] text-[#0B0B0D]'
                          : 'border-[#2A2A32] bg-[#1E1E24] text-[#A1A1AA] hover:bg-[#27272F] hover:text-[#F4F4F5]'
                      }`}
                    >
                      {status}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Quick Git Commit Bar */}
          <div className="rounded-2xl border border-[#242429] bg-[#141417] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#F4F4F5]">
                <GitCommitHorizontal className="h-4 w-4 text-[#60A5FA]" />
                <span>Quick Conventional Commit</span>
              </div>
              <div className="flex gap-1.5">
                {COMMIT_PREFIXES.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      const clean = commitMsg.replace(/^(feat|fix|chore|docs|refactor):\s*/, '');
                      setCommitMsg(`${p} ${clean}`);
                    }}
                    className="rounded-md border border-[#2A2A32] bg-[#1E1E24] px-2.5 py-1 font-mono text-[10px] font-medium text-[#60A5FA] hover:bg-[#27272F]"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <form onSubmit={handleQuickCommit} className="flex gap-2">
              <input
                type="text"
                value={commitMsg}
                onChange={(e) => setCommitMsg(e.target.value)}
                placeholder="feat: implement express error handler"
                className="min-h-[42px] flex-1 rounded-lg border border-[#2A2A32] bg-[#0B0B0D] px-3 font-mono text-xs text-[#F4F4F5] placeholder-[#71717A] focus:border-[#3B82F6] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex min-h-[42px] items-center gap-1 rounded-lg bg-[#3B82F6] px-4 text-xs font-semibold text-[#FFFFFF] hover:bg-[#2563EB] transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                Log
              </button>
            </form>
            {commitError && <p className="mt-1.5 font-mono text-[11px] text-[#F87171]">{commitError}</p>}
          </div>
        </div>

        {/* Right 1/3 Column */}
        <div className="space-y-4 lg:col-span-4">
          {/* Card 1: Weekly Pace Sparkline */}
          <div className="rounded-2xl border border-[#242429] bg-[#141417] p-5 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs font-medium text-[#A1A1AA]">Weekly Coding Pace</div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-mono text-2xl font-semibold text-[#F4F4F5]">
                    {activeWeekSummary?.pct ?? 0}%
                  </span>
                  <span className="font-mono text-[11px] text-[#60A5FA]">
                    {weeklyActivity.totalThisWeek} items
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('code')}
                className="rounded-md border border-[#2A2A32] bg-[#1E1E24] px-2 py-1 font-mono text-[10px] text-[#A1A1AA] hover:bg-[#27272F] hover:text-[#F4F4F5]"
              >
                /code →
              </button>
            </div>

            <svg viewBox="0 0 240 60" className="h-16 w-full overflow-visible">
              <polyline
                fill="none"
                stroke="#3B82F6"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={sparkPoints}
              />
              {weeklyActivity.days.map((d, idx) => {
                const x = (idx / 6) * 220 + 10;
                const y = 52 - (d.count / sparkMax) * 40;
                return (
                  <circle
                    key={d.dateKey}
                    cx={x}
                    cy={y}
                    r={d.isToday ? 3.5 : 2}
                    fill={d.isToday ? '#60A5FA' : '#3B82F6'}
                  />
                );
              })}
            </svg>

            <div className="flex justify-between font-mono text-[10px] text-[#71717A]">
              {weeklyActivity.days.map((d) => (
                <span key={d.dateKey} className={d.isToday ? 'text-[#60A5FA] font-semibold' : ''}>
                  {d.label[0]}
                </span>
              ))}
            </div>
          </div>

          {/* Card 2: Routine Status */}
          <div className="rounded-2xl border border-[#242429] bg-[#141417] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#A1A1AA]">Routine Status</span>
              <span className="rounded bg-[#1E1E24] px-2 py-0.5 font-mono text-[10px] text-[#A1A1AA]">
                LIVE
              </span>
            </div>

            <div className="space-y-2 text-xs">
              {[
                {
                  label: 'Study Check-In',
                  status: activeStudy?.status ?? 'IDLE',
                  ok: Boolean(activeStudy),
                  onClick: () => onNavigate('log'),
                },
                {
                  label: 'Lunch Log',
                  status:
                    todayCheckIn?.lunch.status === 'done'
                      ? 'Done'
                      : todayCheckIn?.lunch.status === 'eating'
                        ? 'Eating'
                        : 'Pending',
                  ok: todayCheckIn?.lunch.status === 'done',
                  onClick: () => onNavigate('log'),
                },
                {
                  label: 'Dinner Log',
                  status:
                    todayCheckIn?.dinner.status === 'done'
                      ? 'Done'
                      : todayCheckIn?.dinner.status === 'eating'
                        ? 'Eating'
                        : 'Pending',
                  ok: todayCheckIn?.dinner.status === 'done',
                  onClick: () => onNavigate('log'),
                },
                {
                  label: 'Talking Skills',
                  status: talkingDone ? 'Uploaded' : 'Pending',
                  ok: talkingDone,
                  onClick: () => onNavigate('speak'),
                },
              ].map((row) => (
                <button
                  key={row.label}
                  type="button"
                  onClick={row.onClick}
                  className="flex w-full items-center justify-between rounded-lg border border-[#2A2A32] bg-[#1E1E24] px-3 py-2 text-left hover:bg-[#27272F]"
                >
                  <span className="text-[#F4F4F5]">{row.label}</span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#A1A1AA]">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        row.ok ? 'bg-[#3B82F6]' : 'bg-[#52525B]'
                      }`}
                    />
                    {row.status}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Card 3: Segmented Daily Completion */}
          <div className="rounded-2xl border border-[#242429] bg-[#141417] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#A1A1AA]">Daily Analytics</span>
              <span className="font-mono text-[10px] text-[#71717A]">
                {dailyDoneCount}/{dailyPillars.length} pillars
              </span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-2xl font-semibold text-[#F4F4F5]">
                {dailyOverallPct}%
              </span>
              <span className="font-mono text-[11px] text-[#60A5FA]">
                {dailyPillars.filter(Boolean).length === 5 ? 'All clear' : 'In progress'}
              </span>
            </div>
            <div className="grid grid-cols-12 gap-1">
              {Array.from({ length: segmentedTotal }).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-4 rounded-sm transition-colors ${
                    idx < segmentedFilled ? 'bg-[#3B82F6]' : 'bg-[#1E1E24]'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Collapsible Today's Schedule */}
      <div className="rounded-2xl border border-[#242429] bg-[#141417] p-5">
        <button
          type="button"
          onClick={() => setShowTimeline((v) => !v)}
          className="flex min-h-[36px] w-full items-center justify-between rounded-lg bg-[#1E1E24] px-3 py-2 text-left hover:bg-[#27272F]"
        >
          <span className="flex items-center gap-2 text-xs font-semibold text-[#F4F4F5]">
            <Clock className="h-4 w-4 text-[#60A5FA]" />
            Today&apos;s Schedule (09:00 AM – 01:00 AM)
            <span className="font-mono text-[11px] text-[#A1A1AA]">
              · {getCurrentHHMM(nowClock)}
            </span>
          </span>
          {showTimeline ? (
            <ChevronDown className="h-4 w-4 text-[#A1A1AA]" />
          ) : (
            <ChevronRight className="h-4 w-4 text-[#A1A1AA]" />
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
                  className={`rounded-lg border p-3 text-left transition-colors duration-150 ${
                    isCurrent
                      ? 'border-[#3B82F6] bg-[#2B2B36]'
                      : 'border-[#2A2A32] bg-[#1E1E24] hover:bg-[#27272F]'
                  }`}
                >
                  <div className="font-mono text-[11px] text-[#60A5FA]">{blk.timeLabel}</div>
                  <div className="mt-0.5 flex items-center justify-between gap-2 text-xs font-medium text-[#F4F4F5]">
                    <span>{blk.title}</span>
                    {isCurrent && <Check className="h-3.5 w-3.5 text-[#60A5FA]" />}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
