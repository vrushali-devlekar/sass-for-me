import type {
  ActiveStudySession,
  CompletedStudySession,
  DailyCheckInLog,
  StudyBreakSegment,
} from '../types';

export const CHECKINS_STORAGE_KEY = 'devpulse_daily_checkins';

export function createEmptyDailyCheckIn(dateKey: string): DailyCheckInLog {
  return {
    dateKey,
    activeStudy: null,
    completedStudies: [],
    lunch: { status: 'pending', note: '' },
    dinner: { status: 'pending', note: '' },
  };
}

export function loadDailyCheckIns(): Record<string, DailyCheckInLog> {
  try {
    const raw = localStorage.getItem(CHECKINS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, DailyCheckInLog>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveDailyCheckIns(logs: Record<string, DailyCheckInLog>): void {
  try {
    localStorage.setItem(CHECKINS_STORAGE_KEY, JSON.stringify(logs));
  } catch (err) {
    console.error('Failed to persist DevPulse daily check-ins:', err);
  }
}

export function getBreakMs(breaks: StudyBreakSegment[], nowMs = Date.now()): number {
  return breaks.reduce((sum, b) => {
    const end = b.endMs ?? nowMs;
    return sum + Math.max(0, end - b.startMs);
  }, 0);
}

export function getActiveStudyElapsedMs(
  session: ActiveStudySession,
  nowMs = Date.now()
): number {
  const totalElapsed = Math.max(0, nowMs - session.startMs);
  const breakMs = getBreakMs(session.breaks, nowMs);
  return Math.max(0, totalElapsed - breakMs);
}

export function getCurrentBreakElapsedMs(
  session: ActiveStudySession,
  nowMs = Date.now()
): number {
  if (session.status !== 'ON_BREAK') return 0;
  const openBreak = session.breaks[session.breaks.length - 1];
  if (!openBreak || openBreak.endMs !== undefined) return 0;
  return Math.max(0, nowMs - openBreak.startMs);
}

export function getCompletedStudyMs(session: CompletedStudySession): number {
  const span = Math.max(0, session.endMs - session.startMs);
  const breakMs = getBreakMs(session.breaks, session.endMs);
  return Math.max(0, span - breakMs);
}

export function formatHMS(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function formatHM(ms: number): string {
  const totalMin = Math.max(0, Math.floor(ms / 60000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

export function formatClock12(ms: number): string {
  return new Date(ms).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function toHHMM(ms: number): string {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function applyHHMMToDateKey(dateKey: string, hhmm: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return null;
  const dt = new Date(y, m - 1, d, Number(match[1]), Number(match[2]), 0, 0);
  return Number.isNaN(dt.getTime()) ? null : dt.getTime();
}

export type CheckInTimelineEventKind = 'study' | 'break' | 'lunch' | 'dinner';

export interface CheckInTimelineEvent {
  id: string;
  kind: CheckInTimelineEventKind;
  label: string;
  startMs: number;
  endMs?: number;
  durationMs: number;
  isActive: boolean;
  sessionId?: string;
  breakId?: string;
  editable: boolean;
}

export interface DailyCheckInSummary {
  firstCheckInMs: number | null;
  lastCheckOutMs: number | null;
  hasActiveNow: boolean;
  totalStudyMs: number;
  studyBreakMs: number;
  mealBreakMs: number;
  idleGapMs: number;
  totalBreakMs: number;
  timelineEvents: CheckInTimelineEvent[];
}

export function computeDailyCheckInSummary(
  log: DailyCheckInLog,
  nowMs = Date.now()
): DailyCheckInSummary {
  const timelineEvents: CheckInTimelineEvent[] = [];
  let totalStudyMs = 0;
  let studyBreakMs = 0;
  let mealBreakMs = 0;

  // Completed study sessions + their breaks
  for (const s of log.completedStudies) {
    const activeMs = getCompletedStudyMs(s);
    const brkMs = getBreakMs(s.breaks, s.endMs);
    totalStudyMs += activeMs;
    studyBreakMs += brkMs;

    timelineEvents.push({
      id: `study-${s.id}`,
      kind: 'study',
      label: `Study · ${s.tag}`,
      startMs: s.startMs,
      endMs: s.endMs,
      durationMs: activeMs,
      isActive: false,
      sessionId: s.id,
      editable: true,
    });

    for (const b of s.breaks) {
      const bEnd = b.endMs ?? s.endMs;
      timelineEvents.push({
        id: `brk-${b.id}`,
        kind: 'break',
        label: 'Study Break',
        startMs: b.startMs,
        endMs: bEnd,
        durationMs: Math.max(0, bEnd - b.startMs),
        isActive: false,
        sessionId: s.id,
        breakId: b.id,
        editable: true,
      });
    }
  }

  // Active study session + its breaks
  if (log.activeStudy) {
    const s = log.activeStudy;
    const activeMs = getActiveStudyElapsedMs(s, nowMs);
    const brkMs = getBreakMs(s.breaks, nowMs);
    totalStudyMs += activeMs;
    studyBreakMs += brkMs;

    timelineEvents.push({
      id: `study-${s.id}`,
      kind: 'study',
      label: `Study · ${s.tag}`,
      startMs: s.startMs,
      endMs: undefined,
      durationMs: activeMs,
      isActive: true,
      sessionId: s.id,
      editable: false,
    });

    for (const b of s.breaks) {
      const isOpen = b.endMs === undefined;
      const bEnd = b.endMs ?? nowMs;
      timelineEvents.push({
        id: `brk-${b.id}`,
        kind: 'break',
        label: 'Study Break',
        startMs: b.startMs,
        endMs: isOpen ? undefined : bEnd,
        durationMs: Math.max(0, bEnd - b.startMs),
        isActive: isOpen,
        sessionId: s.id,
        breakId: b.id,
        editable: !isOpen,
      });
    }
  }

  // Lunch & Dinner
  const addMeal = (kind: 'lunch' | 'dinner', label: string) => {
    const meal = log[kind];
    if (meal.status === 'pending' || meal.startMs === undefined) return;
    const end = meal.status === 'done' ? (meal.endMs ?? meal.startMs) : nowMs;
    const dur = Math.max(0, end - meal.startMs);
    mealBreakMs += dur;
    timelineEvents.push({
      id: `meal-${kind}`,
      kind,
      label: meal.note.trim() ? `${label} · ${meal.note.trim()}` : label,
      startMs: meal.startMs,
      endMs: meal.status === 'done' ? end : undefined,
      durationMs: dur,
      isActive: meal.status === 'eating',
      editable: meal.status === 'done',
    });
  };

  addMeal('lunch', 'Lunch');
  addMeal('dinner', 'Dinner');

  timelineEvents.sort((a, b) => a.startMs - b.startMs);

  // Idle gaps between top-level blocks (completed/active study spans + meals)
  const topBlocks: { startMs: number; endMs: number }[] = [
    ...log.completedStudies.map((s) => ({ startMs: s.startMs, endMs: s.endMs })),
    ...(log.activeStudy ? [{ startMs: log.activeStudy.startMs, endMs: nowMs }] : []),
    ...(log.lunch.startMs !== undefined
      ? [{ startMs: log.lunch.startMs, endMs: log.lunch.endMs ?? nowMs }]
      : []),
    ...(log.dinner.startMs !== undefined
      ? [{ startMs: log.dinner.startMs, endMs: log.dinner.endMs ?? nowMs }]
      : []),
  ].sort((a, b) => a.startMs - b.startMs);

  let idleGapMs = 0;
  let maxEndSoFar = topBlocks[0]?.endMs ?? 0;
  for (let i = 1; i < topBlocks.length; i++) {
    const blk = topBlocks[i];
    if (blk.startMs > maxEndSoFar) {
      const gap = blk.startMs - maxEndSoFar;
      if (gap >= 60_000) {
        idleGapMs += gap;
      }
    }
    if (blk.endMs > maxEndSoFar) maxEndSoFar = blk.endMs;
  }

  const firstCheckInMs = topBlocks.length > 0 ? topBlocks[0].startMs : null;
  const completedEnds = [
    ...log.completedStudies.map((s) => s.endMs),
    ...(log.lunch.status === 'done' && log.lunch.endMs !== undefined ? [log.lunch.endMs] : []),
    ...(log.dinner.status === 'done' && log.dinner.endMs !== undefined ? [log.dinner.endMs] : []),
  ];
  const lastCheckOutMs = completedEnds.length > 0 ? Math.max(...completedEnds) : null;
  const hasActiveNow =
    log.activeStudy !== null || log.lunch.status === 'eating' || log.dinner.status === 'eating';

  return {
    firstCheckInMs,
    lastCheckOutMs,
    hasActiveNow,
    totalStudyMs,
    studyBreakMs,
    mealBreakMs,
    idleGapMs,
    totalBreakMs: studyBreakMs + mealBreakMs + idleGapMs,
    timelineEvents,
  };
}
