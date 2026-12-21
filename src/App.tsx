import { useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';
import { CheckInView } from './components/checkin/CheckInView';
import { CodingTrackerView } from './components/coding/CodingTrackerView';
import { DashboardView } from './components/dashboard/DashboardView';
import { HealthView } from './components/health/HealthView';
import { AppShell } from './components/layout/AppShell';
import { SettingsView } from './components/settings/SettingsView';
import { TalkingSkillsView } from './components/talking/TalkingSkillsView';
import { CommandPalette } from './components/ui/CommandPalette';
import type { HealthSubTab } from './data/routine';
import {
  SKINCARE_AM_STEPS,
  SKINCARE_PM_STEPS,
  SKINCARE_POST_WORKOUT_STEPS,
} from './data/skincare';
import { WORKOUT_SPLIT } from './data/workout';
import { dispatchNotification, type NotificationPayload } from './services/notifications';
import {
  createEmptyDailyCheckIn,
  formatClock12,
  formatHM,
  getCompletedStudyMs,
  loadDailyCheckIns,
  saveDailyCheckIns,
  type CheckInTimelineEvent,
} from './storage/checkins';
import { createEmptyDayProgress, loadState, saveState } from './storage/repository';
import { updateCodingItemTimestamps } from './utils/codingMetrics';
import type {
  DailyCheckInLog,
  DayProgress,
  DevPulseState,
  JobApplication,
  JobStatus,
  MealKind,
  NavTab,
  NotificationSettings,
  NutritionDailyLog,
  StomachStatus,
  TalkingUploadMeta,
  WellnessDailyLog,
  WorkoutDailyLog,
} from './types';
import { getCurrentHHMM, getTodayKey } from './utils/date';

interface ToastState {
  id: number;
  title: string;
  body: string;
  onUndo?: () => void;
}

export function App() {
  const [state, setState] = useState<DevPulseState>(() => loadState());
  const [checkIns, setCheckIns] = useState<Record<string, DailyCheckInLog>>(() =>
    loadDailyCheckIns()
  );
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [healthSubTab, setHealthSubTab] = useState<HealthSubTab>('workout');
  const [paletteOpen, setPaletteOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    saveDailyCheckIns(checkIns);
  }, [checkIns]);

  const showToast = (title: string, body: string, onUndo?: () => void) => {
    const id = Date.now();
    setToast({ id, title, body, onUndo });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 4500);
  };

  const pushNotification = async (
    payload: NotificationPayload,
    onUndo?: () => void
  ) => {
    showToast(payload.title, payload.body, onUndo);
    const { feedItem, debugEntries } = await dispatchNotification(
      state.notificationSettings,
      payload
    );
    setState((prev) => ({
      ...prev,
      notificationFeed: [feedItem, ...prev.notificationFeed].slice(0, 50),
      notificationDebugLog: [...debugEntries, ...prev.notificationDebugLog].slice(0, 30),
    }));
  };

  const handleNavigate = (tab: NavTab, healthSub?: HealthSubTab) => {
    setActiveTab(tab);
    if (tab === 'health' && healthSub) {
      setHealthSubTab(healthSub);
    }
  };

  // Scheduled reminder engine (checks every 30s)
  useEffect(() => {
    const checkReminders = async () => {
      const todayKey = getTodayKey();
      const nowHHMM = getCurrentHHMM();
      const { reminders } = state.notificationSettings;
      const hasCommitToday = state.commits.some((c) => c.dateKey === todayKey);

      const waterTotalMl = (state.waterLogs[todayKey] ?? []).reduce((s, e) => s + e.amountMl, 0);
      const workoutExDone = (state.workoutLogs[todayKey]?.exercisesDone ?? []).length;
      const codingDone = state.codingProgress[state.activeCodingDay]?.completed ? 'Done' : 'In Progress';
      const talkingDone = state.talkingCompletedDates.includes(todayKey) ? 'Done' : 'Pending';

      const candidates: { key: string; time: string; title: string; body: string }[] = [
        {
          key: 'morningStart',
          time: reminders.morningStart,
          title: '09:00 AM — Day Starts & Hydrate',
          body: `Day ${state.activeCodingDay} of 21 is active. Drink water toward your ${(state.waterTargetMl / 1000).toFixed(1)} L goal.`,
        },
        {
          key: 'skincareAM',
          time: reminders.skincareAM,
          title: '09:10 AM — Morning Oily-Skin Routine + Warm Water',
          body: 'Drink warm water before tea/coffee, then do Cleanser -> Gel Moisturizer -> SPF 50.',
        },
        {
          key: 'preWorkout',
          time: reminders.preWorkout,
          title: '10:25 AM — Pre-Workout Heads-Up',
          body: 'Workout starts in 5 minutes (10:30–11:30 AM). Get your dumbbell & warm-up ready!',
        },
        {
          key: 'postWorkoutMeal',
          time: reminders.postWorkoutMeal,
          title: '12:00 PM — Shower & Post-Workout Meal',
          body: 'Freshen up and log your post-workout shake/meal (350 kcal / ~14g protein).',
        },
        {
          key: 'skincarePostWorkout',
          time: reminders.skincarePostWorkout,
          title: '12:05 PM — Post-Workout Face Wash & Shower',
          body: 'Rinse sweat immediately so oil doesn’t clog pores, then apply gentle cleanser + gel moisturizer.',
        },
        {
          key: 'lunchCheckin',
          time: reminders.lunchCheckin,
          title: '01:00 PM — Lunch Check-In',
          body: 'Lunch time (600 kcal / ~22g protein). Eat slowly (no coding while eating) + 10m walk.',
        },
        {
          key: 'talkingPractice',
          time: reminders.talkingPractice,
          title: '05:30 PM — Talking Skills Practice',
          body: 'Record or upload your daily audio/video clip in Speak.',
        },
        ...(hasCommitToday
          ? []
          : [
              {
                key: 'gitCommitEvening',
                time: reminders.gitCommitEvening,
                title: '11:30 PM — Daily Git Commit Pending',
                body: 'No commit logged yet today. Push your work and log a Conventional Commit before 12:30 AM.',
              },
            ]),
        {
          key: 'skincareNight',
          time: reminders.skincareNight,
          title: '12:30 AM — Night Skincare & Pillowcase Prep',
          body: 'Cleanse daytime oil, apply tonight’s serum/recovery gel, and check pillowcase freshness.',
        },
        {
          key: 'sleepWindDown',
          time: reminders.sleepWindDown,
          title: '12:50 AM — Wind Down & Daily Summary',
          body: `Coding Day ${state.activeCodingDay}: ${codingDone} | Workout: ${workoutExDone} ex | Water: ${waterTotalMl}ml | Talking: ${talkingDone} | Git: ${hasCommitToday ? 'Logged' : 'Pending'}. Sleep at 01:00 AM!`,
        },
        ...(reminders.postureHourlyEnabled
          ? ['14:00', '15:00', '16:00', '17:00', '19:00', '20:00', '21:00'].map((hr) => ({
              key: `posture-${hr}`,
              time: hr,
              title: 'Desk Posture & Jaw/Eye Reset',
              body: '2-min break: 10 Chin Tucks, 12 Wall Angels, 30s Jaw/Brow Unclench, and 20-20-20 Eye Rule.',
            }))
          : []),
      ];

      // Long break warning (> 20 minutes)
      const todayCheckIn = checkIns[todayKey];
      const activeStudy = todayCheckIn?.activeStudy;
      if (activeStudy?.status === 'ON_BREAK' && !activeStudy.longBreakWarned) {
        const openBreak = activeStudy.breaks[activeStudy.breaks.length - 1];
        if (openBreak && openBreak.endMs === undefined && Date.now() - openBreak.startMs >= 20 * 60 * 1000) {
          setCheckIns((prev) => {
            const curr = prev[todayKey];
            if (!curr?.activeStudy) return prev;
            return {
              ...prev,
              [todayKey]: {
                ...curr,
                activeStudy: { ...curr.activeStudy, longBreakWarned: true },
              },
            };
          });
          if (state.notificationSettings.checkInAlerts?.longBreakWarning ?? true) {
            await pushNotification({
              title: 'Long Break Warning (20m+)',
              body: `Your study break on "${activeStudy.tag}" has passed 20 minutes. Ready to resume?`,
              category: 'reminder',
            });
          }
        }
      }

      for (const item of candidates) {
        const triggerKey = `${todayKey}:${item.key}`;
        if (item.time === nowHHMM && !state.lastTriggeredReminders[triggerKey]) {
          setState((prev) => ({
            ...prev,
            lastTriggeredReminders: {
              ...prev.lastTriggeredReminders,
              [triggerKey]: new Date().toISOString(),
            },
          }));
          await pushNotification({
            title: item.title,
            body: item.body,
            category: 'reminder',
          });
        }
      }
    };

    const id = window.setInterval(checkReminders, 30000);
    return () => window.clearInterval(id);
  }, [
    state.notificationSettings,
    state.lastTriggeredReminders,
    state.activeCodingDay,
    state.waterTargetMl,
    state.waterLogs,
    state.workoutLogs,
    state.codingProgress,
    state.talkingCompletedDates,
    state.commits,
    checkIns,
  ]);

  // Water actions with Undo
  const handleUndoWater = () => {
    const todayKey = getTodayKey();
    setState((prev) => {
      const list = prev.waterLogs[todayKey] ?? [];
      if (list.length === 0) return prev;
      return {
        ...prev,
        waterLogs: {
          ...prev.waterLogs,
          [todayKey]: list.slice(0, -1),
        },
      };
    });
  };

  const handleAddWater = (amountMl: number) => {
    const todayKey = getTodayKey();
    const prevLogs = state.waterLogs[todayKey] ?? [];
    const prevTotal = prevLogs.reduce((s, e) => s + e.amountMl, 0);
    const nextTotal = prevTotal + amountMl;

    setState((prev) => ({
      ...prev,
      waterLogs: {
        ...prev.waterLogs,
        [todayKey]: [
          ...(prev.waterLogs[todayKey] ?? []),
          {
            id: `w-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            amountMl,
            timestamp: new Date().toISOString(),
          },
        ],
      },
    }));

    if (prevTotal < state.waterTargetMl && nextTotal >= state.waterTargetMl) {
      pushNotification(
        {
          title: 'Water Target Completed',
          body: `You hit ${nextTotal} ml / ${state.waterTargetMl} ml today!`,
          category: 'completion',
        },
        handleUndoWater
      );
    } else {
      showToast(`+${amountMl} ml Water Logged`, `Total today: ${nextTotal} / ${state.waterTargetMl} ml`, handleUndoWater);
    }
  };

  // Git Commit action
  const handleLogCommit = (payload: {
    message: string;
    repo: string;
    branch: string;
    url?: string;
  }) => {
    const todayKey = getTodayKey();
    const commitId = `git-${Date.now()}`;
    const isFirstToday = !state.commits.some((c) => c.dateKey === todayKey);

    setState((prev) => ({
      ...prev,
      commits: [
        {
          id: commitId,
          dateKey: todayKey,
          message: payload.message,
          repo: payload.repo,
          branch: payload.branch,
          url: payload.url,
          createdAt: new Date().toISOString(),
        },
        ...prev.commits,
      ],
    }));

    const undoCommit = () =>
      setState((prev) => ({
        ...prev,
        commits: prev.commits.filter((c) => c.id !== commitId),
      }));

    if (isFirstToday) {
      pushNotification(
        {
          title: 'Daily Git Commit Logged',
          body: `${payload.repo} (${payload.branch}): ${payload.message}`,
          category: 'completion',
        },
        undoCommit
      );
    } else {
      showToast('Commit Logged', payload.message, undoCommit);
    }
  };

  // Coding actions
  const handleUpdateDayProgress = (
    day: number,
    updater: (prev: DayProgress) => DayProgress
  ) => {
    const prevDay = state.codingProgress[day] ?? createEmptyDayProgress();
    const nextDay = updater(prevDay);

    setState((prev) => {
      const prevCurrentDay = prev.codingProgress[day] ?? createEmptyDayProgress();
      const updatedDay = updater(prevCurrentDay);
      return {
        ...prev,
        codingProgress: {
          ...prev.codingProgress,
          [day]: updatedDay,
        },
        codingItemTimestamps: updateCodingItemTimestamps(
          prev.codingItemTimestamps,
          day,
          prevCurrentDay,
          updatedDay
        ),
      };
    });

    if (!prevDay.completed && nextDay.completed) {
      pushNotification({
        title: `Coding Day ${day} Completed`,
        body: `Day ${day} of 21 marked complete. Keep the momentum going!`,
        category: 'completion',
      });
    }
  };

  const handleAddJob = (job: Omit<JobApplication, 'id'>) => {
    setState((prev) => ({
      ...prev,
      jobs: [{ ...job, id: `job-${Date.now()}` }, ...prev.jobs],
    }));
    showToast('Job Added', `${job.company} — ${job.role}`);
  };

  const handleUpdateJobStatus = (id: string, status: JobStatus) => {
    setState((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) => (j.id === id ? { ...j, status } : j)),
    }));
  };

  const handleDeleteJob = (id: string) => {
    setState((prev) => ({
      ...prev,
      jobs: prev.jobs.filter((j) => j.id !== id),
    }));
  };

  // Workout & Nutrition actions
  const handleUpdateWorkoutLog = (
    dateKey: string,
    updater: (prev: WorkoutDailyLog) => WorkoutDailyLog
  ) => {
    const prevLog = state.workoutLogs[dateKey] ?? {
      warmupDone: [],
      exercisesDone: [],
      easierModeIds: [],
      stretchDone: [],
    };
    const nextLog = updater(prevLog);

    const todayPlan =
      WORKOUT_SPLIT.find((w) => w.dayIndex === new Date().getDay()) ?? WORKOUT_SPLIT[0];
    const total = todayPlan.exercises.length;
    const prevDone = todayPlan.exercises.filter((e) => prevLog.exercisesDone.includes(e.id)).length;
    const nextDone = todayPlan.exercises.filter((e) => nextLog.exercisesDone.includes(e.id)).length;

    setState((prev) => ({
      ...prev,
      workoutLogs: {
        ...prev.workoutLogs,
        [dateKey]: nextLog,
      },
    }));

    if (total > 0 && prevDone < total && nextDone === total) {
      pushNotification({
        title: 'Workout Session Completed',
        body: `${todayPlan.fullDay} (${todayPlan.focus}) — ${total}/${total} exercises done!`,
        category: 'completion',
      });
    }
  };

  const handleUpdateNutritionLog = (
    dateKey: string,
    updater: (prev: NutritionDailyLog) => NutritionDailyLog
  ) => {
    setState((prev) => {
      const current = prev.nutritionLogs[dateKey] ?? {
        mealsDone: [],
        creatineTaken: false,
      };
      return {
        ...prev,
        nutritionLogs: {
          ...prev.nutritionLogs,
          [dateKey]: updater(current),
        },
      };
    });
  };

  const handleAddWeightEntry = (weightKg: number, note?: string) => {
    setState((prev) => ({
      ...prev,
      weightLog: [
        ...prev.weightLog,
        {
          id: `wt-${Date.now()}`,
          date: getTodayKey(),
          weightKg,
          note,
        },
      ],
    }));
    showToast('Weight Logged', `${weightKg.toFixed(2)} kg recorded`);
  };

  // Talking Skills actions
  const handleAddTalkingUpload = (meta: TalkingUploadMeta) => {
    setState((prev) => ({
      ...prev,
      talkingUploads: [meta, ...prev.talkingUploads],
    }));
    pushNotification({
      title: 'Talking Skills Clip Uploaded',
      body: `${meta.tag}: ${meta.fileName}`,
      category: 'completion',
    });
  };

  const handleUpdateTalkingReview = (id: string, note: string) => {
    setState((prev) => ({
      ...prev,
      talkingUploads: prev.talkingUploads.map((u) =>
        u.id === id ? { ...u, selfReviewNote: note } : u
      ),
    }));
  };

  const handleDeleteTalkingUpload = (id: string) => {
    setState((prev) => ({
      ...prev,
      talkingUploads: prev.talkingUploads.filter((u) => u.id !== id),
    }));
  };

  const handleToggleTalkingComplete = (dateKey: string) => {
    const already = state.talkingCompletedDates.includes(dateKey);
    setState((prev) => ({
      ...prev,
      talkingCompletedDates: already
        ? prev.talkingCompletedDates.filter((d) => d !== dateKey)
        : [...prev.talkingCompletedDates, dateKey],
    }));
    if (!already) {
      pushNotification({
        title: 'Talking Skills Completed',
        body: 'Daily communication & interview speaking practice marked complete.',
        category: 'completion',
      });
    }
  };

  // Wellness (Skincare, Posture & Gut) actions
  const handleUpdateWellnessLog = (
    dateKey: string,
    updater: (prev: WellnessDailyLog) => WellnessDailyLog
  ) => {
    const prevLog = state.wellnessLogs[dateKey] ?? {
      amStepsDone: [],
      postWorkoutStepsDone: [],
      pmStepsDone: [],
      postureResetsCount: 0,
      faceMassageDone: false,
      gutHabitsDone: [],
      triggerNote: '',
    };
    const nextLog = updater(prevLog);

    const wasAllSkinDone =
      prevLog.amStepsDone.length === SKINCARE_AM_STEPS.length &&
      prevLog.postWorkoutStepsDone.length === SKINCARE_POST_WORKOUT_STEPS.length &&
      prevLog.pmStepsDone.length === SKINCARE_PM_STEPS.length;

    const isAllSkinDone =
      nextLog.amStepsDone.length === SKINCARE_AM_STEPS.length &&
      nextLog.postWorkoutStepsDone.length === SKINCARE_POST_WORKOUT_STEPS.length &&
      nextLog.pmStepsDone.length === SKINCARE_PM_STEPS.length;

    setState((prev) => ({
      ...prev,
      wellnessLogs: {
        ...prev.wellnessLogs,
        [dateKey]: nextLog,
      },
    }));

    if (!wasAllSkinDone && isAllSkinDone) {
      pushNotification({
        title: 'All 3 Skincare Blocks Completed',
        body: 'AM + Post-Workout + Night skincare routines checked off for today!',
        category: 'completion',
      });
    }
  };

  const handleToggleSkincareBlock = (block: 'am' | 'pw' | 'pm') => {
    const todayKey = getTodayKey();
    const prevLog = state.wellnessLogs[todayKey];
    handleUpdateWellnessLog(todayKey, (prev) => {
      if (block === 'am') {
        const all = prev.amStepsDone.length === SKINCARE_AM_STEPS.length;
        return { ...prev, amStepsDone: all ? [] : SKINCARE_AM_STEPS.map((s) => s.id) };
      }
      if (block === 'pw') {
        const all = prev.postWorkoutStepsDone.length === SKINCARE_POST_WORKOUT_STEPS.length;
        return {
          ...prev,
          postWorkoutStepsDone: all ? [] : SKINCARE_POST_WORKOUT_STEPS.map((s) => s.id),
        };
      }
      const all = prev.pmStepsDone.length === SKINCARE_PM_STEPS.length;
      return { ...prev, pmStepsDone: all ? [] : SKINCARE_PM_STEPS.map((s) => s.id) };
    });
    showToast(
      `Skincare ${block.toUpperCase()} Updated`,
      'Toggled daily routine block.',
      () => {
        if (prevLog) {
          setState((curr) => ({
            ...curr,
            wellnessLogs: { ...curr.wellnessLogs, [todayKey]: prevLog },
          }));
        }
      }
    );
  };

  const handleSetStomachStatus = (status: StomachStatus) => {
    const todayKey = getTodayKey();
    handleUpdateWellnessLog(todayKey, (prev) => ({ ...prev, stomachStatus: status }));
    showToast('Stomach Status Logged', `Marked as ${status}`);
  };

  const handleToggleNightScheduleDay = (dayIndex: number) => {
    setState((prev) => ({
      ...prev,
      nightActivesSchedule: {
        ...prev.nightActivesSchedule,
        [dayIndex]:
          (prev.nightActivesSchedule[dayIndex] ?? 'recovery') === 'actives'
            ? 'recovery'
            : 'actives',
      },
    }));
  };

  const handleMarkPillowcaseChanged = () => {
    setState((prev) => ({
      ...prev,
      lastPillowcaseChangedDate: getTodayKey(),
    }));
    showToast('Pillowcase Updated', 'Fresh pillowcase timer reset to 0 days.');
  };

  // Check-In (/log) actions
  const checkInAlerts = state.notificationSettings.checkInAlerts ?? {
    studyCheckInOut: true,
    longBreakWarning: true,
    mealCheckOut: true,
  };

  const handleStartStudy = (tag: string) => {
    const todayKey = getTodayKey();
    const nowMs = Date.now();
    setCheckIns((prev) => {
      const curr = prev[todayKey] ?? createEmptyDailyCheckIn(todayKey);
      if (curr.activeStudy) return prev;
      return {
        ...prev,
        [todayKey]: {
          ...curr,
          activeStudy: {
            id: `study-${nowMs}`,
            status: 'STUDYING',
            tag,
            startMs: nowMs,
            breaks: [],
          },
        },
      };
    });
    if (checkInAlerts.studyCheckInOut) {
      pushNotification({
        title: 'Study Check-In Started',
        body: `${tag} started at ${formatClock12(nowMs)}.`,
        category: 'reminder',
      });
    } else {
      showToast('Study Check-In Started', `${tag} · ${formatClock12(nowMs)}`);
    }
  };

  const handleStartBreak = () => {
    const todayKey = getTodayKey();
    const nowMs = Date.now();
    setCheckIns((prev) => {
      const curr = prev[todayKey];
      if (!curr?.activeStudy || curr.activeStudy.status !== 'STUDYING') return prev;
      return {
        ...prev,
        [todayKey]: {
          ...curr,
          activeStudy: {
            ...curr.activeStudy,
            status: 'ON_BREAK',
            longBreakWarned: false,
            breaks: [...curr.activeStudy.breaks, { id: `brk-${nowMs}`, startMs: nowMs }],
          },
        },
      };
    });
    showToast('Break Started', `Timer paused at ${formatClock12(nowMs)}`);
  };

  const handleResumeStudy = () => {
    const todayKey = getTodayKey();
    const nowMs = Date.now();
    setCheckIns((prev) => {
      const curr = prev[todayKey];
      if (!curr?.activeStudy || curr.activeStudy.status !== 'ON_BREAK') return prev;
      const updatedBreaks = curr.activeStudy.breaks.map((b, idx) =>
        idx === curr.activeStudy!.breaks.length - 1 && b.endMs === undefined
          ? { ...b, endMs: nowMs }
          : b
      );
      return {
        ...prev,
        [todayKey]: {
          ...curr,
          activeStudy: {
            ...curr.activeStudy,
            status: 'STUDYING',
            longBreakWarned: false,
            breaks: updatedBreaks,
          },
        },
      };
    });
    showToast('Break Ended — Study Resumed', `Resumed at ${formatClock12(nowMs)}`);
  };

  const handleEndStudy = () => {
    const todayKey = getTodayKey();
    const nowMs = Date.now();
    const curr = checkIns[todayKey];
    if (!curr?.activeStudy) return;

    const closedBreaks = curr.activeStudy.breaks.map((b) =>
      b.endMs === undefined ? { ...b, endMs: nowMs } : b
    );
    const completed = {
      id: curr.activeStudy.id,
      tag: curr.activeStudy.tag,
      startMs: curr.activeStudy.startMs,
      endMs: nowMs,
      breaks: closedBreaks,
    };
    const activeDur = getCompletedStudyMs(completed);

    setCheckIns((prev) => {
      const latest = prev[todayKey] ?? createEmptyDailyCheckIn(todayKey);
      return {
        ...prev,
        [todayKey]: {
          ...latest,
          activeStudy: null,
          completedStudies: [...latest.completedStudies, completed],
        },
      };
    });

    if (checkInAlerts.studyCheckInOut) {
      pushNotification({
        title: 'Study Check-Out Logged',
        body: `${completed.tag}: ${formatHM(activeDur)} active study (${formatClock12(completed.startMs)} – ${formatClock12(nowMs)}).`,
        category: 'completion',
      });
    } else {
      showToast('Study Check-Out Logged', `${completed.tag} · ${formatHM(activeDur)}`);
    }
  };

  const handleStartMeal = (meal: MealKind) => {
    const todayKey = getTodayKey();
    const nowMs = Date.now();
    setCheckIns((prev) => {
      const curr = prev[todayKey] ?? createEmptyDailyCheckIn(todayKey);
      return {
        ...prev,
        [todayKey]: {
          ...curr,
          [meal]: {
            ...curr[meal],
            status: 'eating',
            startMs: nowMs,
            endMs: undefined,
          },
        },
      };
    });
    showToast(`${meal === 'lunch' ? 'Lunch' : 'Dinner'} Check-In`, `Started at ${formatClock12(nowMs)}`);
  };

  const handleFinishMeal = (meal: MealKind) => {
    const todayKey = getTodayKey();
    const nowMs = Date.now();
    const curr = checkIns[todayKey];
    const mealState = curr?.[meal];
    if (!mealState || mealState.status !== 'eating' || mealState.startMs === undefined) return;

    const durMs = Math.max(0, nowMs - mealState.startMs);
    const mealId = meal === 'lunch' ? 'meal-4' : 'meal-6';
    const mealLabel = meal === 'lunch' ? 'Lunch' : 'Dinner';

    setCheckIns((prev) => {
      const latest = prev[todayKey] ?? createEmptyDailyCheckIn(todayKey);
      return {
        ...prev,
        [todayKey]: {
          ...latest,
          [meal]: {
            ...latest[meal],
            status: 'done',
            endMs: nowMs,
          },
        },
      };
    });

    handleUpdateNutritionLog(todayKey, (prev) => ({
      ...prev,
      mealsDone: prev.mealsDone.includes(mealId) ? prev.mealsDone : [...prev.mealsDone, mealId],
    }));

    if (checkInAlerts.mealCheckOut) {
      pushNotification({
        title: `${mealLabel} Check-Out Logged`,
        body: `Finished ${mealLabel} in ${formatHM(durMs)}. Marked complete in Health → Nutrition.`,
        category: 'completion',
      });
    } else {
      showToast(`${mealLabel} Completed`, `${formatHM(durMs)} · Synced to Nutrition`);
    }
  };

  const handleUpdateMealNote = (meal: MealKind, dateKey: string, note: string) => {
    setCheckIns((prev) => {
      const curr = prev[dateKey] ?? createEmptyDailyCheckIn(dateKey);
      return {
        ...prev,
        [dateKey]: {
          ...curr,
          [meal]: { ...curr[meal], note },
        },
      };
    });
  };

  const handleEditTimelineEvent = (
    dateKey: string,
    event: CheckInTimelineEvent,
    newStartMs: number,
    newEndMs: number
  ) => {
    setCheckIns((prev) => {
      const curr = prev[dateKey];
      if (!curr) return prev;

      if (event.kind === 'study' && event.sessionId) {
        return {
          ...prev,
          [dateKey]: {
            ...curr,
            completedStudies: curr.completedStudies.map((s) =>
              s.id === event.sessionId ? { ...s, startMs: newStartMs, endMs: newEndMs } : s
            ),
          },
        };
      }
      if (event.kind === 'break' && event.sessionId && event.breakId) {
        const updateBreaks = (breaks: { id: string; startMs: number; endMs?: number }[]) =>
          breaks.map((b) =>
            b.id === event.breakId ? { ...b, startMs: newStartMs, endMs: newEndMs } : b
          );
        return {
          ...prev,
          [dateKey]: {
            ...curr,
            completedStudies: curr.completedStudies.map((s) =>
              s.id === event.sessionId ? { ...s, breaks: updateBreaks(s.breaks) } : s
            ),
            activeStudy:
              curr.activeStudy?.id === event.sessionId
                ? { ...curr.activeStudy, breaks: updateBreaks(curr.activeStudy.breaks) }
                : curr.activeStudy,
          },
        };
      }
      if (event.kind === 'lunch' || event.kind === 'dinner') {
        return {
          ...prev,
          [dateKey]: {
            ...curr,
            [event.kind]: { ...curr[event.kind], startMs: newStartMs, endMs: newEndMs },
          },
        };
      }
      return prev;
    });
  };

  const handleDeleteTimelineEvent = (dateKey: string, event: CheckInTimelineEvent) => {
    setCheckIns((prev) => {
      const curr = prev[dateKey];
      if (!curr) return prev;

      if (event.kind === 'study' && event.sessionId) {
        return {
          ...prev,
          [dateKey]: {
            ...curr,
            completedStudies: curr.completedStudies.filter((s) => s.id !== event.sessionId),
          },
        };
      }
      if (event.kind === 'break' && event.sessionId && event.breakId) {
        return {
          ...prev,
          [dateKey]: {
            ...curr,
            completedStudies: curr.completedStudies.map((s) =>
              s.id === event.sessionId
                ? { ...s, breaks: s.breaks.filter((b) => b.id !== event.breakId) }
                : s
            ),
            activeStudy:
              curr.activeStudy?.id === event.sessionId
                ? {
                    ...curr.activeStudy,
                    breaks: curr.activeStudy.breaks.filter((b) => b.id !== event.breakId),
                  }
                : curr.activeStudy,
          },
        };
      }
      if (event.kind === 'lunch' || event.kind === 'dinner') {
        return {
          ...prev,
          [dateKey]: {
            ...curr,
            [event.kind]: { status: 'pending', note: '' },
          },
        };
      }
      return prev;
    });
  };

  // Settings actions
  const handleUpdateNotificationSettings = (
    updater: (prev: NotificationSettings) => NotificationSettings
  ) => {
    setState((prev) => ({
      ...prev,
      notificationSettings: updater(prev.notificationSettings),
    }));
  };

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={(t) => handleNavigate(t)}
      onOpenCommandPalette={() => setPaletteOpen(true)}
      streakDays={state.streakDays}
      activeCodingDay={state.activeCodingDay}
      workoutWeek={state.workoutWeek}
    >
      {activeTab === 'today' && (
        <DashboardView
          state={state}
          todayCheckIn={checkIns[getTodayKey()]}
          onNavigate={handleNavigate}
          onAddWater={handleAddWater}
          onLogCommit={handleLogCommit}
          onToggleSkincareBlock={handleToggleSkincareBlock}
          onSetStomachStatus={handleSetStomachStatus}
        />
      )}

      {activeTab === 'log' && (
        <CheckInView
          activeCodingDay={state.activeCodingDay}
          checkIns={checkIns}
          onStartStudy={handleStartStudy}
          onStartBreak={handleStartBreak}
          onResumeStudy={handleResumeStudy}
          onEndStudy={handleEndStudy}
          onStartMeal={handleStartMeal}
          onFinishMeal={handleFinishMeal}
          onUpdateMealNote={handleUpdateMealNote}
          onEditTimelineEvent={handleEditTimelineEvent}
          onDeleteTimelineEvent={handleDeleteTimelineEvent}
        />
      )}

      {activeTab === 'code' && (
        <CodingTrackerView
          state={state}
          onSelectDay={(day) => setState((prev) => ({ ...prev, activeCodingDay: day }))}
          onUpdateDayProgress={handleUpdateDayProgress}
          onAddJob={handleAddJob}
          onUpdateJobStatus={handleUpdateJobStatus}
          onDeleteJob={handleDeleteJob}
          onLogCommit={handleLogCommit}
          onSendWeeklySummary={(payload) => pushNotification(payload)}
        />
      )}

      {activeTab === 'health' && (
        <HealthView
          state={state}
          activeSubTab={healthSubTab}
          onSelectSubTab={setHealthSubTab}
          onSetWorkoutWeek={(wk) => setState((prev) => ({ ...prev, workoutWeek: wk }))}
          onUpdateWorkoutLog={handleUpdateWorkoutLog}
          onUpdateNutritionLog={handleUpdateNutritionLog}
          onAddWeightEntry={handleAddWeightEntry}
          onAddWater={handleAddWater}
          onUndoWater={handleUndoWater}
          onUpdateWellnessLog={handleUpdateWellnessLog}
          onToggleNightScheduleDay={handleToggleNightScheduleDay}
          onMarkPillowcaseChanged={handleMarkPillowcaseChanged}
        />
      )}

      {activeTab === 'speak' && (
        <TalkingSkillsView
          state={state}
          onAddUpload={handleAddTalkingUpload}
          onUpdateReviewNote={handleUpdateTalkingReview}
          onDeleteUpload={handleDeleteTalkingUpload}
          onToggleDailyComplete={handleToggleTalkingComplete}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsView
          state={state}
          onUpdateNotificationSettings={handleUpdateNotificationSettings}
          onSetWaterTarget={(ml) => setState((prev) => ({ ...prev, waterTargetMl: ml }))}
          onSendTestNotification={() =>
            pushNotification({
              title: 'Vrushali OS Test Notification',
              body: 'Local browser/PWA notification engine is active.',
              category: 'test',
            })
          }
          onAppendDebugEntry={(entry) =>
            setState((prev) => ({
              ...prev,
              notificationDebugLog: [entry, ...prev.notificationDebugLog].slice(0, 30),
            }))
          }
          onImportState={(next) => setState(next)}
        />
      )}

      <CommandPalette
        isOpen={paletteOpen}
        onOpen={() => setPaletteOpen(true)}
        onClose={() => setPaletteOpen(false)}
        onNavigate={handleNavigate}
        onAddWater={handleAddWater}
        onLogCommit={handleLogCommit}
        onLogPostureReset={() => {
          const todayKey = getTodayKey();
          handleUpdateWellnessLog(todayKey, (prev) => ({
            ...prev,
            postureResetsCount: prev.postureResetsCount + 1,
          }));
          showToast('Posture Reset Logged', '2-minute desk & eye reset recorded.');
        }}
      />

      {/* In-App Toast with Solid Blue Accent & Undo */}
      {toast && (
        <div className="fixed right-4 bottom-32 lg:bottom-20 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-[#3B82F6] bg-[#141417] p-3.5 shadow-2xl transition-all duration-150">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 shrink-0 text-[#60A5FA]" />
              <span className="text-xs font-semibold text-[#F4F4F5]">{toast.title}</span>
            </div>
            <button
              onClick={() => setToast(null)}
              className="rounded p-0.5 bg-[#1E1E24] text-[#A1A1AA] hover:bg-[#27272F] hover:text-[#F4F4F5]"
              aria-label="Dismiss toast"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-1 flex items-center justify-between gap-2 pl-6">
            <p className="text-xs text-[#A1A1AA]">{toast.body}</p>
            {toast.onUndo && (
              <button
                type="button"
                onClick={() => {
                  toast.onUndo?.();
                  setToast(null);
                }}
                className="shrink-0 rounded border border-[#3B82F6] bg-[#3B82F6] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#FFFFFF] hover:bg-[#2563EB]"
              >
                Undo
              </button>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}

export default App;
