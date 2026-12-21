import { INITIAL_JOBS } from '../data/curriculum';
import { INITIAL_WEIGHT_LOG } from '../data/workout';
import type { DayProgress, DevPulseState } from '../types';
import { getTodayKey } from '../utils/date';

const STORAGE_KEY_V1 = 'devpulse_os_state_v1';
const STORAGE_KEY = 'devpulse_os_state_v2';
const DEFAULT_DISCORD_WEBHOOK_URL =
  'https://discord.com/api/webhooks/1584215603713933332/vDPmFXykLlI0oIxrhW3JtZLkh337gqUq3vg6B9LKgq1QYn33I6wkFLiGkGPW90DjNB9x';

export function createEmptyDayProgress(completed = false): DayProgress {
  return {
    completed,
    completedTopics: [],
    completedPractice: [],
    completedQuestions: [],
    deliverableDone: completed,
    scheduleBlocksDone: [],
    conceptNotes: '',
    interviewNotes: '',
    mistakeNotes: '',
    nightlyPromptsDone: [],
  };
}

function createDefaultCodingProgress(): Record<number, DayProgress> {
  const map: Record<number, DayProgress> = {};
  for (let d = 1; d <= 5; d++) {
    map[d] = createEmptyDayProgress(true);
  }
  map[6] = createEmptyDayProgress(false);
  return map;
}

export function createInitialState(): DevPulseState {
  const today = getTodayKey();
  return {
    activeCodingDay: 6,
    codingProgress: createDefaultCodingProgress(),
    codingItemTimestamps: {},
    jobs: INITIAL_JOBS,
    workoutWeek: 1,
    workoutLogs: {},
    nutritionLogs: {},
    weightLog: INITIAL_WEIGHT_LOG,
    talkingUploads: [],
    talkingCompletedDates: [],
    waterTargetMl: 1000,
    waterLogs: {},
    wellnessLogs: {},
    nightActivesSchedule: {
      1: 'actives', // Mon
      2: 'recovery', // Tue
      3: 'actives', // Wed
      4: 'recovery', // Thu
      5: 'actives', // Fri
      6: 'recovery', // Sat
      0: 'recovery', // Sun
    },
    lastPillowcaseChangedDate: today,
    commits: [],
    notificationSettings: {
      browserEnabled: true,
      discordEnabled: true,
      discordWebhookUrl: DEFAULT_DISCORD_WEBHOOK_URL,
      ntfyEnabled: false,
      ntfyServerUrl: 'https://ntfy.sh',
      ntfyTopic: '',
      checkInAlerts: {
        studyCheckInOut: true,
        longBreakWarning: true,
        mealCheckOut: true,
      },
      reminders: {
        morningStart: '09:00',
        skincareAM: '09:10',
        preWorkout: '10:25',
        postWorkoutMeal: '12:00',
        skincarePostWorkout: '12:05',
        lunchCheckin: '13:00',
        postureHourlyEnabled: true,
        talkingPractice: '17:30',
        gitCommitEvening: '23:30',
        skincareNight: '00:30',
        sleepWindDown: '00:50',
      },
    },
    notificationFeed: [
      {
        id: 'init-notif-1',
        title: 'Vrushali OS Initialized',
        body: `Day 6 of 21 (Node.js & Express Fundamentals) active for ${today}.`,
        channel: 'system',
        category: 'reminder',
        timestamp: new Date().toISOString(),
      },
    ],
    notificationDebugLog: [],
    lastTriggeredReminders: {},
    streakDays: 1,
  };
}

export function loadState(): DevPulseState {
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<DevPulseState>;
      const base = createInitialState();
      return {
        ...base,
        ...parsed,
        codingItemTimestamps: parsed.codingItemTimestamps ?? {},
        wellnessLogs: parsed.wellnessLogs ?? {},
        nightActivesSchedule: parsed.nightActivesSchedule ?? base.nightActivesSchedule,
        lastPillowcaseChangedDate:
          parsed.lastPillowcaseChangedDate ?? base.lastPillowcaseChangedDate,
        notificationDebugLog: parsed.notificationDebugLog ?? [],
        notificationSettings: {
          ...base.notificationSettings,
          ...(parsed.notificationSettings ?? {}),
          discordEnabled:
            parsed.notificationSettings?.discordWebhookUrl?.trim()
              ? parsed.notificationSettings.discordEnabled
              : true,
          discordWebhookUrl:
            parsed.notificationSettings?.discordWebhookUrl?.trim() ||
            DEFAULT_DISCORD_WEBHOOK_URL,
          checkInAlerts: {
            ...base.notificationSettings.checkInAlerts!,
            ...(parsed.notificationSettings?.checkInAlerts ?? {}),
          },
          reminders: {
            ...base.notificationSettings.reminders,
            ...(parsed.notificationSettings?.reminders ?? {}),
          },
        },
      };
    }

    // Migrate from v1 if present: preserve user logs & settings, archive Days 1-5, start at Day 6
    const rawV1 = localStorage.getItem(STORAGE_KEY_V1);
    if (rawV1) {
      const parsed = JSON.parse(rawV1) as Partial<DevPulseState>;
      const base = createInitialState();
      const mergedProgress: Record<number, DayProgress> = {
        ...base.codingProgress,
        ...(parsed.codingProgress ?? {}),
      };
      for (let d = 1; d <= 5; d++) {
        mergedProgress[d] = {
          ...(mergedProgress[d] ?? createEmptyDayProgress(true)),
          completed: true,
        };
      }
      return {
        ...base,
        ...parsed,
        activeCodingDay:
          parsed.activeCodingDay && parsed.activeCodingDay >= 6 ? parsed.activeCodingDay : 6,
        codingProgress: mergedProgress,
        notificationDebugLog: [],
        notificationSettings: {
          ...base.notificationSettings,
          ...(parsed.notificationSettings ?? {}),
          discordEnabled:
            parsed.notificationSettings?.discordWebhookUrl?.trim()
              ? parsed.notificationSettings.discordEnabled
              : true,
          discordWebhookUrl:
            parsed.notificationSettings?.discordWebhookUrl?.trim() ||
            DEFAULT_DISCORD_WEBHOOK_URL,
          checkInAlerts: {
            ...base.notificationSettings.checkInAlerts!,
            ...(parsed.notificationSettings?.checkInAlerts ?? {}),
          },
          reminders: {
            ...base.notificationSettings.reminders,
            ...(parsed.notificationSettings?.reminders ?? {}),
          },
        },
      };
    }

    return createInitialState();
  } catch {
    return createInitialState();
  }
}

export function saveState(state: DevPulseState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('Failed to persist DevPulse OS state:', err);
  }
}

export function exportStateJson(state: DevPulseState): void {
  const payload = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'DevPulse OS',
      version: 2,
      state,
    },
    null,
    2
  );
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `devpulse-os-backup-${getTodayKey()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedState(jsonText: string): DevPulseState {
  const parsed = JSON.parse(jsonText);
  const candidate = parsed?.state ?? parsed;
  if (!candidate || typeof candidate !== 'object' || typeof candidate.activeCodingDay !== 'number') {
    throw new Error('Invalid DevPulse OS backup file.');
  }
  const base = createInitialState();
  return {
    ...base,
    ...candidate,
    wellnessLogs: candidate.wellnessLogs ?? {},
    nightActivesSchedule: candidate.nightActivesSchedule ?? base.nightActivesSchedule,
    lastPillowcaseChangedDate:
      candidate.lastPillowcaseChangedDate ?? base.lastPillowcaseChangedDate,
    notificationDebugLog: candidate.notificationDebugLog ?? [],
  };
}
