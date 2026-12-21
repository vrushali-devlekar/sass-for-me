import React, { useEffect, useState } from 'react';
import {
  Check,
  Dumbbell,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Scale,
  Timer,
  Utensils,
} from 'lucide-react';
import {
  NUTRITION_MEALS,
  STRETCH_CHECKLIST,
  WARMUP_CHECKLIST,
  WORKOUT_SPLIT,
} from '../../data/workout';
import type { DevPulseState, NutritionDailyLog, WorkoutDailyLog } from '../../types';
import { getCurrentWeekDays, getTodayKey } from '../../utils/date';
import { Badge, Card, ProgressBar, SectionHeader } from '../ui/Primitives';

interface WorkoutViewProps {
  state: DevPulseState;
  forcedSubTab?: 'training' | 'nutrition';
  hideHeader?: boolean;
  onSetWorkoutWeek: (week: number) => void;
  onUpdateWorkoutLog: (dateKey: string, updater: (prev: WorkoutDailyLog) => WorkoutDailyLog) => void;
  onUpdateNutritionLog: (
    dateKey: string,
    updater: (prev: NutritionDailyLog) => NutritionDailyLog
  ) => void;
  onAddWeightEntry: (weightKg: number, note?: string) => void;
}

export const WorkoutView: React.FC<WorkoutViewProps> = ({
  state,
  forcedSubTab,
  hideHeader = false,
  onSetWorkoutWeek,
  onUpdateWorkoutLog,
  onUpdateNutritionLog,
  onAddWeightEntry,
}) => {
  const todayKey = getTodayKey();
  const [selectedDayIndex, setSelectedDayIndex] = useState<number>(new Date().getDay());
  const [internalSubTab, setInternalSubTab] = useState<'training' | 'nutrition'>('training');
  const [showCompletedExercises, setShowCompletedExercises] = useState<boolean>(false);
  const subTab = forcedSubTab ?? internalSubTab;

  // Rest countdown timer
  const [timerSeconds, setTimerSeconds] = useState<number>(60);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  // Weight input
  const [weightInput, setWeightInput] = useState<string>('');
  const [weightNote, setWeightNote] = useState<string>('');

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const startRestTimer = (seconds: number) => {
    setTimerSeconds(seconds);
    setTimerRunning(seconds > 0);
  };

  const dayPlan =
    WORKOUT_SPLIT.find((w) => w.dayIndex === selectedDayIndex) ?? WORKOUT_SPLIT[0];

  const workoutLog: WorkoutDailyLog = state.workoutLogs[todayKey] ?? {
    warmupDone: [],
    exercisesDone: [],
    easierModeIds: [],
    stretchDone: [],
  };

  const nutritionLog: NutritionDailyLog = state.nutritionLogs[todayKey] ?? {
    mealsDone: [],
    creatineTaken: false,
  };

  const toggleArr = (arr: string[], id: string) =>
    arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];

  const exercisesTotal = dayPlan.exercises.length;
  const exercisesDone = dayPlan.exercises.filter((ex) =>
    workoutLog.exercisesDone.includes(ex.id)
  ).length;
  const workoutPct = exercisesTotal > 0 ? Math.round((exercisesDone / exercisesTotal) * 100) : 0;

  // Nutrition totals
  const consumedCalories = NUTRITION_MEALS.filter((m) =>
    nutritionLog.mealsDone.includes(m.id)
  ).reduce((sum, m) => sum + m.calories, 0);
  const consumedProtein = NUTRITION_MEALS.filter((m) =>
    nutritionLog.mealsDone.includes(m.id)
  ).reduce((sum, m) => sum + m.protein, 0);

  const latestWeight = state.weightLog[state.weightLog.length - 1]?.weightKg ?? 44.0;

  const handleWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(weightInput);
    if (Number.isNaN(num) || num < 30 || num > 200) return;
    onAddWeightEntry(Number(num.toFixed(2)), weightNote.trim() || undefined);
    setWeightInput('');
    setWeightNote('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      {!hideHeader && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F7] sm:text-2xl">
              Workout & Nutrition Tracker
            </h1>
            <p className="mt-1 text-xs text-[#8E8E98]">
              12-Week Bodyweight + 1 Dumbbell Strength Plan (40–50 min • 6 days/wk)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={state.workoutWeek}
              onChange={(e) => onSetWorkoutWeek(Number(e.target.value))}
              aria-label="Select training week"
              className="rounded-lg border border-[#242429] bg-[#141417] px-3 py-1.5 font-mono text-xs text-[#F4F4F5] focus:border-[#3B82F6] focus:outline-none"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((wk) => (
                <option key={wk} value={wk}>
                  Week {wk} of 12
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-lg border border-[#242429] bg-[#141417] p-1">
              <button
                onClick={() => setInternalSubTab('training')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  subTab === 'training'
                    ? 'bg-[#F4F4F5] text-[#0B0B0C]'
                    : 'text-[#A1A1AA] hover:text-[#F5F5F7]'
                }`}
              >
                Training Split
              </button>
              <button
                onClick={() => setInternalSubTab('nutrition')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  subTab === 'nutrition'
                    ? 'bg-[#F4F4F5] text-[#0B0B0D]'
                    : 'bg-[#141417] text-[#A1A1AA] hover:bg-[#1E1E24] hover:text-[#F4F4F5]'
                }`}
              >
                Nutrition & Weight
              </button>
            </div>
          </div>
        </div>
      )}

      {subTab === 'training' ? (
        <div className="space-y-5">
          {/* Weekly Training Streak (Mon-Sun Vertical Dotted Column Bars) */}
          <Card className="p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#F4F4F5]">
                  Weekly Training Streak (Mon–Sun)
                </div>
                <p className="mt-0.5 text-xs text-[#A1A1AA]">
                  Vertical dotted column bars per day based on logged exercises
                </p>
              </div>
              <div className="grid grid-cols-7 gap-2 sm:w-80">
                {getCurrentWeekDays().map((wd, idx) => {
                  const dIdx = idx === 6 ? 0 : idx + 1;
                  const plan = WORKOUT_SPLIT.find((w) => w.dayIndex === dIdx)!;
                  const log = state.workoutLogs[wd.dateKey];
                  const done = log?.exercisesDone.length ?? 0;
                  const total = Math.max(1, plan.exercises.length);
                  const dots = done > 0 ? Math.max(1, Math.min(5, Math.ceil((done / total) * 5))) : 0;
                  return (
                    <div key={wd.dateKey} className="flex flex-col items-center gap-1" title={`${wd.label}: ${done}/${plan.exercises.length} exercises`}>
                      <div className="flex w-full flex-col-reverse items-center gap-1 rounded border border-[#242429] bg-[#0B0B0D] p-1">
                        {Array.from({ length: 5 }).map((_, dotIdx) => (
                          <span
                            key={dotIdx}
                            className={`h-1.5 w-full rounded-sm ${
                              dotIdx < dots ? 'bg-[#3B82F6]' : 'bg-[#1E1E24]'
                            }`}
                          />
                        ))}
                      </div>
                      <span className={`font-mono text-[10px] ${wd.isToday ? 'text-[#60A5FA] font-semibold' : 'text-[#71717A]'}`}>
                        {wd.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>

          {/* Mon-Sun Split Selector */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {[1, 2, 3, 4, 5, 6, 0].map((dIdx) => {
              const plan = WORKOUT_SPLIT.find((w) => w.dayIndex === dIdx)!;
              const active = selectedDayIndex === dIdx;
              const isToday = new Date().getDay() === dIdx;
              return (
                <button
                  key={dIdx}
                  onClick={() => setSelectedDayIndex(dIdx)}
                  className={`rounded-lg border px-2 py-2.5 text-center transition-colors ${
                    active
                      ? 'border-[#3B82F6] bg-[#2B2B36] text-[#F4F4F5]'
                      : 'border-[#2A2A32] bg-[#1E1E24] text-[#A1A1AA] hover:bg-[#27272F] hover:text-[#F4F4F5]'
                  }`}
                >
                  <div className="font-mono text-xs font-semibold">{plan.shortDay}</div>
                  <div className="mt-0.5 hidden truncate text-[10px] text-[#A1A1AA] sm:block">
                    {plan.isRestDay ? 'Rest' : plan.focus.split(',')[0]}
                  </div>
                  {isToday && (
                    <div className="mx-auto mt-1 h-1.5 w-1.5 rounded-full bg-[#3B82F6]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Live Rest Timer + Day Overview */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="lime">{dayPlan.fullDay}</Badge>
                    <Badge variant="zinc">{dayPlan.finisherNote}</Badge>
                  </div>
                  <h2 className="mt-2 text-lg font-semibold text-[#F5F5F7]">{dayPlan.focus}</h2>
                  <p className="mt-0.5 text-xs text-[#8E8E98]">
                    {dayPlan.isRestDay
                      ? 'Active recovery day — keep joints mobile and get steps in.'
                      : '40–50 min home session • Bodyweight + 1 Dumbbell'}
                  </p>
                </div>
                <div className="font-mono text-right">
                  <div className="text-lg font-bold text-[#F4F4F5]">{workoutPct}%</div>
                  <div className="text-[11px] text-[#8E8E98]">
                    {exercisesDone}/{exercisesTotal} done
                  </div>
                </div>
              </div>
              <ProgressBar value={workoutPct} className="mt-4" />
            </Card>

            {/* Rest-Interval Countdown Timer */}
            <Card className="lg:col-span-5 flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium text-[#8E8E98]">
                  <Timer className="h-4 w-4 text-[#60A5FA]" />
                  <span>REST INTERVAL TIMER</span>
                </div>
                <span
                  className={`font-mono text-2xl font-bold ${
                    timerSeconds === 0 ? 'text-[#F4F4F5]' : 'text-[#F5F5F7]'
                  }`}
                >
                  {String(Math.floor(timerSeconds / 60)).padStart(2, '0')}:
                  {String(timerSeconds % 60).padStart(2, '0')}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  {[30, 45, 60, 90].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => startRestTimer(sec)}
                      className="rounded border border-[#242429] bg-[#0B0B0D] px-2 py-1 font-mono text-[11px] text-[#A1A1AA] hover:border-[#3B82F6] hover:text-[#F5F5F7]"
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#3B82F6] px-3 py-1.5 text-xs font-semibold text-[#0B0B0C] hover:bg-[#2563EB]"
                  >
                    {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {timerRunning ? 'Pause' : 'Start'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerSeconds(60);
                    }}
                    className="rounded-lg border border-[#242429] bg-[#0B0B0D] p-1.5 text-[#8E8E98] hover:text-[#F5F5F7]"
                    aria-label="Reset timer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </Card>
          </div>

          {/* Warm-up Checklist */}
          <Card>
            <SectionHeader
              title="Warm-Up Checklist (5–8 min)"
              subtitle="Prepare joints and raise core temperature before lifting"
              right={
                <Badge variant={workoutLog.warmupDone.length === 5 ? 'lime' : 'zinc'}>
                  {workoutLog.warmupDone.length}/5
                </Badge>
              }
            />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {WARMUP_CHECKLIST.map((item) => {
                const done = workoutLog.warmupDone.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${
                      done
                        ? 'border-[#3B82F6] bg-[#1E293B] text-[#8E8E98] line-through'
                        : 'border-[#242429] bg-[#0B0B0D] text-[#F5F5F7]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() =>
                          onUpdateWorkoutLog(todayKey, (prev) => ({
                            ...prev,
                            warmupDone: toggleArr(prev.warmupDone, item.id),
                          }))
                        }
                        className="h-3.5 w-3.5 accent-[#3B82F6]"
                      />
                      {item.label}
                    </span>
                    <span className="font-mono text-[10px] text-[#8E8E98]">{item.duration}</span>
                  </label>
                );
              })}
            </div>
          </Card>

          {/* Main Exercises (Smart Auto-Collapse for completed exercises) */}
          <Card>
            <SectionHeader
              title={`${dayPlan.shortDay} Exercises`}
              subtitle="Remaining exercises stay in focus; completed ones auto-collapse"
              right={
                exercisesDone > 0 ? (
                  <button
                    type="button"
                    onClick={() => setShowCompletedExercises((v) => !v)}
                    className="font-mono text-[11px] text-[#60A5FA] hover:underline"
                  >
                    {showCompletedExercises
                      ? `Hide ${exercisesDone} completed`
                      : `Show ${exercisesDone} completed`}
                  </button>
                ) : undefined
              }
            />
            <div className="space-y-2.5">
              {dayPlan.exercises
                .filter((ex) => showCompletedExercises || !workoutLog.exercisesDone.includes(ex.id))
                .map((ex, idx) => {
                const done = workoutLog.exercisesDone.includes(ex.id);
                const useEasier = workoutLog.easierModeIds.includes(ex.id);
                return (
                  <div
                    key={ex.id}
                    className={`flex flex-col gap-3 rounded-lg border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                      done
                        ? 'border-[#3B82F6] bg-[#1E293B]'
                        : 'border-[#242429] bg-[#0B0B0D]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateWorkoutLog(todayKey, (prev) => ({
                            ...prev,
                            exercisesDone: toggleArr(prev.exercisesDone, ex.id),
                          }))
                        }
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                          done
                            ? 'border-[#3B82F6] bg-[#F4F4F5] text-[#0B0B0C]'
                            : 'border-[#3F3F46] hover:border-[#3B82F6]'
                        }`}
                        aria-label={`Mark ${ex.name} done`}
                      >
                        {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </button>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] text-[#8E8E98]">
                            0{idx + 1}
                          </span>
                          <span
                            className={`text-sm font-medium ${
                              done ? 'text-[#8E8E98] line-through' : 'text-[#F5F5F7]'
                            }`}
                          >
                            {useEasier ? ex.easierOption : ex.name}
                          </span>
                          <Badge variant="zinc">{ex.targetMuscle}</Badge>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-xs text-[#A1A1AA]">
                          <span className="text-[#F4F4F5]">
                            {ex.sets} × {ex.reps}
                          </span>
                          {ex.restSeconds > 0 && (
                            <span className="text-[#8E8E98]">Rest {ex.restSeconds}s</span>
                          )}
                          {useEasier && (
                            <span className="text-amber-300">Easier variant active</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pl-8 sm:pl-0">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateWorkoutLog(todayKey, (prev) => ({
                            ...prev,
                            easierModeIds: toggleArr(prev.easierModeIds, ex.id),
                          }))
                        }
                        className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          useEasier
                            ? 'border-[#92400E] bg-[#271C11] text-amber-300'
                            : 'border-[#242429] bg-[#1E1E24] text-[#8E8E98] hover:text-[#F5F5F7]'
                        }`}
                      >
                        {useEasier ? 'Standard' : 'Easier Option'}
                      </button>

                      {ex.restSeconds > 0 && (
                        <button
                          type="button"
                          onClick={() => startRestTimer(ex.restSeconds)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#242429] bg-[#1E1E24] px-2.5 py-1 font-mono text-[11px] text-[#F4F4F5] hover:border-[#3B82F6]"
                        >
                          <Timer className="h-3 w-3" />
                          {ex.restSeconds}s
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Post-Workout Stretch */}
          <Card>
            <SectionHeader
              title="Post-Workout Stretch (5–8 min)"
              subtitle="Cool down and improve recovery mobility"
              right={
                <Badge variant={workoutLog.stretchDone.length === 5 ? 'lime' : 'zinc'}>
                  {workoutLog.stretchDone.length}/5
                </Badge>
              }
            />
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {STRETCH_CHECKLIST.map((item) => {
                const done = workoutLog.stretchDone.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${
                      done
                        ? 'border-[#3B82F6] bg-[#1E293B] text-[#8E8E98] line-through'
                        : 'border-[#242429] bg-[#0B0B0D] text-[#F5F5F7]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() =>
                          onUpdateWorkoutLog(todayKey, (prev) => ({
                            ...prev,
                            stretchDone: toggleArr(prev.stretchDone, item.id),
                          }))
                        }
                        className="h-3.5 w-3.5 accent-[#3B82F6]"
                      />
                      {item.label}
                    </span>
                    <span className="font-mono text-[10px] text-[#8E8E98]">{item.duration}</span>
                  </label>
                );
              })}
            </div>
          </Card>
        </div>
      ) : (
        /* Nutrition & Weight Tab */
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Meal Schedule */}
          <Card className="lg:col-span-7">
            <SectionHeader
              title="Daily Nutrition & Routine Schedule"
              subtitle="Target ~2,250 kcal & ~90g+ protein for lean strength gain"
              right={
                <div className="flex items-center gap-2">
                  <Badge variant="lime">{consumedCalories} / 2,250 kcal</Badge>
                  <Badge variant="zinc">{consumedProtein}g / 96g P</Badge>
                </div>
              }
            />

            <div className="mb-4 flex items-center justify-between rounded-lg border border-[#242429] bg-[#0B0B0D] p-3">
              <div className="flex items-center gap-2.5">
                <Utensils className="h-4 w-4 text-[#60A5FA]" />
                <div>
                  <div className="text-xs font-medium text-[#F5F5F7]">
                    Optional Creatine Monohydrate (3–5g)
                  </div>
                  <div className="text-[11px] text-[#8E8E98]">
                    Take daily with post-workout meal or water
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateNutritionLog(todayKey, (prev) => ({
                    ...prev,
                    creatineTaken: !prev.creatineTaken,
                  }))
                }
                className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
                  nutritionLog.creatineTaken
                    ? 'bg-[#F4F4F5] text-[#0B0B0C]'
                    : 'border border-[#242429] bg-[#1E1E24] text-[#A1A1AA]'
                }`}
              >
                {nutritionLog.creatineTaken ? 'TAKEN (5g)' : 'MARK TAKEN'}
              </button>
            </div>

            <div className="space-y-2">
              {NUTRITION_MEALS.map((meal) => {
                const done = nutritionLog.mealsDone.includes(meal.id);
                return (
                  <label
                    key={meal.id}
                    className={`flex cursor-pointer items-start justify-between gap-3 rounded-lg border p-3 transition-colors ${
                      done
                        ? 'border-[#3B82F6] bg-[#1E293B]'
                        : 'border-[#242429] bg-[#0B0B0D] hover:border-[#2E2E36]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={done}
                        onChange={() =>
                          onUpdateNutritionLog(todayKey, (prev) => ({
                            ...prev,
                            mealsDone: toggleArr(prev.mealsDone, meal.id),
                          }))
                        }
                        className="mt-1 h-3.5 w-3.5 accent-[#3B82F6]"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[#60A5FA]">
                            {meal.time}
                          </span>
                          <span
                            className={`text-xs font-medium ${
                              done ? 'text-[#8E8E98] line-through' : 'text-[#F5F5F7]'
                            }`}
                          >
                            {meal.label}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#8E8E98]">{meal.suggestion}</p>
                      </div>
                    </div>
                    {meal.calories > 0 && (
                      <div className="shrink-0 text-right font-mono text-[11px]">
                        <div className="text-[#F5F5F7]">{meal.calories} kcal</div>
                        <div className="text-[#F4F4F5]">{meal.protein}g P</div>
                      </div>
                    )}
                  </label>
                );
              })}
            </div>
          </Card>

          {/* Weekly Weight Log */}
          <Card className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <SectionHeader
                title="Weekly Weight Log"
                subtitle="Start: 44.0 kg • Target: +0.25–0.35 kg / week"
                right={
                  <Badge variant="lime">
                    <Scale className="h-3 w-3" />
                    {latestWeight.toFixed(1)} kg
                  </Badge>
                }
              />

              <form onSubmit={handleWeightSubmit} className="space-y-2.5">
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.05"
                    min="30"
                    max="200"
                    value={weightInput}
                    onChange={(e) => setWeightInput(e.target.value)}
                    placeholder="44.3"
                    className="w-28 rounded-lg border border-[#242429] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-[#F5F5F7] placeholder-[#8E8E98] focus:border-[#3B82F6] focus:outline-none"
                    required
                  />
                  <input
                    type="text"
                    value={weightNote}
                    onChange={(e) => setWeightNote(e.target.value)}
                    placeholder="Weekly morning check-in"
                    className="flex-1 rounded-lg border border-[#242429] bg-[#0B0B0D] px-3 py-2 text-xs text-[#F5F5F7] placeholder-[#8E8E98] focus:border-[#3B82F6] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#3B82F6] px-3 py-2 text-xs font-semibold text-[#0B0B0C] hover:bg-[#2563EB]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Log
                  </button>
                </div>
              </form>

              <div className="mt-4 space-y-2 max-h-80 overflow-y-auto pr-1">
                {[...state.weightLog].reverse().map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between rounded-lg border border-[#242429] bg-[#0B0B0D] px-3 py-2.5"
                  >
                    <div>
                      <div className="font-mono text-xs text-[#F5F5F7]">
                        {entry.weightKg.toFixed(2)} kg
                      </div>
                      {entry.note && (
                        <div className="text-[11px] text-[#8E8E98]">{entry.note}</div>
                      )}
                    </div>
                    <span className="font-mono text-[11px] text-[#8E8E98]">{entry.date}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-[#242429] bg-[#0B0B0D] p-3 font-mono text-[11px] text-[#8E8E98]">
              <Dumbbell className="mb-1 inline h-3.5 w-3.5 text-[#60A5FA] mr-1.5" />
              Gain target: +0.25 to +0.35 kg/week. If weight stalls for 2 weeks, add +150 kcal to Post-Workout or Dinner.
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
