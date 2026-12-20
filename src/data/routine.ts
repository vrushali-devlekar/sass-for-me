import type { NavTab } from '../types';

export type HealthSubTab = 'workout' | 'nutrition' | 'wellness';

export interface RoutineTimelineBlock {
  id: string;
  timeLabel: string;
  title: string;
  detail: string;
  ctaLabel: string;
  // Minutes from 09:00 AM (0 = 09:00, 960 = 01:00 next day)
  startOffsetMin: number;
  endOffsetMin: number;
  targetTab: NavTab;
  healthSubTab?: HealthSubTab;
}

export const DAILY_ROUTINE_TIMELINE: RoutineTimelineBlock[] = [
  {
    id: 'rt-1',
    timeLabel: '09:00 AM',
    title: 'Day Starts & Morning Care',
    detail: 'Wake up, warm water, oily-skin AM routine, check Day X plan',
    ctaLabel: 'Open Skincare',
    startOffsetMin: 0,
    endOffsetMin: 90,
    targetTab: 'health',
    healthSubTab: 'wellness',
  },
  {
    id: 'rt-2',
    timeLabel: '10:30 AM – 12:00 PM',
    title: 'Workout Session',
    detail: 'Day’s strength & abs workout from the 12-week plan',
    ctaLabel: 'Start Workout',
    startOffsetMin: 90,
    endOffsetMin: 180,
    targetTab: 'health',
    healthSubTab: 'workout',
  },
  {
    id: 'rt-3',
    timeLabel: '12:00 PM – 12:45 PM',
    title: 'Shower & Post-Workout',
    detail: 'Rinse sweat, post-workout shake/meal (350 kcal / ~14 g P)',
    ctaLabel: 'Log Post-Workout',
    startOffsetMin: 180,
    endOffsetMin: 240,
    targetTab: 'health',
    healthSubTab: 'nutrition',
  },
  {
    id: 'rt-4',
    timeLabel: '01:00 PM',
    title: 'Lunch',
    detail: '600 kcal / ~22 g protein + 10-min light walk',
    ctaLabel: 'Log Lunch',
    startOffsetMin: 240,
    endOffsetMin: 300,
    targetTab: 'health',
    healthSubTab: 'nutrition',
  },
  {
    id: 'rt-5',
    timeLabel: '02:00 PM – 05:00 PM',
    title: 'Coding Block 1',
    detail: 'Learn new concepts + Practical implementation (Day 6–21)',
    ctaLabel: 'Open Code',
    startOffsetMin: 300,
    endOffsetMin: 480,
    targetTab: 'code',
  },
  {
    id: 'rt-6',
    timeLabel: '05:00 PM – 05:30 PM',
    title: 'Evening Snack & Water',
    detail: '300 kcal / ~12 g protein + 1L hydration check',
    ctaLabel: 'Log Snack',
    startOffsetMin: 480,
    endOffsetMin: 510,
    targetTab: 'health',
    healthSubTab: 'nutrition',
  },
  {
    id: 'rt-7',
    timeLabel: '05:30 PM – 06:30 PM',
    title: 'Talking Skills Practice',
    detail: 'Record or upload daily audio/video walkthrough',
    ctaLabel: 'Upload Clip',
    startOffsetMin: 510,
    endOffsetMin: 600,
    targetTab: 'speak',
  },
  {
    id: 'rt-8',
    timeLabel: '07:00 PM – 09:00 PM',
    title: 'Coding Block 2',
    detail: 'Project development & coding practice drills',
    ctaLabel: 'Open Code',
    startOffsetMin: 600,
    endOffsetMin: 720,
    targetTab: 'code',
  },
  {
    id: 'rt-9',
    timeLabel: '09:00 PM',
    title: 'Dinner',
    detail: '500 kcal / ~26 g protein + 10-min post-meal walk',
    ctaLabel: 'Log Dinner',
    startOffsetMin: 720,
    endOffsetMin: 780,
    targetTab: 'health',
    healthSubTab: 'nutrition',
  },
  {
    id: 'rt-10',
    timeLabel: '10:00 PM – 12:30 AM',
    title: 'Revision, Notes & Git Commit',
    detail: 'Update interview notes + push Conventional Commit',
    ctaLabel: 'Open Code',
    startOffsetMin: 780,
    endOffsetMin: 930,
    targetTab: 'code',
  },
  {
    id: 'rt-11',
    timeLabel: '01:00 AM',
    title: 'Night Care & Sleep',
    detail: '12:30 AM PM skincare + sleep wrap-up at 01:00 AM',
    ctaLabel: 'Night Skincare',
    startOffsetMin: 930,
    endOffsetMin: 1020,
    targetTab: 'health',
    healthSubTab: 'wellness',
  },
];

export function getActiveRoutineBlockId(date = new Date()): string | null {
  const mins = date.getHours() * 60 + date.getMinutes();
  const offset = mins >= 540 ? mins - 540 : mins + (1440 - 540);
  const match = DAILY_ROUTINE_TIMELINE.find(
    (b) => offset >= b.startOffsetMin && offset < b.endOffsetMin
  );
  return match?.id ?? null;
}

export function getActiveRoutineTiming(date = new Date()): {
  block: RoutineTimelineBlock;
  elapsedMin: number;
  remainingMin: number;
} {
  const mins = date.getHours() * 60 + date.getMinutes();
  const offset = mins >= 540 ? mins - 540 : mins + (1440 - 540);
  const block =
    DAILY_ROUTINE_TIMELINE.find(
      (b) => offset >= b.startOffsetMin && offset < b.endOffsetMin
    ) ?? DAILY_ROUTINE_TIMELINE[0];
  const elapsedMin = Math.max(0, offset - block.startOffsetMin);
  const remainingMin = Math.max(0, block.endOffsetMin - offset);
  return { block, elapsedMin, remainingMin };
}
