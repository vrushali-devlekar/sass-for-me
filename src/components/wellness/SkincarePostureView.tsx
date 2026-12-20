import React, { useEffect, useState } from 'react';
import {
  Check,
  HeartPulse,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  Timer,
} from 'lucide-react';
import {
  FACE_MASSAGE_STEPS,
  GUT_HABITS,
  POSTURE_MICRO_DRILLS,
  SKINCARE_AM_STEPS,
  SKINCARE_PM_STEPS,
  SKINCARE_POST_WORKOUT_STEPS,
} from '../../data/skincare';
import type {
  DevPulseState,
  SkinStatus,
  StomachStatus,
  WellnessDailyLog,
} from '../../types';
import { getTodayKey } from '../../utils/date';
import { Badge, Card, ProgressBar, SectionHeader } from '../ui/Primitives';

interface SkincarePostureViewProps {
  state: DevPulseState;
  onUpdateWellnessLog: (
    dateKey: string,
    updater: (prev: WellnessDailyLog) => WellnessDailyLog
  ) => void;
  onToggleNightScheduleDay: (dayIndex: number) => void;
  onMarkPillowcaseChanged: () => void;
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const STOMACH_OPTIONS: StomachStatus[] = ['Calm', 'Bloated', 'Acidity', 'Upset'];
const SKIN_OPTIONS: SkinStatus[] = ['Balanced', 'Extra Oily', 'New Breakout'];

export const SkincarePostureView: React.FC<SkincarePostureViewProps> = ({
  state,
  onUpdateWellnessLog,
  onToggleNightScheduleDay,
  onMarkPillowcaseChanged,
}) => {
  const todayKey = getTodayKey();
  const todayDayIdx = new Date().getDay();
  const log: WellnessDailyLog = state.wellnessLogs[todayKey] ?? {
    amStepsDone: [],
    postWorkoutStepsDone: [],
    pmStepsDone: [],
    postureResetsCount: 0,
    faceMassageDone: false,
    gutHabitsDone: [],
    triggerNote: '',
  };

  // Skincare step timer
  const [stepTimerLabel, setStepTimerLabel] = useState<string>('Ready');
  const [stepTimerSec, setStepTimerSec] = useState<number>(0);
  const [stepTimerRunning, setStepTimerRunning] = useState<boolean>(false);

  // Posture 2-min drill timer
  const [postureSec, setPostureSec] = useState<number>(120);
  const [postureRunning, setPostureRunning] = useState<boolean>(false);

  // 5-min guided face massage timer (300s total, 5 steps x 60s)
  const [massageSec, setMassageSec] = useState<number>(300);
  const [massageRunning, setMassageRunning] = useState<boolean>(false);

  useEffect(() => {
    if (!stepTimerRunning) return;
    const id = window.setInterval(() => {
      setStepTimerSec((s) => {
        if (s <= 1) {
          setStepTimerRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [stepTimerRunning]);

  useEffect(() => {
    if (!postureRunning) return;
    const id = window.setInterval(() => {
      setPostureSec((s) => {
        if (s <= 1) {
          setPostureRunning(false);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [postureRunning]);

  useEffect(() => {
    if (!massageRunning) return;
    const id = window.setInterval(() => {
      setMassageSec((s) => {
        if (s <= 1) {
          setMassageRunning(false);
          onUpdateWellnessLog(todayKey, (prev) => ({ ...prev, faceMassageDone: true }));
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [massageRunning, todayKey]);

  const toggleArr = (arr: string[], id: string) =>
    arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];

  const amDone = log.amStepsDone.length === SKINCARE_AM_STEPS.length;
  const pwDone = log.postWorkoutStepsDone.length === SKINCARE_POST_WORKOUT_STEPS.length;
  const pmDone = log.pmStepsDone.length === SKINCARE_PM_STEPS.length;

  const totalSkinSteps =
    SKINCARE_AM_STEPS.length + SKINCARE_POST_WORKOUT_STEPS.length + SKINCARE_PM_STEPS.length;
  const completedSkinSteps =
    log.amStepsDone.length + log.postWorkoutStepsDone.length + log.pmStepsDone.length;
  const skinPct = Math.round((completedSkinSteps / totalSkinSteps) * 100);

  const tonightMode = state.nightActivesSchedule[todayDayIdx] ?? 'recovery';

  // Days since pillowcase changed
  const daysSincePillowcase = Math.max(
    0,
    Math.floor(
      (new Date(todayKey).getTime() - new Date(state.lastPillowcaseChangedDate).getTime()) /
        86400000
    )
  );

  const currentMassageStepIndex = Math.min(
    FACE_MASSAGE_STEPS.length - 1,
    Math.floor((300 - massageSec) / 60)
  );
  const currentMassageStep = FACE_MASSAGE_STEPS[currentMassageStepIndex];

  // Recent gut/skin logs (last 5 days with status)
  const recentPatternLogs = Object.entries(state.wellnessLogs)
    .filter(([, v]) => v.stomachStatus || v.skinStatus || v.triggerNote)
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F7] sm:text-2xl">
            Skincare, Face & Posture
          </h1>
          <p className="mt-1 text-xs text-[#8E8E98]">
            Oily-skin routine, desk posture/jaw resets, and gut-friendly digestion check-in (09:00 AM – 01:00 AM)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={skinPct === 100 ? 'cream' : 'gold'}>
            <Sparkles className="h-3 w-3" />
            Skincare {skinPct}%
          </Badge>
          <Badge variant="zinc">Posture Resets: {log.postureResetsCount}</Badge>
          <Badge variant={log.stomachStatus === 'Calm' ? 'cream' : 'zinc'}>
            Gut: {log.stomachStatus ?? 'Not logged'}
          </Badge>
        </div>
      </div>

      {/* 1. Oily Skin & Face Routine */}
      <Card className="space-y-5">
        <SectionHeader
          title="1. Oily Skin & Face Routine (AM, Post-Workout & Night)"
          subtitle="Non-comedogenic, gentle on gut-linked breakouts"
          right={
            stepTimerSec > 0 ? (
              <div className="flex items-center gap-2 rounded-xl border border-[#FAF3D3]/40 bg-[#FAF3D3]/10 px-3 py-1 font-mono text-xs text-[#FAF3D3]">
                <Timer className="h-3.5 w-3.5 text-[#F5C563]" />
                <span>{stepTimerLabel}: {stepTimerSec}s</span>
                <button
                  onClick={() => setStepTimerRunning((r) => !r)}
                  className="text-[#F5C563] hover:underline"
                >
                  {stepTimerRunning ? 'Pause' : 'Resume'}
                </button>
              </div>
            ) : (
              <Badge variant="zinc">{completedSkinSteps}/{totalSkinSteps} steps</Badge>
            )
          }
        />

        <ProgressBar value={skinPct} />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Morning Routine 09:10 AM */}
          <div className="rounded-xl border border-[#232329] bg-[#0B0B0C] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sun className="h-4 w-4 text-[#F5C563]" />
                <div>
                  <div className="font-mono text-[11px] text-[#F5C563]">09:10 AM</div>
                  <div className="text-xs font-semibold text-[#F5F5F7]">Morning Routine</div>
                </div>
              </div>
              <Badge variant={amDone ? 'cream' : 'zinc'}>
                {log.amStepsDone.length}/{SKINCARE_AM_STEPS.length}
              </Badge>
            </div>

            <div className="space-y-2">
              {SKINCARE_AM_STEPS.map((step) => {
                const done = log.amStepsDone.includes(step.id);
                return (
                  <div
                    key={step.id}
                    className={`rounded-lg border p-2.5 ${
                      done ? 'border-[#F5C563]/30 bg-[#F5C563]/5' : 'border-[#232329] bg-[#131316]'
                    }`}
                  >
                    <label className="flex cursor-pointer items-start gap-2">
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() =>
                          onUpdateWellnessLog(todayKey, (prev) => ({
                            ...prev,
                            amStepsDone: toggleArr(prev.amStepsDone, step.id),
                          }))
                        }
                        className="mt-0.5 h-3.5 w-3.5 accent-[#F5C563]"
                      />
                      <div className="flex-1">
                        <div className={`text-xs font-medium ${done ? 'text-[#8E8E98] line-through' : 'text-[#F5F5F7]'}`}>
                          {step.title}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#8E8E98]">{step.note}</p>
                      </div>
                    </label>
                    {step.timerSeconds && (
                      <button
                        type="button"
                        onClick={() => {
                          setStepTimerLabel('AM Step');
                          setStepTimerSec(step.timerSeconds!);
                          setStepTimerRunning(true);
                        }}
                        className="mt-2 inline-flex items-center gap-1 rounded border border-[#232329] bg-[#0B0B0C] px-2 py-0.5 font-mono text-[10px] text-[#FAF3D3] hover:border-[#F5C563]/50"
                      >
                        <Timer className="h-3 w-3 text-[#F5C563]" />
                        {step.timerSeconds}s timer
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Post-Workout Rinse 12:05 PM */}
          <div className="rounded-xl border border-[#232329] bg-[#0B0B0C] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#F5C563]" />
                <div>
                  <div className="font-mono text-[11px] text-[#F5C563]">12:05 PM</div>
                  <div className="text-xs font-semibold text-[#F5F5F7]">Post-Workout & Shower</div>
                </div>
              </div>
              <Badge variant={pwDone ? 'cream' : 'zinc'}>
                {log.postWorkoutStepsDone.length}/{SKINCARE_POST_WORKOUT_STEPS.length}
              </Badge>
            </div>

            <div className="space-y-2">
              {SKINCARE_POST_WORKOUT_STEPS.map((step) => {
                const done = log.postWorkoutStepsDone.includes(step.id);
                return (
                  <div
                    key={step.id}
                    className={`rounded-lg border p-2.5 ${
                      done ? 'border-[#F5C563]/30 bg-[#F5C563]/5' : 'border-[#232329] bg-[#131316]'
                    }`}
                  >
                    <label className="flex cursor-pointer items-start gap-2">
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() =>
                          onUpdateWellnessLog(todayKey, (prev) => ({
                            ...prev,
                            postWorkoutStepsDone: toggleArr(prev.postWorkoutStepsDone, step.id),
                          }))
                        }
                        className="mt-0.5 h-3.5 w-3.5 accent-[#F5C563]"
                      />
                      <div className="flex-1">
                        <div className={`text-xs font-medium ${done ? 'text-[#8E8E98] line-through' : 'text-[#F5F5F7]'}`}>
                          {step.title}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#8E8E98]">{step.note}</p>
                      </div>
                    </label>
                    {step.timerSeconds && (
                      <button
                        type="button"
                        onClick={() => {
                          setStepTimerLabel('Post-Workout');
                          setStepTimerSec(step.timerSeconds!);
                          setStepTimerRunning(true);
                        }}
                        className="mt-2 inline-flex items-center gap-1 rounded border border-[#232329] bg-[#0B0B0C] px-2 py-0.5 font-mono text-[10px] text-[#FAF3D3] hover:border-[#F5C563]/50"
                      >
                        <Timer className="h-3 w-3 text-[#F5C563]" />
                        {step.timerSeconds}s timer
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Night Routine 12:30 AM */}
          <div className="rounded-xl border border-[#232329] bg-[#0B0B0C] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Moon className="h-4 w-4 text-[#FAF3D3]" />
                <div>
                  <div className="font-mono text-[11px] text-[#F5C563]">12:30 AM</div>
                  <div className="text-xs font-semibold text-[#F5F5F7]">Night Routine</div>
                </div>
              </div>
              <Badge variant={pmDone ? 'cream' : 'zinc'}>
                {log.pmStepsDone.length}/{SKINCARE_PM_STEPS.length}
              </Badge>
            </div>

            <div className="rounded-lg border border-[#F5C563]/30 bg-[#F5C563]/10 px-2.5 py-2 text-[11px]">
              <span className="font-mono text-[#F5C563]">TONIGHT ({DAY_LABELS[todayDayIdx]}): </span>
              <span className="font-semibold text-[#FAF3D3]">
                {tonightMode === 'actives'
                  ? 'Niacinamide (5–10%) or Salicylic Acid (2% BHA)'
                  : 'Barrier Recovery Night (Soothing Gel Only, No Actives)'}
              </span>
            </div>

            <div className="space-y-2">
              {SKINCARE_PM_STEPS.map((step) => {
                const done = log.pmStepsDone.includes(step.id);
                return (
                  <div
                    key={step.id}
                    className={`rounded-lg border p-2.5 ${
                      done ? 'border-[#F5C563]/30 bg-[#F5C563]/5' : 'border-[#232329] bg-[#131316]'
                    }`}
                  >
                    <label className="flex cursor-pointer items-start gap-2">
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() =>
                          onUpdateWellnessLog(todayKey, (prev) => ({
                            ...prev,
                            pmStepsDone: toggleArr(prev.pmStepsDone, step.id),
                          }))
                        }
                        className="mt-0.5 h-3.5 w-3.5 accent-[#F5C563]"
                      />
                      <div className="flex-1">
                        <div className={`text-xs font-medium ${done ? 'text-[#8E8E98] line-through' : 'text-[#F5F5F7]'}`}>
                          {step.title}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#8E8E98]">{step.note}</p>
                      </div>
                    </label>
                    {step.timerSeconds && (
                      <button
                        type="button"
                        onClick={() => {
                          setStepTimerLabel('Night Step');
                          setStepTimerSec(step.timerSeconds!);
                          setStepTimerRunning(true);
                        }}
                        className="mt-2 inline-flex items-center gap-1 rounded border border-[#232329] bg-[#0B0B0C] px-2 py-0.5 font-mono text-[10px] text-[#FAF3D3] hover:border-[#F5C563]/50"
                      >
                        <Timer className="h-3 w-3 text-[#F5C563]" />
                        {step.timerSeconds}s timer
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Editable Alternating Treatment Schedule + Weekly Care */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-xl border border-[#232329] bg-[#0B0B0C] p-3.5">
            <div className="mb-2 font-mono text-[11px] text-[#8E8E98]">
              ALTERNATING NIGHT TREATMENT SCHEDULE (CLICK TO TOGGLE)
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 0].map((dIdx) => {
                const mode = state.nightActivesSchedule[dIdx] ?? 'recovery';
                return (
                  <button
                    key={dIdx}
                    type="button"
                    onClick={() => onToggleNightScheduleDay(dIdx)}
                    className={`rounded-lg border p-2 text-center transition-colors ${
                      mode === 'actives'
                        ? 'border-[#FAF3D3]/50 bg-[#FAF3D3] text-[#0B0B0C]'
                        : 'border-[#232329] bg-[#131316] text-[#A1A1AA]'
                    }`}
                  >
                    <div className="font-mono text-[11px] font-semibold">{DAY_LABELS[dIdx]}</div>
                    <div className="mt-0.5 text-[9px] font-mono">
                      {mode === 'actives' ? 'BHA/Niac' : 'Barrier'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#232329] bg-[#0B0B0C] p-3.5 sm:flex-row sm:items-center">
            <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#F5F5F7]">
              <input
                type="checkbox"
                checked={!!log.weeklyClayMaskDone}
                onChange={() =>
                  onUpdateWellnessLog(todayKey, (prev) => ({
                    ...prev,
                    weeklyClayMaskDone: !prev.weeklyClayMaskDone,
                  }))
                }
                className="h-4 w-4 accent-[#F5C563]"
              />
              <span>Weekly Clay Mask / Gentle Exfoliation (1x/wk)</span>
            </label>
            <button
              type="button"
              onClick={onMarkPillowcaseChanged}
              className={`rounded-lg border px-3 py-1.5 font-mono text-[11px] transition-colors ${
                daysSincePillowcase >= 3
                  ? 'border-amber-400/50 bg-amber-500/10 text-amber-300'
                  : 'border-[#232329] bg-[#131316] text-[#FAF3D3]'
              }`}
            >
              Pillowcase: {daysSincePillowcase}d ago (Reset)
            </button>
          </div>
        </div>
      </Card>

      {/* 2. Desk Posture, Face/Jaw Tension & Eye Reset */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Coding Block Posture Micro-Drills */}
        <Card className="lg:col-span-6 space-y-4">
          <SectionHeader
            title="2. Desk Posture & Eye Reset (Every 45–60 min)"
            subtitle="Synced to Coding Blocks: 02:00–05:00 PM, 07:00–09:00 PM, 10:00 PM–12:30 AM"
            right={
              <Badge variant="gold">{log.postureResetsCount} resets today</Badge>
            }
          />

          <div className="flex items-center justify-between rounded-xl border border-[#232329] bg-[#0B0B0C] p-3.5">
            <div>
              <div className="font-mono text-[11px] text-[#8E8E98]">2-MINUTE MICRO-DRILL TIMER</div>
              <div className="font-mono text-2xl font-bold text-[#FAF3D3]">
                {String(Math.floor(postureSec / 60)).padStart(2, '0')}:
                {String(postureSec % 60).padStart(2, '0')}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPostureRunning((r) => !r)}
                className="inline-flex items-center gap-1 rounded-xl bg-[#FAF3D3] px-3 py-2 text-xs font-semibold text-[#0B0B0C] hover:bg-[#FAF3D3]"
              >
                {postureRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {postureRunning ? 'Pause' : 'Start 2m'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPostureRunning(false);
                  setPostureSec(120);
                }}
                className="rounded-xl border border-[#232329] bg-[#131316] p-2 text-[#8E8E98] hover:text-[#F5F5F7]"
                aria-label="Reset posture timer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateWellnessLog(todayKey, (prev) => ({
                    ...prev,
                    postureResetsCount: prev.postureResetsCount + 1,
                  }))
                }
                className="inline-flex items-center gap-1 rounded-xl border border-[#F5C563]/40 bg-[#F5C563]/10 px-3 py-2 text-xs font-semibold text-[#FAF3D3]"
              >
                <Plus className="h-3.5 w-3.5 text-[#F5C563]" />
                Log Reset
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {POSTURE_MICRO_DRILLS.map((drill) => (
              <div
                key={drill.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-[#232329] bg-[#0B0B0C] p-3"
              >
                <div>
                  <div className="text-xs font-semibold text-[#F5F5F7]">{drill.title}</div>
                  <div className="mt-0.5 text-[11px] text-[#8E8E98]">{drill.detail}</div>
                </div>
                <Badge variant="gold" className="shrink-0">
                  {drill.repsOrTime}
                </Badge>
              </div>
            ))}
          </div>
        </Card>

        {/* 5-Minute Face & Neck Tension Release */}
        <Card className="lg:col-span-6 space-y-4">
          <SectionHeader
            title="5-Minute Face & Neck Tension Release"
            subtitle="Run at 05:30 PM or 12:35 AM with clean hands & moisturizer (zero friction)"
            right={
              <Badge variant={log.faceMassageDone ? 'cream' : 'zinc'}>
                {log.faceMassageDone ? 'Done Today' : '5:00 Guided'}
              </Badge>
            }
          />

          <div className="rounded-xl border border-[#FAF3D3]/30 bg-[#FAF3D3]/10 p-3.5">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-mono text-[10px] uppercase text-[#F5C563]">
                  STEP {currentMassageStepIndex + 1} OF {FACE_MASSAGE_STEPS.length}
                </div>
                <div className="text-sm font-semibold text-[#FAF3D3]">
                  {currentMassageStep.title}
                </div>
              </div>
              <div className="font-mono text-2xl font-bold text-[#FAF3D3]">
                {String(Math.floor(massageSec / 60)).padStart(2, '0')}:
                {String(massageSec % 60).padStart(2, '0')}
              </div>
            </div>
            <p className="mt-1.5 text-xs text-[#F5F5F7]/80">{currentMassageStep.detail}</p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setMassageRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FAF3D3] px-3.5 py-2 text-xs font-semibold text-[#0B0B0C] hover:bg-[#FAF3D3]"
              >
                {massageRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {massageRunning ? 'Pause' : 'Start 5m Guided'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMassageRunning(false);
                  setMassageSec(300);
                }}
                className="rounded-xl border border-[#232329] bg-[#131316] p-2 text-[#8E8E98] hover:text-[#F5F5F7]"
                aria-label="Reset face massage timer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateWellnessLog(todayKey, (prev) => ({
                    ...prev,
                    faceMassageDone: !prev.faceMassageDone,
                  }))
                }
                className="ml-auto inline-flex items-center gap-1 rounded-xl border border-[#232329] bg-[#131316] px-3 py-2 text-xs font-medium text-[#FAF3D3]"
              >
                <Check className="h-3.5 w-3.5 text-[#F5C563]" />
                {log.faceMassageDone ? 'Completed' : 'Mark Done'}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            {FACE_MASSAGE_STEPS.map((st, idx) => (
              <div
                key={st.id}
                className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                  massageRunning && idx === currentMassageStepIndex
                    ? 'border-[#FAF3D3] bg-[#FAF3D3] text-[#0B0B0C] font-semibold'
                    : 'border-[#232329] bg-[#0B0B0C] text-[#A1A1AA]'
                }`}
              >
                <span>
                  0{idx + 1}. {st.title}
                </span>
                <span className="font-mono text-[11px]">{st.seconds}s</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* 3. Gut-Friendly Habit & Stomach Sensitivity Tracker */}
      <Card>
        <SectionHeader
          title="3. Gut & Digestion Check-In"
          subtitle="Stomach sensitivity often drives facial oiliness/breakouts & impacts nutrient absorption"
          right={
            <Badge variant="gold">
              <HeartPulse className="h-3 w-3" />
              {log.gutHabitsDone.length}/{GUT_HABITS.length} habits
            </Badge>
          }
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-7">
            {GUT_HABITS.map((habit) => {
              const done = log.gutHabitsDone.includes(habit.id);
              return (
                <label
                  key={habit.id}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-colors ${
                    done
                      ? 'border-[#F5C563]/30 bg-[#F5C563]/5'
                      : 'border-[#232329] bg-[#0B0B0C] hover:border-[#F5C563]/30'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() =>
                      onUpdateWellnessLog(todayKey, (prev) => ({
                        ...prev,
                        gutHabitsDone: toggleArr(prev.gutHabitsDone, habit.id),
                      }))
                    }
                    className="mt-0.5 h-4 w-4 accent-[#F5C563]"
                  />
                  <div>
                    <div className={`text-xs font-medium ${done ? 'text-[#8E8E98] line-through' : 'text-[#F5F5F7]'}`}>
                      {habit.label}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#8E8E98]">{habit.note}</div>
                  </div>
                </label>
              );
            })}
          </div>

          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-xl border border-[#232329] bg-[#0B0B0C] p-4 space-y-3">
              <div>
                <div className="mb-1.5 font-mono text-[11px] text-[#8E8E98]">STOMACH STATUS</div>
                <div className="flex flex-wrap gap-1.5">
                  {STOMACH_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        onUpdateWellnessLog(todayKey, (prev) => ({ ...prev, stomachStatus: opt }))
                      }
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                        log.stomachStatus === opt
                          ? 'border-[#FAF3D3] bg-[#FAF3D3] text-[#0B0B0C]'
                          : 'border-[#232329] bg-[#131316] text-[#A1A1AA]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 font-mono text-[11px] text-[#8E8E98]">SKIN STATUS</div>
                <div className="flex flex-wrap gap-1.5">
                  {SKIN_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() =>
                        onUpdateWellnessLog(todayKey, (prev) => ({ ...prev, skinStatus: opt }))
                      }
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                        log.skinStatus === opt
                          ? 'border-[#F5C563] bg-[#F5C563]/20 text-[#FAF3D3]'
                          : 'border-[#232329] bg-[#131316] text-[#A1A1AA]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                value={log.triggerNote}
                onChange={(e) =>
                  onUpdateWellnessLog(todayKey, (prev) => ({ ...prev, triggerNote: e.target.value }))
                }
                placeholder="Optional 1-line trigger note (e.g. spicy dinner / slept late)"
                className="w-full rounded-lg border border-[#232329] bg-[#131316] px-3 py-2 text-xs text-[#F5F5F7] placeholder-[#8E8E98] focus:border-[#F5C563]/50 focus:outline-none"
              />
            </div>

            {recentPatternLogs.length > 0 && (
              <div className="rounded-xl border border-[#232329] bg-[#0B0B0C] p-3 space-y-1.5">
                <div className="font-mono text-[10px] uppercase text-[#8E8E98]">
                  Recent Gut & Skin Patterns
                </div>
                {recentPatternLogs.map(([date, entry]) => (
                  <div key={date} className="text-[11px] text-[#A1A1AA] border-t border-[#232329] pt-1.5">
                    <span className="font-mono text-[#F5C563] mr-2">{date}</span>
                    <span>Gut: {entry.stomachStatus ?? '—'}</span>
                    <span className="mx-1.5">•</span>
                    <span>Skin: {entry.skinStatus ?? '—'}</span>
                    {entry.triggerNote && (
                      <div className="text-[#8E8E98] mt-0.5">Note: {entry.triggerNote}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};
