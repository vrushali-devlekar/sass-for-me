import { useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';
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
import { dispatchNotification } from './services/notifications';
import { createEmptyDayProgress, loadState, saveState } from './storage/repository';
import type {
  DayProgress,
  DevPulseState,
  JobApplication,
  JobStatus,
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
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [healthSubTab, setHealthSubTab] = useState<HealthSubTab>('workout');
  const [paletteOpen, setPaletteOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const showToast = (title: string, body: string, onUndo?: () => void) => {
    const id = Date.now();
    setToast({ id, title, body, onUndo });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 4500);
  };

  const pushNotification = async (
    payload: {
      title: string;
      body: string;
      category: 'reminder' | 'completion' | 'test';
    },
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

    setState((prev) => ({
      ...prev,
      codingProgress: {
        ...prev.codingProgress,
        [day]: nextDay,
      },
    }));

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
          onNavigate={handleNavigate}
          onAddWater={handleAddWater}
          onLogCommit={handleLogCommit}
          onToggleSkincareBlock={handleToggleSkincareBlock}
          onSetStomachStatus={handleSetStomachStatus}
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

      {/* In-App Toast with Cyber-Lime Accent & Undo */}
      {toast && (
        <div className="fixed right-4 bottom-32 lg:bottom-20 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-[#F5C563]/40 bg-[#131316] p-3.5 shadow-2xl transition-all duration-150">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 shrink-0 text-[#F5C563]" />
              <span className="text-xs font-semibold text-[#F5F5F7]">{toast.title}</span>
            </div>
            <button
              onClick={() => setToast(null)}
              className="text-[#8E8E98] hover:text-[#F5F5F7]"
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
                className="shrink-0 rounded border border-[#F5C563]/40 bg-[#F5C563]/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#FAF3D3] hover:bg-[#F5C563]/20"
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
