import { CURRICULUM_21_DAYS } from '../data/curriculum';
import { createEmptyDayProgress } from '../storage/repository';
import type { CurriculumDay, DayProgress } from '../types';
import { getCurrentWeekDays, getTodayKey, type WeekDayInfo } from './date';

export type DayChipStatus = 'done' | 'in-progress' | 'not-started';

export interface CategoryCounter {
  done: number;
  total: number;
}

export interface DayChipSummary {
  day: number;
  title: string;
  status: DayChipStatus;
  completedItems: number;
  totalItems: number;
}

export interface WeekSummary {
  week: 1 | 2 | 3;
  label: string;
  subtitle: string;
  rangeLabel: string;
  pct: number;
  doneItems: number;
  totalItems: number;
  daysFinished: number;
  totalDays: number;
  categories: {
    learn: CategoryCounter;
    practice: CategoryCounter;
    interview: CategoryCounter;
    deliverables: CategoryCounter;
    notes: CategoryCounter;
  };
  dayChips: DayChipSummary[];
  archivedDays: DayChipSummary[];
}

export interface WeeklyActivityDay extends WeekDayInfo {
  count: number;
}

export interface WeeklyActivitySummary {
  days: WeeklyActivityDay[];
  totalThisWeek: number;
  maxDayCount: number;
  sprintDaysFinished: number;
  totalSprintDays: number;
  pacePerDay: number;
}

const WEEK_META: Record<1 | 2 | 3, { label: string; subtitle: string; rangeLabel: string }> = {
  1: {
    label: 'Week 1',
    subtitle: 'Active Sprint',
    rangeLabel: 'Day 6 – Day 7',
  },
  2: {
    label: 'Week 2',
    subtitle: 'Production Backend',
    rangeLabel: 'Day 8 – Day 14',
  },
  3: {
    label: 'Week 3',
    subtitle: 'SaaS Project & Interview Prep',
    rangeLabel: 'Day 15 – Day 21',
  },
};

export function hasDayNotes(progress: DayProgress): boolean {
  return Boolean(
    progress.conceptNotes.trim() ||
      progress.interviewNotes.trim() ||
      progress.mistakeNotes.trim()
  );
}

export function getDayChipSummary(
  dayObj: CurriculumDay,
  codingProgress: Record<number, DayProgress>
): DayChipSummary {
  const p = codingProgress[dayObj.day] ?? createEmptyDayProgress(dayObj.day <= 5);
  const notesWritten = hasDayNotes(p) ? 1 : 0;
  const totalChecklist =
    dayObj.topics.length +
    dayObj.practiceItems.length +
    dayObj.interviewQuestions.length +
    1; // deliverable
  const completedChecklist =
    p.completedTopics.length +
    p.completedPractice.length +
    p.completedQuestions.length +
    (p.deliverableDone ? 1 : 0);

  const totalItems = totalChecklist + 1; // +1 for revision notes
  const completedItems = completedChecklist + notesWritten;

  let status: DayChipStatus = 'not-started';
  if (p.completed || (totalChecklist > 0 && completedChecklist >= totalChecklist)) {
    status = 'done';
  } else if (completedItems > 0 || p.scheduleBlocksDone.length > 0) {
    status = 'in-progress';
  }

  return {
    day: dayObj.day,
    title: dayObj.title,
    status,
    completedItems,
    totalItems,
  };
}

/**
 * Computes live breakdown for all 3 sprint weeks directly from `codingProgress`.
 * Week 1 focuses on active sprint Days 6-7 while keeping Days 1-5 in `archivedDays`.
 */
export function computeSprintWeeksSummary(
  codingProgress: Record<number, DayProgress>
): WeekSummary[] {
  return ([1, 2, 3] as const).map((weekNum) => {
    const meta = WEEK_META[weekNum];
    const allWeekDays = CURRICULUM_21_DAYS.filter((d) => d.week === weekNum);
    const activeDays = weekNum === 1 ? allWeekDays.filter((d) => d.day >= 6) : allWeekDays;
    const archivedSource = weekNum === 1 ? allWeekDays.filter((d) => d.day <= 5) : [];

    const learn: CategoryCounter = { done: 0, total: 0 };
    const practice: CategoryCounter = { done: 0, total: 0 };
    const interview: CategoryCounter = { done: 0, total: 0 };
    const deliverables: CategoryCounter = { done: 0, total: 0 };
    const notes: CategoryCounter = { done: 0, total: 0 };

    let daysFinished = 0;
    const dayChips: DayChipSummary[] = [];

    for (const dayObj of activeDays) {
      const p = codingProgress[dayObj.day] ?? createEmptyDayProgress();
      learn.done += p.completedTopics.length;
      learn.total += dayObj.topics.length;

      practice.done += p.completedPractice.length;
      practice.total += dayObj.practiceItems.length;

      interview.done += p.completedQuestions.length;
      interview.total += dayObj.interviewQuestions.length;

      deliverables.done += p.deliverableDone ? 1 : 0;
      deliverables.total += 1;

      notes.done += hasDayNotes(p) ? 1 : 0;
      notes.total += 1;

      const chip = getDayChipSummary(dayObj, codingProgress);
      if (chip.status === 'done') daysFinished += 1;
      dayChips.push(chip);
    }

    const doneItems =
      learn.done + practice.done + interview.done + deliverables.done + notes.done;
    const totalItems =
      learn.total + practice.total + interview.total + deliverables.total + notes.total;
    const pct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;

    return {
      week: weekNum,
      label: meta.label,
      subtitle: meta.subtitle,
      rangeLabel: meta.rangeLabel,
      pct,
      doneItems,
      totalItems,
      daysFinished,
      totalDays: activeDays.length,
      categories: { learn, practice, interview, deliverables, notes },
      dayChips,
      archivedDays: archivedSource.map((d) => getDayChipSummary(d, codingProgress)),
    };
  });
}

/**
 * Updates `codingItemTimestamps` by diffing `prevDay` and `nextDay` checkboxes.
 */
export function updateCodingItemTimestamps(
  prevTimestamps: Record<string, string> | undefined,
  day: number,
  prevDay: DayProgress,
  nextDay: DayProgress
): Record<string, string> {
  const next = { ...(prevTimestamps ?? {}) };
  const nowIso = new Date().toISOString();

  const syncArray = (prefix: string, before: string[], after: string[]) => {
    const beforeSet = new Set(before);
    const afterSet = new Set(after);
    for (const item of after) {
      if (!beforeSet.has(item)) {
        next[`d${day}:${prefix}:${item}`] = nowIso;
      }
    }
    for (const item of before) {
      if (!afterSet.has(item)) {
        delete next[`d${day}:${prefix}:${item}`];
      }
    }
  };

  syncArray('topic', prevDay.completedTopics, nextDay.completedTopics);
  syncArray('practice', prevDay.completedPractice, nextDay.completedPractice);
  syncArray('question', prevDay.completedQuestions, nextDay.completedQuestions);

  const delivKey = `d${day}:deliverable`;
  if (!prevDay.deliverableDone && nextDay.deliverableDone) {
    next[delivKey] = nowIso;
  } else if (prevDay.deliverableDone && !nextDay.deliverableDone) {
    delete next[delivKey];
  }

  return next;
}

/**
 * Computes Mon-Sun item completion counts from persisted `codingItemTimestamps`.
 */
export function computeWeeklyActivity(
  codingProgress: Record<number, DayProgress>,
  codingItemTimestamps: Record<string, string> | undefined,
  referenceDate = new Date()
): WeeklyActivitySummary {
  const weekDays = getCurrentWeekDays(referenceDate);
  const countsByDate: Record<string, number> = {};

  for (const ts of Object.values(codingItemTimestamps ?? {})) {
    const parsed = new Date(ts);
    if (Number.isNaN(parsed.getTime())) continue;
    const key = getTodayKey(parsed);
    countsByDate[key] = (countsByDate[key] ?? 0) + 1;
  }

  const days: WeeklyActivityDay[] = weekDays.map((wd) => ({
    ...wd,
    count: countsByDate[wd.dateKey] ?? 0,
  }));

  const totalThisWeek = days.reduce((sum, d) => sum + d.count, 0);
  const maxDayCount = Math.max(1, ...days.map((d) => d.count));

  const sprintDays = CURRICULUM_21_DAYS.filter((d) => d.day >= 6);
  const sprintDaysFinished = sprintDays.filter(
    (d) => getDayChipSummary(d, codingProgress).status === 'done'
  ).length;

  const dayOfWeek = referenceDate.getDay(); // 0=Sun..6=Sat
  const daysElapsedInWeek = dayOfWeek === 0 ? 7 : dayOfWeek;
  const pacePerDay = Number((totalThisWeek / daysElapsedInWeek).toFixed(1));

  return {
    days,
    totalThisWeek,
    maxDayCount,
    sprintDaysFinished,
    totalSprintDays: sprintDays.length,
    pacePerDay,
  };
}

/**
 * Finds the next incomplete sprint day & its first remaining topic for summary alerts.
 */
export function getNextFocusTarget(codingProgress: Record<number, DayProgress>): {
  day: number;
  title: string;
  nextTopic: string;
} {
  const sprintDays = CURRICULUM_21_DAYS.filter((d) => d.day >= 6);
  for (const dayObj of sprintDays) {
    const chip = getDayChipSummary(dayObj, codingProgress);
    if (chip.status !== 'done') {
      const p = codingProgress[dayObj.day] ?? createEmptyDayProgress();
      const remainingTopic =
        dayObj.topics.find((t) => !p.completedTopics.includes(t)) ??
        dayObj.practiceItems.find((item) => !p.completedPractice.includes(item)) ??
        dayObj.interviewQuestions.find((q) => !p.completedQuestions.includes(q)) ??
        dayObj.deliverable;
      return {
        day: dayObj.day,
        title: dayObj.title,
        nextTopic: remainingTopic,
      };
    }
  }
  return {
    day: 21,
    title: 'All 16 Sprint Days Complete',
    nextTopic: 'Review interview notes & mock walkthroughs',
  };
}
