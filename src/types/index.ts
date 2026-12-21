export type NavTab = 'today' | 'log' | 'code' | 'health' | 'speak' | 'settings';

export interface ScheduleBlock {
  id: string;
  timeRange: string;
  title: string;
  description: string;
}

export interface CurriculumDay {
  day: number;
  week: 1 | 2 | 3;
  weekTitle: string;
  title: string;
  summary: string;
  topics: string[];
  practiceItems: string[];
  interviewQuestions: string[];
  deliverable: string;
}

export interface DayProgress {
  completed: boolean;
  completedTopics: string[];
  completedPractice: string[];
  completedQuestions: string[];
  deliverableDone: boolean;
  scheduleBlocksDone: string[]; // block IDs for today
  conceptNotes: string;
  interviewNotes: string;
  mistakeNotes: string;
  nightlyPromptsDone: number[]; // indices 0..6
}

export type JobPlatform =
  | 'LinkedIn'
  | 'Wellfound'
  | 'Cutshort'
  | 'Instahyre'
  | 'Indeed'
  | 'Naukri';

export type JobStatus = 'Saved' | 'Applied' | 'Interview' | 'Offer' | 'Rejected';

export interface JobApplication {
  id: string;
  company: string;
  role: string;
  platform: JobPlatform;
  remote: boolean;
  status: JobStatus;
  appliedDate: string;
  url?: string;
  notes?: string;
}

export interface ExerciseItem {
  id: string;
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
  easierOption: string;
  targetMuscle: string;
}

export interface WorkoutDayPlan {
  dayIndex: number; // 0 = Sun, 1 = Mon, ... 6 = Sat
  shortDay: string;
  fullDay: string;
  focus: string;
  finisherNote: string;
  isRestDay?: boolean;
  exercises: ExerciseItem[];
}

export interface WorkoutDailyLog {
  warmupDone: string[];
  exercisesDone: string[];
  easierModeIds: string[];
  stretchDone: string[];
  completedAt?: string;
}

export interface MealItem {
  id: string;
  time: string;
  label: string;
  calories: number;
  protein: number;
  suggestion: string;
}

export interface WeightEntry {
  id: string;
  date: string;
  weightKg: number;
  note?: string;
}

export interface NutritionDailyLog {
  mealsDone: string[];
  creatineTaken: boolean;
}

export type TalkingTag =
  | 'Self Intro'
  | 'Project Explanation'
  | 'HR Question'
  | 'Technical Walkthrough';

export type TalkingMediaKind = 'audio' | 'video' | 'document';

export interface TalkingUploadMeta {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  kind: TalkingMediaKind;
  tag: TalkingTag;
  selfReviewNote: string;
  createdAt: string;
  dateKey: string;
}

export interface WaterEntry {
  id: string;
  amountMl: number;
  timestamp: string;
}

export interface GitCommitEntry {
  id: string;
  dateKey: string; // YYYY-MM-DD
  message: string;
  repo: string;
  branch: string;
  url?: string;
  createdAt: string;
}

export type StomachStatus = 'Calm' | 'Bloated' | 'Acidity' | 'Upset';
export type SkinStatus = 'Balanced' | 'Extra Oily' | 'New Breakout';

export interface SkincareStep {
  id: string;
  title: string;
  note: string;
  timerSeconds?: number;
}

export interface WellnessDailyLog {
  amStepsDone: string[];
  postWorkoutStepsDone: string[];
  pmStepsDone: string[];
  postureResetsCount: number;
  faceMassageDone: boolean;
  gutHabitsDone: string[];
  stomachStatus?: StomachStatus;
  skinStatus?: SkinStatus;
  triggerNote: string;
  weeklyClayMaskDone?: boolean;
}

export interface NotificationSettings {
  browserEnabled: boolean;
  discordEnabled: boolean;
  discordWebhookUrl: string;
  ntfyEnabled: boolean;
  ntfyServerUrl: string;
  ntfyTopic: string;
  checkInAlerts?: {
    studyCheckInOut: boolean;
    longBreakWarning: boolean;
    mealCheckOut: boolean;
  };
  reminders: {
    morningStart: string; // "09:00"
    skincareAM: string; // "09:10"
    preWorkout: string; // "10:25"
    postWorkoutMeal: string; // "12:00"
    skincarePostWorkout: string; // "12:05"
    lunchCheckin: string; // "13:00"
    postureHourlyEnabled: boolean; // Hourly during 14:00-17:00 & 19:00-21:00
    talkingPractice: string; // "17:30"
    gitCommitEvening: string; // "23:30"
    skincareNight: string; // "00:30"
    sleepWindDown: string; // "00:50"
  };
}

export interface NotificationFeedItem {
  id: string;
  title: string;
  body: string;
  channel: 'local' | 'discord' | 'ntfy' | 'multi' | 'system';
  category: 'reminder' | 'completion' | 'test';
  timestamp: string;
}

export interface NotificationDebugEntry {
  id: string;
  timestamp: string;
  channel: 'discord' | 'ntfy' | 'browser';
  status: 'sent' | 'failed';
  httpStatus?: number;
  detail: string;
}

export interface DevPulseState {
  activeCodingDay: number; // 6..21 default sprint (1..21 supported)
  codingProgress: Record<number, DayProgress>;
  codingItemTimestamps?: Record<string, string>; // key: item id -> ISO timestamp when checked
  jobs: JobApplication[];
  workoutWeek: number; // 1..12
  workoutLogs: Record<string, WorkoutDailyLog>; // keyed by YYYY-MM-DD
  nutritionLogs: Record<string, NutritionDailyLog>; // keyed by YYYY-MM-DD
  weightLog: WeightEntry[];
  talkingUploads: TalkingUploadMeta[];
  talkingCompletedDates: string[]; // YYYY-MM-DD
  waterTargetMl: number; // default 1000
  waterLogs: Record<string, WaterEntry[]>; // keyed by YYYY-MM-DD
  wellnessLogs: Record<string, WellnessDailyLog>; // keyed by YYYY-MM-DD
  nightActivesSchedule: Record<number, 'actives' | 'recovery'>; // 0=Sun..6=Sat
  lastPillowcaseChangedDate: string; // YYYY-MM-DD
  commits: GitCommitEntry[];
  notificationSettings: NotificationSettings;
  notificationFeed: NotificationFeedItem[];
  notificationDebugLog: NotificationDebugEntry[];
  lastTriggeredReminders: Record<string, string>; // key: `${dateKey}:${reminderKey}`
  streakDays: number;
}

export type StudySessionStatus = 'IDLE' | 'STUDYING' | 'ON_BREAK' | 'ENDED';

export interface StudyBreakSegment {
  id: string;
  startMs: number;
  endMs?: number;
}

export interface ActiveStudySession {
  id: string;
  status: 'STUDYING' | 'ON_BREAK';
  tag: string;
  startMs: number;
  breaks: StudyBreakSegment[];
  longBreakWarned?: boolean;
}

export interface CompletedStudySession {
  id: string;
  tag: string;
  startMs: number;
  endMs: number;
  breaks: StudyBreakSegment[];
}

export type MealKind = 'lunch' | 'dinner';

export interface MealCheckInState {
  status: 'pending' | 'eating' | 'done';
  startMs?: number;
  endMs?: number;
  note: string;
}

export interface DailyCheckInLog {
  dateKey: string;
  activeStudy: ActiveStudySession | null;
  completedStudies: CompletedStudySession[];
  lunch: MealCheckInState;
  dinner: MealCheckInState;
}
