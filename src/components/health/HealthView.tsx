import React from 'react';
import type { HealthSubTab } from '../../data/routine';
import type {
  DevPulseState,
  NutritionDailyLog,
  WellnessDailyLog,
  WorkoutDailyLog,
} from '../../types';
import { WaterTrackerView } from '../water/WaterTrackerView';
import { SkincarePostureView } from '../wellness/SkincarePostureView';
import { WorkoutView } from '../workout/WorkoutView';

interface HealthViewProps {
  state: DevPulseState;
  activeSubTab: HealthSubTab;
  onSelectSubTab: (sub: HealthSubTab) => void;
  onSetWorkoutWeek: (week: number) => void;
  onUpdateWorkoutLog: (dateKey: string, updater: (prev: WorkoutDailyLog) => WorkoutDailyLog) => void;
  onUpdateNutritionLog: (
    dateKey: string,
    updater: (prev: NutritionDailyLog) => NutritionDailyLog
  ) => void;
  onAddWeightEntry: (weightKg: number, note?: string) => void;
  onAddWater: (amountMl: number) => void;
  onUndoWater: () => void;
  onUpdateWellnessLog: (
    dateKey: string,
    updater: (prev: WellnessDailyLog) => WellnessDailyLog
  ) => void;
  onToggleNightScheduleDay: (dayIndex: number) => void;
  onMarkPillowcaseChanged: () => void;
}

export const HealthView: React.FC<HealthViewProps> = ({
  state,
  activeSubTab,
  onSelectSubTab,
  onSetWorkoutWeek,
  onUpdateWorkoutLog,
  onUpdateNutritionLog,
  onAddWeightEntry,
  onAddWater,
  onUndoWater,
  onUpdateWellnessLog,
  onToggleNightScheduleDay,
  onMarkPillowcaseChanged,
}) => {
  return (
    <div className="space-y-5">
      {/* Segmented Health Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F7] sm:text-2xl">
            Health & Daily Care
          </h1>
          <p className="mt-1 text-xs text-[#8E8E98]">
            12-Week Strength, 09:00–01:00 Nutrition & Hydration, and Oily-Skin / Posture / Gut Care
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[#242429] bg-[#141417] p-1">
          {(
            [
              { id: 'workout', label: 'Workout' },
              { id: 'nutrition', label: 'Nutrition' },
              { id: 'wellness', label: 'Skin & Posture' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectSubTab(tab.id)}
              className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 ${
                activeSubTab === tab.id
                  ? 'bg-[#F4F4F5] text-[#0B0B0D]'
                  : 'bg-[#141417] text-[#A1A1AA] hover:bg-[#1E1E24] hover:text-[#F4F4F5]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeSubTab === 'workout' && (
        <WorkoutView
          state={state}
          forcedSubTab="training"
          hideHeader
          onSetWorkoutWeek={onSetWorkoutWeek}
          onUpdateWorkoutLog={onUpdateWorkoutLog}
          onUpdateNutritionLog={onUpdateNutritionLog}
          onAddWeightEntry={onAddWeightEntry}
        />
      )}

      {activeSubTab === 'nutrition' && (
        <div className="space-y-6">
          <WorkoutView
            state={state}
            forcedSubTab="nutrition"
            hideHeader
            onSetWorkoutWeek={onSetWorkoutWeek}
            onUpdateWorkoutLog={onUpdateWorkoutLog}
            onUpdateNutritionLog={onUpdateNutritionLog}
            onAddWeightEntry={onAddWeightEntry}
          />
          <WaterTrackerView state={state} onAddWater={onAddWater} onUndoWater={onUndoWater} />
        </div>
      )}

      {activeSubTab === 'wellness' && (
        <SkincarePostureView
          state={state}
          onUpdateWellnessLog={onUpdateWellnessLog}
          onToggleNightScheduleDay={onToggleNightScheduleDay}
          onMarkPillowcaseChanged={onMarkPillowcaseChanged}
        />
      )}
    </div>
  );
};
