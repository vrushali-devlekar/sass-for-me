import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Pencil,
  Play,
  Square,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import {
  applyHHMMToDateKey,
  computeDailyCheckInSummary,
  createEmptyDailyCheckIn,
  formatClock12,
  formatHM,
  formatHMS,
  getActiveStudyElapsedMs,
  getCurrentBreakElapsedMs,
  toHHMM,
  type CheckInTimelineEvent,
} from '../../storage/checkins';
import type { DailyCheckInLog, MealKind } from '../../types';
import { getTodayKey } from '../../utils/date';

interface CheckInViewProps {
  activeCodingDay: number;
  checkIns: Record<string, DailyCheckInLog>;
  onStartStudy: (tag: string) => void;
  onStartBreak: () => void;
  onResumeStudy: () => void;
  onEndStudy: () => void;
  onStartMeal: (meal: MealKind) => void;
  onFinishMeal: (meal: MealKind) => void;
  onUpdateMealNote: (meal: MealKind, dateKey: string, note: string) => void;
  onEditTimelineEvent: (
    dateKey: string,
    event: CheckInTimelineEvent,
    newStartMs: number,
    newEndMs: number
  ) => void;
  onDeleteTimelineEvent: (dateKey: string, event: CheckInTimelineEvent) => void;
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + deltaDays);
  return getTodayKey(dt);
}

export const CheckInView: React.FC<CheckInViewProps> = ({
  activeCodingDay,
  checkIns,
  onStartStudy,
  onStartBreak,
  onResumeStudy,
  onEndStudy,
  onStartMeal,
  onFinishMeal,
  onUpdateMealNote,
  onEditTimelineEvent,
  onDeleteTimelineEvent,
}) => {
  const todayKey = getTodayKey();
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const presetTags = [
    `Day ${activeCodingDay} Concept`,
    'Practice',
    'Project',
    'Revision',
  ];
  const [selectedTag, setSelectedTag] = useState<string>(presetTags[0]);
  const [customTag, setCustomTag] = useState<string>('');

  // Inline edit state for timeline events
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [editStartHHMM, setEditStartHHMM] = useState<string>('');
  const [editEndHHMM, setEditEndHHMM] = useState<string>('');
  const [editError, setEditError] = useState<string>('');

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const isToday = selectedDateKey === todayKey;
  const log = checkIns[selectedDateKey] ?? createEmptyDailyCheckIn(selectedDateKey);
  const summary = computeDailyCheckInSummary(log, nowMs);

  const activeStudy = isToday ? log.activeStudy : null;
  const studyStatus =
    activeStudy?.status === 'STUDYING'
      ? 'STUDYING'
      : activeStudy?.status === 'ON_BREAK'
        ? 'ON_BREAK'
        : log.completedStudies.length > 0
          ? 'ENDED'
          : 'IDLE';

  const activeStudyMs = activeStudy ? getActiveStudyElapsedMs(activeStudy, nowMs) : 0;
  const currentBreakMs = activeStudy ? getCurrentBreakElapsedMs(activeStudy, nowMs) : 0;
  const isLongBreak = currentBreakMs >= 20 * 60 * 1000;

  const effectiveTag = customTag.trim() || selectedTag;

  const beginEditEvent = (ev: CheckInTimelineEvent) => {
    setEditingEventId(ev.id);
    setEditStartHHMM(toHHMM(ev.startMs));
    setEditEndHHMM(ev.endMs ? toHHMM(ev.endMs) : toHHMM(nowMs));
    setEditError('');
  };

  const saveEditEvent = (ev: CheckInTimelineEvent) => {
    const nextStart = applyHHMMToDateKey(selectedDateKey, editStartHHMM);
    const nextEnd = applyHHMMToDateKey(selectedDateKey, editEndHHMM);
    if (nextStart === null || nextEnd === null || nextEnd <= nextStart) {
      setEditError('End time must be after start time.');
      return;
    }
    onEditTimelineEvent(selectedDateKey, ev, nextStart, nextEnd);
    setEditingEventId(null);
    setEditError('');
  };

  const renderMealCard = (kind: MealKind, title: string, scheduledLabel: string) => {
    const meal = log[kind];
    const elapsedMs =
      meal.status === 'eating' && meal.startMs !== undefined
        ? Math.max(0, nowMs - meal.startMs)
        : meal.status === 'done' && meal.startMs !== undefined && meal.endMs !== undefined
          ? Math.max(0, meal.endMs - meal.startMs)
          : 0;
    const elapsedMin = Math.round(elapsedMs / 60000);

    return (
      <div className="flex flex-col justify-between space-y-3 rounded-2xl border border-[#242429] bg-[#141417] p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <Utensils className="h-4 w-4 text-[#60A5FA]" />
              <h3 className="text-sm font-semibold text-[#F4F4F5]">{title}</h3>
            </div>
            <p className="mt-0.5 font-mono text-[11px] text-[#A1A1AA]">
              Scheduled {scheduledLabel}
            </p>
          </div>

          <span
            className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium ${
              meal.status === 'done'
                ? 'border-[#3B82F6] bg-[#1E293B] text-[#60A5FA]'
                : meal.status === 'eating'
                  ? 'border-[#92400E] bg-[#271C11] text-[#FBBF24]'
                  : 'border-[#2A2A32] bg-[#1E1E24] text-[#A1A1AA]'
            }`}
          >
            {meal.status === 'done'
              ? `Done · ${elapsedMin} min`
              : meal.status === 'eating'
                ? `Eating · ${formatHMS(elapsedMs)}`
                : 'Pending'}
          </span>
        </div>

        <input
          type="text"
          value={meal.note}
          onChange={(e) => onUpdateMealNote(kind, selectedDateKey, e.target.value)}
          placeholder="Optional note (what you ate or stomach feel)..."
          className="min-h-[38px] w-full rounded-lg border border-[#2A2A32] bg-[#0B0B0D] px-3 text-xs text-[#F4F4F5] placeholder-[#71717A] focus:border-[#3B82F6] focus:outline-none"
        />

        {meal.status === 'done' && meal.startMs !== undefined && meal.endMs !== undefined ? (
          <div className="flex items-center justify-between rounded-lg border border-[#242429] bg-[#0B0B0D] px-3 py-2 font-mono text-[11px]">
            <span className="text-[#A1A1AA]">
              {formatClock12(meal.startMs)} – {formatClock12(meal.endMs)}
            </span>
            <span className="text-[#60A5FA]">Synced to Nutrition</span>
          </div>
        ) : (
          <div className="flex gap-2">
            {meal.status === 'pending' && (
              <button
                type="button"
                disabled={!isToday}
                onClick={() => onStartMeal(kind)}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-[#2A2A32] bg-[#1E1E24] px-4 text-xs font-semibold text-[#F4F4F5] transition-colors duration-150 hover:bg-[#27272F] disabled:opacity-40"
              >
                <Play className="h-3.5 w-3.5 text-[#60A5FA]" />
                <span>Check In (Start Meal)</span>
              </button>
            )}
            {meal.status === 'eating' && (
              <button
                type="button"
                disabled={!isToday}
                onClick={() => onFinishMeal(kind)}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#3B82F6] px-4 text-xs font-semibold text-[#FFFFFF] transition-colors duration-150 hover:bg-[#2563EB] disabled:opacity-40"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Check Out (Finish Meal)</span>
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header + Date Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F7] sm:text-2xl">
            Check-In &amp; Time Log
          </h1>
          <p className="mt-1 text-xs text-[#8E8E98]">
            Wall-clock accurate study sessions, breaks, Lunch &amp; Dinner logs
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg border border-[#242429] bg-[#141417] p-1">
          <button
            type="button"
            onClick={() => setSelectedDateKey((d) => shiftDateKey(d, -1))}
            className="flex h-8 w-8 items-center justify-center rounded bg-[#1E1E24] text-[#A1A1AA] hover:bg-[#27272F] hover:text-[#F4F4F5]"
            aria-label="Previous day"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-1.5 rounded bg-[#1E1E24] px-2.5 py-1">
            <Calendar className="h-3.5 w-3.5 text-[#60A5FA]" />
            <input
              type="date"
              value={selectedDateKey}
              max={todayKey}
              onChange={(e) => {
                if (e.target.value) setSelectedDateKey(e.target.value);
              }}
              aria-label="Select log date"
              className="bg-[#1E1E24] font-mono text-xs text-[#F4F4F5] focus:outline-none"
            />
          </div>
          <button
            type="button"
            disabled={isToday}
            onClick={() => setSelectedDateKey((d) => shiftDateKey(d, 1))}
            className="flex h-8 w-8 items-center justify-center rounded bg-[#1E1E24] text-[#A1A1AA] hover:bg-[#27272F] hover:text-[#F4F4F5] disabled:opacity-30"
            aria-label="Next day"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          {!isToday && (
            <button
              type="button"
              onClick={() => setSelectedDateKey(todayKey)}
              className="rounded-md bg-[#3B82F6] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#2563EB]"
            >
              Today
            </button>
          )}
        </div>
      </div>

      {/* 3. Overall Day Summary Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#242429] bg-[#141417] p-5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
            Day Check-In / Start
          </div>
          <div className="mt-1.5 font-mono text-lg font-semibold text-[#F4F4F5]">
            {summary.firstCheckInMs ? formatClock12(summary.firstCheckInMs) : '--:--'}
          </div>
          <div className="mt-0.5 text-[11px] text-[#71717A]">First logged event</div>
        </div>

        <div className="rounded-2xl border border-[#242429] bg-[#141417] p-5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
            Total Study Time
          </div>
          <div className="mt-1.5 font-mono text-lg font-semibold text-[#60A5FA]">
            {formatHM(summary.totalStudyMs)}
          </div>
          <div className="mt-0.5 text-[11px] text-[#71717A]">
            {log.completedStudies.length + (log.activeStudy ? 1 : 0)} session
            {log.completedStudies.length + (log.activeStudy ? 1 : 0) === 1 ? '' : 's'}
          </div>
        </div>

        <div className="rounded-2xl border border-[#242429] bg-[#141417] p-5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
            Total Break Time
          </div>
          <div className="mt-1.5 font-mono text-lg font-semibold text-[#F4F4F5]">
            {formatHM(summary.totalBreakMs)}
          </div>
          <div className="mt-0.5 truncate font-mono text-[10px] text-[#A1A1AA]">
            Study {formatHM(summary.studyBreakMs)} · Meals {formatHM(summary.mealBreakMs)}
            {summary.idleGapMs > 0 ? ` · Idle ${formatHM(summary.idleGapMs)}` : ''}
          </div>
        </div>

        <div className="rounded-2xl border border-[#242429] bg-[#141417] p-5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
            Last Check-Out
          </div>
          <div className="mt-1.5 font-mono text-lg font-semibold text-[#F4F4F5]">
            {summary.hasActiveNow
              ? 'Active'
              : summary.lastCheckOutMs
                ? formatClock12(summary.lastCheckOutMs)
                : '--:--'}
          </div>
          <div className="mt-0.5 text-[11px] text-[#71717A]">Target 01:00 AM</div>
        </div>
      </section>

      {/* 1. Study Session Check-In, Break & End */}
      <section className="rounded-2xl border border-[#242429] bg-[#141417] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 text-[#60A5FA]" />
            <div>
              <h2 className="text-sm font-semibold text-[#F4F4F5] sm:text-base">
                Study Session Timer
              </h2>
              <p className="text-xs text-[#A1A1AA]">
                {activeStudy
                  ? `Started at ${formatClock12(activeStudy.startMs)} · ${activeStudy.tag}`
                  : 'Wall-clock accurate across tab switches and page reloads'}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
              studyStatus === 'STUDYING'
                ? 'border-[#3B82F6] bg-[#1E293B] text-[#60A5FA]'
                : studyStatus === 'ON_BREAK'
                  ? 'border-[#92400E] bg-[#271C11] text-[#FBBF24]'
                  : 'border-[#2A2A32] bg-[#1E1E24] text-[#A1A1AA]'
            }`}
          >
            {studyStatus === 'STUDYING' && (
              <span className="h-1.5 w-1.5 rounded-full bg-[#3B82F6] animate-pulse" />
            )}
            {studyStatus === 'ON_BREAK' ? 'ON BREAK' : studyStatus}
          </span>
        </div>

        {/* Live Monospace Counters + Dotted Session Strip */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[#242429] bg-[#0B0B0D] p-4 space-y-2.5">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
              Active Study Time
            </div>
            <div className="font-mono text-3xl font-semibold tracking-tight text-[#F4F4F5]">
              {formatHMS(activeStudyMs)}
            </div>
            <div className="grid grid-cols-12 gap-1">
              {Array.from({ length: 12 }).map((_, idx) => {
                const blocks = Math.min(12, Math.floor(activeStudyMs / (15 * 60 * 1000)) + (activeStudy ? 1 : 0));
                return (
                  <span
                    key={idx}
                    className={`h-1.5 rounded-full ${
                      idx < blocks ? 'bg-[#3B82F6]' : 'bg-[#1E1E24]'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          <div
            className={`rounded-xl border bg-[#0B0B0D] p-4 space-y-2.5 ${
              isLongBreak ? 'border-[#92400E]' : 'border-[#242429]'
            }`}
          >
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
              <span>Current Break Duration</span>
              {isLongBreak && <span className="text-[#FBBF24]">20m+ Break Alert</span>}
            </div>
            <div
              className={`font-mono text-3xl font-semibold tracking-tight ${
                studyStatus === 'ON_BREAK' ? 'text-[#FBBF24]' : 'text-[#71717A]'
              }`}
            >
              {formatHMS(currentBreakMs)}
            </div>
            <div className="grid grid-cols-12 gap-1">
              {Array.from({ length: 12 }).map((_, idx) => {
                const brkBlocks = Math.min(12, Math.floor(currentBreakMs / (2 * 60 * 1000)) + (studyStatus === 'ON_BREAK' ? 1 : 0));
                return (
                  <span
                    key={idx}
                    className={`h-1.5 rounded-full ${
                      idx < brkBlocks ? 'bg-[#FBBF24]' : 'bg-[#1E1E24]'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Session Tag Selector */}
        {!activeStudy && isToday && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex flex-wrap gap-1.5">
              {presetTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setSelectedTag(tag);
                    setCustomTag('');
                  }}
                  className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-medium transition-colors ${
                    !customTag.trim() && selectedTag === tag
                      ? 'border-[#3A3A46] bg-[#2B2B36] text-[#F4F4F5]'
                      : 'border-[#2A2A32] bg-[#1E1E24] text-[#A1A1AA] hover:bg-[#27272F] hover:text-[#F4F4F5]'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={customTag}
              onChange={(e) => setCustomTag(e.target.value)}
              placeholder="Or custom session tag..."
              className="min-h-[36px] flex-1 rounded-lg border border-[#2A2A32] bg-[#0B0B0D] px-3 text-xs text-[#F4F4F5] placeholder-[#71717A] focus:border-[#3B82F6] focus:outline-none"
            />
          </div>
        )}

        {/* 1-Tap Action Buttons */}
        <div className="flex flex-wrap gap-2.5">
          {!activeStudy && (
            <button
              type="button"
              disabled={!isToday}
              onClick={() => onStartStudy(effectiveTag)}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#3B82F6] px-5 text-xs font-semibold text-[#FFFFFF] transition-colors duration-150 hover:bg-[#2563EB] disabled:opacity-40"
            >
              <Play className="h-4 w-4" />
              <span>Check In (Start Study)</span>
            </button>
          )}

          {studyStatus === 'STUDYING' && (
            <>
              <button
                type="button"
                onClick={onStartBreak}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-[#92400E] bg-[#271C11] px-4 text-xs font-semibold text-[#FBBF24] transition-colors duration-150 hover:bg-[#362616]"
              >
                <Coffee className="h-4 w-4" />
                <span>Start Break</span>
              </button>
              <button
                type="button"
                onClick={onEndStudy}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-[#2A2A32] bg-[#1E1E24] px-4 text-xs font-semibold text-[#F4F4F5] transition-colors duration-150 hover:bg-[#27272F]"
              >
                <Square className="h-3.5 w-3.5" />
                <span>Check Out (End Study)</span>
              </button>
            </>
          )}

          {studyStatus === 'ON_BREAK' && (
            <>
              <button
                type="button"
                onClick={onResumeStudy}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#3B82F6] px-4 text-xs font-semibold text-[#FFFFFF] transition-colors duration-150 hover:bg-[#2563EB]"
              >
                <Play className="h-4 w-4" />
                <span>End Break (Resume Study)</span>
              </button>
              <button
                type="button"
                onClick={onEndStudy}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-[#2A2A32] bg-[#1E1E24] px-4 text-xs font-semibold text-[#F4F4F5] transition-colors duration-150 hover:bg-[#27272F]"
              >
                <Square className="h-3.5 w-3.5" />
                <span>Check Out (End Study)</span>
              </button>
            </>
          )}
        </div>
      </section>

      {/* 2. Meal Check-In & Check-Out (Lunch & Dinner) */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {renderMealCard('lunch', 'Lunch Check-In', '~01:00 PM')}
        {renderMealCard('dinner', 'Dinner Check-In', '~09:00 PM')}
      </section>

      {/* 3. Chronological Session Log */}
      <section className="rounded-2xl border border-[#242429] bg-[#141417] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#F4F4F5]">Chronological Session Log</h2>
            <p className="text-xs text-[#A1A1AA]">
              {selectedDateKey} · Edit times or delete accidental entries
            </p>
          </div>
          <span className="rounded-md border border-[#2A2A32] bg-[#1E1E24] px-2 py-0.5 font-mono text-[11px] text-[#A1A1AA]">
            {summary.timelineEvents.length} events
          </span>
        </div>

        {summary.timelineEvents.length === 0 ? (
          <div className="rounded-xl border border-[#242429] bg-[#0B0B0D] p-6 text-center font-mono text-xs text-[#71717A]">
            No check-ins recorded for {selectedDateKey}.
          </div>
        ) : (
          <div className="divide-y divide-[#242429] rounded-xl border border-[#242429] bg-[#0B0B0D]">
            {summary.timelineEvents.map((ev) => {
              const isEditing = editingEventId === ev.id;
              return (
                <div key={ev.id} className="p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5 text-xs">
                      <span className="font-mono text-[11px] text-[#A1A1AA]">
                        {formatClock12(ev.startMs)} –{' '}
                        {ev.endMs !== undefined ? formatClock12(ev.endMs) : 'Now'}
                      </span>
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] uppercase ${
                          ev.kind === 'study'
                            ? 'bg-[#1E293B] text-[#60A5FA]'
                            : ev.kind === 'break'
                              ? 'bg-[#271C11] text-[#FBBF24]'
                              : 'bg-[#1E1E24] text-[#F4F4F5]'
                        }`}
                      >
                        {ev.kind}
                      </span>
                      <span className="font-medium text-[#F4F4F5]">{ev.label}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-medium text-[#60A5FA]">
                        {ev.isActive ? formatHMS(ev.durationMs) : formatHM(ev.durationMs)}
                      </span>
                      {ev.editable && !isEditing && (
                        <>
                          <button
                            type="button"
                            onClick={() => beginEditEvent(ev)}
                            aria-label={`Edit ${ev.label}`}
                            className="rounded border border-[#2A2A32] bg-[#1E1E24] p-1 text-[#A1A1AA] hover:bg-[#27272F] hover:text-[#F4F4F5]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTimelineEvent(selectedDateKey, ev)}
                            aria-label={`Delete ${ev.label}`}
                            className="rounded border border-[#2A2A32] bg-[#1E1E24] p-1 text-[#A1A1AA] hover:border-[#991B1B] hover:bg-[#2A1416] hover:text-[#F87171]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {isEditing && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <input
                        type="time"
                        value={editStartHHMM}
                        onChange={(e) => setEditStartHHMM(e.target.value)}
                        className="rounded border border-[#2A2A32] bg-[#141417] px-2 py-1 font-mono text-xs text-[#F4F4F5]"
                      />
                      <span className="font-mono text-xs text-[#71717A]">to</span>
                      <input
                        type="time"
                        value={editEndHHMM}
                        onChange={(e) => setEditEndHHMM(e.target.value)}
                        className="rounded border border-[#2A2A32] bg-[#141417] px-2 py-1 font-mono text-xs text-[#F4F4F5]"
                      />
                      <button
                        type="button"
                        onClick={() => saveEditEvent(ev)}
                        className="inline-flex items-center gap-1 rounded bg-[#3B82F6] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#2563EB]"
                      >
                        <Check className="h-3 w-3" />
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingEventId(null)}
                        className="inline-flex items-center gap-1 rounded border border-[#2A2A32] bg-[#1E1E24] px-2 py-1 font-mono text-[11px] text-[#A1A1AA] hover:bg-[#27272F]"
                      >
                        <X className="h-3 w-3" />
                        Cancel
                      </button>
                      {editError && (
                        <span className="font-mono text-[11px] text-[#F87171]">{editError}</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
