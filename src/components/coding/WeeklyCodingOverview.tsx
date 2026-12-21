import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Send } from 'lucide-react';
import type { NotificationPayload } from '../../services/notifications';
import type { DevPulseState } from '../../types';
import {
  computeSprintWeeksSummary,
  computeWeeklyActivity,
  getNextFocusTarget,
  type DayChipSummary,
} from '../../utils/codingMetrics';

interface WeeklyCodingOverviewProps {
  state: DevPulseState;
  onJumpToDay: (day: number) => void;
  onSendWeeklySummary: (payload: NotificationPayload) => Promise<void>;
}

const chipStyles: Record<DayChipSummary['status'], string> = {
  done: 'border-[#3B82F6] bg-[#3B82F6] text-[#FFFFFF] font-semibold',
  'in-progress': 'border-[#3B82F6] bg-[#1E293B] text-[#60A5FA]',
  'not-started': 'border-[#2A2A32] bg-[#1E1E24] text-[#A1A1AA] hover:bg-[#27272F] hover:text-[#F4F4F5]',
};

export const WeeklyCodingOverview: React.FC<WeeklyCodingOverviewProps> = ({
  state,
  onJumpToDay,
  onSendWeeklySummary,
}) => {
  const [showArchivedWeek1, setShowArchivedWeek1] = useState(false);
  const [sendingSummary, setSendingSummary] = useState(false);

  const weeks = computeSprintWeeksSummary(state.codingProgress);
  const activity = computeWeeklyActivity(state.codingProgress, state.codingItemTimestamps);
  const nextFocus = getNextFocusTarget(state.codingProgress);

  const activeWeekNum: 1 | 2 | 3 =
    state.activeCodingDay <= 7 ? 1 : state.activeCodingDay <= 14 ? 2 : 3;
  const activeWeek = weeks.find((w) => w.week === activeWeekNum) ?? weeks[0];

  const handleSendSummary = async () => {
    if (sendingSummary) return;
    setSendingSummary(true);
    try {
      const { learn, practice, interview, deliverables } = activeWeek.categories;
      const bodyLines = [
        `${activeWeek.label} (${activeWeek.subtitle}): ${activeWeek.pct}% (${activeWeek.doneItems}/${activeWeek.totalItems} items)`,
        `Days Completed: ${activeWeek.daysFinished}/${activeWeek.totalDays} in week · ${activity.sprintDaysFinished}/${activity.totalSprintDays} sprint days total`,
        `Learn ${learn.done}/${learn.total} | Practice ${practice.done}/${practice.total} | Interview ${interview.done}/${interview.total} | Deliverables ${deliverables.done}/${deliverables.total}`,
        `Next Focus: Day ${nextFocus.day} — ${nextFocus.title} (${nextFocus.nextTopic})`,
      ];

      await onSendWeeklySummary({
        title: `Weekly Coding Summary — ${activeWeek.label}`,
        body: bodyLines.join('\n'),
        category: 'completion',
        fields: [
          {
            name: 'Week Completion',
            value: `\`${activeWeek.pct}% · ${activeWeek.doneItems}/${activeWeek.totalItems} items\``,
            inline: true,
          },
          {
            name: 'Days Fully Completed',
            value: `\`${activeWeek.daysFinished}/${activeWeek.totalDays} (${activity.sprintDaysFinished}/16 sprint)\``,
            inline: true,
          },
          {
            name: 'Category Breakdown',
            value: `\`Learn ${learn.done}/${learn.total} · Practice ${practice.done}/${practice.total} · Interview ${interview.done}/${interview.total} · Deliverables ${deliverables.done}/${deliverables.total}\``,
            inline: false,
          },
          {
            name: 'Next Focus',
            value: `\`Day ${nextFocus.day}: ${nextFocus.title} — ${nextFocus.nextTopic}\``,
            inline: false,
          },
        ],
      });
    } finally {
      setSendingSummary(false);
    }
  };

  return (
    <section
      aria-label="Weekly Coding Overview"
      className="rounded-2xl border border-[#242429] bg-[#141417] p-5 space-y-4"
    >
      {/* Section Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold tracking-tight text-[#F4F4F5] sm:text-base">
              Weekly Coding Overview
            </h2>
            <span className="rounded border border-[#3B82F6] bg-[#1E293B] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#60A5FA]">
              {activeWeek.label} · {activeWeek.pct}%
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#A1A1AA]">
            Live sprint breakdown across Weeks 1–3 and Mon–Sun completion pace
          </p>
        </div>

        <button
          type="button"
          onClick={handleSendSummary}
          disabled={sendingSummary}
          className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#3B82F6] px-3.5 py-1.5 font-mono text-[11px] font-semibold text-[#FFFFFF] transition-colors duration-150 hover:bg-[#2563EB] disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{sendingSummary ? 'Sending...' : 'Send Weekly Coding Summary'}</span>
        </button>
      </div>

      {/* 1. Weekly Breakdown Cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {weeks.map((week) => {
          const isActiveWeek = week.week === activeWeekNum;
          const subCategories = [
            { label: 'Learn', stat: week.categories.learn },
            { label: 'Practice', stat: week.categories.practice },
            { label: 'Interview Prep', stat: week.categories.interview },
            { label: 'Deliverables', stat: week.categories.deliverables },
            { label: 'Notes Written', stat: week.categories.notes },
          ];
          const filledSegs = Math.round((week.pct / 100) * 10);

          return (
            <div
              key={week.week}
              className={`flex flex-col justify-between rounded-2xl border bg-[#0B0B0D] p-4 transition-colors duration-150 ${
                isActiveWeek ? 'border-[#3B82F6]' : 'border-[#242429]'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#60A5FA]">
                        {week.label}
                      </span>
                      <span className="text-[11px] text-[#71717A]">·</span>
                      <span className="text-xs font-medium text-[#F4F4F5]">{week.subtitle}</span>
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] text-[#A1A1AA]">
                      {week.rangeLabel}
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-[#A1A1AA]">
                    {week.daysFinished}/{week.totalDays}d
                  </span>
                </div>

                {/* Overall Segmented Dot Completion Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="font-semibold text-[#60A5FA]">{week.pct}%</span>
                    <span className="text-[#A1A1AA]">
                      {week.doneItems} / {week.totalItems} items done
                    </span>
                  </div>
                  <div className="grid grid-cols-10 gap-1">
                    {Array.from({ length: 10 }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-2 rounded-sm ${
                          idx < filledSegs ? 'bg-[#3B82F6]' : 'bg-[#1E1E24]'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Sub-category Breakdown */}
                <div className="space-y-1.5 border-t border-[#242429] pt-2.5">
                  {subCategories.map((cat) => {
                    const catPct =
                      cat.stat.total > 0 ? Math.round((cat.stat.done / cat.stat.total) * 100) : 0;
                    return (
                      <div key={cat.label} className="grid grid-cols-[1fr_56px_auto] items-center gap-2">
                        <span className="truncate text-[11px] text-[#A1A1AA]">{cat.label}</span>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1E1E24]">
                          <div
                            className="h-full rounded-full bg-[#60A5FA] transition-all duration-150"
                            style={{ width: `${catPct}%` }}
                          />
                        </div>
                        <span className="w-10 text-right font-mono text-[10px] text-[#A1A1AA]">
                          {cat.stat.done}/{cat.stat.total}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Day Status Dots */}
              <div className="mt-3 border-t border-[#242429] pt-2.5 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {week.dayChips.map((chip) => {
                    const isSelected = chip.day === state.activeCodingDay;
                    return (
                      <button
                        key={chip.day}
                        type="button"
                        onClick={() => onJumpToDay(chip.day)}
                        title={`Day ${chip.day}: ${chip.title} (${chip.completedItems}/${chip.totalItems})`}
                        className={`inline-flex h-6 min-w-[30px] items-center justify-center rounded border px-1.5 font-mono text-[10px] transition-colors duration-150 ${
                          chipStyles[chip.status]
                        } ${isSelected ? 'ring-1 ring-[#F4F4F5] ring-offset-1 ring-offset-[#0B0B0D]' : ''}`}
                      >
                        D{chip.day}
                      </button>
                    );
                  })}
                </div>

                {week.archivedDays.length > 0 && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowArchivedWeek1((v) => !v)}
                      className="flex items-center gap-1 rounded bg-[#1E1E24] px-2 py-1 font-mono text-[10px] text-[#A1A1AA] hover:bg-[#27272F] hover:text-[#F4F4F5]"
                    >
                      {showArchivedWeek1 ? (
                        <ChevronDown className="h-3 w-3" />
                      ) : (
                        <ChevronRight className="h-3 w-3" />
                      )}
                      <span>Days 1–5 Archived ({week.archivedDays.filter((d) => d.status === 'done').length}/5)</span>
                    </button>
                    {showArchivedWeek1 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {week.archivedDays.map((chip) => (
                          <button
                            key={chip.day}
                            type="button"
                            onClick={() => onJumpToDay(chip.day)}
                            title={`Day ${chip.day}: ${chip.title}`}
                            className={`inline-flex h-5 min-w-[26px] items-center justify-center rounded border px-1 font-mono text-[10px] ${
                              chipStyles[chip.status]
                            }`}
                          >
                            D{chip.day}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 2. Compact 7-Day Dotted Column Bar Chart (Mon-Sun) */}
      <div className="rounded-2xl border border-[#242429] bg-[#0B0B0D] p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#F4F4F5]">
              7-Day Activity (Mon–Sun)
            </div>
            <p className="font-mono text-[11px] text-[#A1A1AA]">
              This Week: <span className="text-[#60A5FA]">{activity.totalThisWeek}</span> items completed ·{' '}
              <span className="text-[#F4F4F5]">{activity.sprintDaysFinished}/{activity.totalSprintDays}</span> sprint days finished ·{' '}
              <span className="text-[#60A5FA]">{activity.pacePerDay} items/day</span>
            </p>
          </div>

          <div className="grid grid-cols-7 items-end gap-2 sm:w-80">
            {activity.days.map((d) => {
              const dots = d.count > 0 ? Math.max(1, Math.min(5, Math.ceil((d.count / activity.maxDayCount) * 5))) : 0;
              return (
                <div
                  key={d.dateKey}
                  className="flex flex-col items-center gap-1"
                  title={`${d.label} (${d.dateKey}): ${d.count} item${d.count === 1 ? '' : 's'} completed`}
                >
                  <span className="font-mono text-[10px] text-[#A1A1AA]">
                    {d.count > 0 ? d.count : '·'}
                  </span>
                  <div className="flex flex-col-reverse gap-1 rounded border border-[#242429] bg-[#141417] p-1 w-full items-center">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-1.5 w-full rounded-sm ${
                          idx < dots ? 'bg-[#3B82F6]' : 'bg-[#1E1E24]'
                        }`}
                      />
                    ))}
                  </div>
                  <span
                    className={`font-mono text-[10px] ${
                      d.isToday ? 'font-semibold text-[#60A5FA]' : 'text-[#71717A]'
                    }`}
                  >
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
