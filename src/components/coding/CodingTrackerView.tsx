import React, { useRef, useState } from 'react';
import {
  Archive,
  Briefcase,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  CURRICULUM_21_DAYS,
  DAILY_CODING_SCHEDULE,
  NIGHTLY_REVISION_PROMPTS,
} from '../../data/curriculum';
import { createEmptyDayProgress } from '../../storage/repository';
import type { NotificationPayload } from '../../services/notifications';
import type {
  DayProgress,
  DevPulseState,
  JobApplication,
  JobPlatform,
  JobStatus,
} from '../../types';
import { getTodayKey } from '../../utils/date';
import { GitCommitsView } from '../commits/GitCommitsView';
import { Badge, Card, ProgressBar, SectionHeader } from '../ui/Primitives';
import { WeeklyCodingOverview } from './WeeklyCodingOverview';

interface CodingTrackerViewProps {
  state: DevPulseState;
  onSelectDay: (day: number) => void;
  onUpdateDayProgress: (day: number, updater: (prev: DayProgress) => DayProgress) => void;
  onAddJob: (job: Omit<JobApplication, 'id'>) => void;
  onUpdateJobStatus: (id: string, status: JobStatus) => void;
  onDeleteJob: (id: string) => void;
  onLogCommit: (payload: { message: string; repo: string; branch: string; url?: string }) => void;
  onSendWeeklySummary: (payload: NotificationPayload) => Promise<void>;
}

const PLATFORMS: JobPlatform[] = [
  'LinkedIn',
  'Wellfound',
  'Cutshort',
  'Instahyre',
  'Indeed',
  'Naukri',
];

const JOB_STATUSES: JobStatus[] = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'];

export const CodingTrackerView: React.FC<CodingTrackerViewProps> = ({
  state,
  onSelectDay,
  onUpdateDayProgress,
  onAddJob,
  onUpdateJobStatus,
  onDeleteJob,
  onLogCommit,
  onSendWeeklySummary,
}) => {
  const [subTab, setSubTab] = useState<'curriculum' | 'jobs' | 'commits'>('curriculum');
  const [notesDrawerOpen, setNotesDrawerOpen] = useState<boolean>(false);
  const [notesTab, setNotesTab] = useState<'concept' | 'interview' | 'mistake'>('concept');
  const [showArchivedDays, setShowArchivedDays] = useState<boolean>(false);
  const [manualOverrides, setManualOverrides] = useState<Record<string, boolean>>({});
  const dayChecklistRef = useRef<HTMLDivElement>(null);

  const handleJumpToDay = (day: number) => {
    onSelectDay(day);
    window.requestAnimationFrame(() => {
      dayChecklistRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  // Job form state
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('Junior Full Stack Developer (MERN)');
  const [platform, setPlatform] = useState<JobPlatform>('Wellfound');
  const [remote, setRemote] = useState(true);
  const [jobUrl, setJobUrl] = useState('');
  const [jobViewMode, setJobViewMode] = useState<'table' | 'kanban'>('table');

  const selectedDay =
    CURRICULUM_21_DAYS.find((d) => d.day === state.activeCodingDay) ?? CURRICULUM_21_DAYS[5];
  const progress = state.codingProgress[selectedDay.day] ?? createEmptyDayProgress();

  const toggleArrayItem = (arr: string[], item: string) =>
    arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];

  const togglePromptIndex = (arr: number[], idx: number) =>
    arr.includes(idx) ? arr.filter((x) => x !== idx) : [...arr, idx];

  const totalItems =
    selectedDay.topics.length +
    selectedDay.practiceItems.length +
    selectedDay.interviewQuestions.length +
    1;
  const completedItems =
    progress.completedTopics.length +
    progress.completedPractice.length +
    progress.completedQuestions.length +
    (progress.deliverableDone ? 1 : 0);
  const dayPct = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

  // Active sprint: Day 6 -> Day 21 (16 days)
  const sprintDays = CURRICULUM_21_DAYS.filter((d) => d.day >= 6);
  const sprintCompletedCount = sprintDays.filter(
    (d) => state.codingProgress[d.day]?.completed
  ).length;
  const sprintPct = Math.round((sprintCompletedCount / sprintDays.length) * 100);
  const archivedDays = CURRICULUM_21_DAYS.filter((d) => d.day <= 5);

  // Smart Auto-Collapse: collapse sections automatically when 100% complete unless manually overridden
  const topicsAllDone = progress.completedTopics.length === selectedDay.topics.length;
  const practiceAllDone = progress.completedPractice.length === selectedDay.practiceItems.length;
  const questionsAllDone =
    progress.completedQuestions.length === selectedDay.interviewQuestions.length;

  const isExpanded = (key: string, allDone: boolean) =>
    manualOverrides[`${selectedDay.day}:${key}`] ?? !allDone;

  const toggleSection = (key: string, currentExpanded: boolean) =>
    setManualOverrides((prev) => ({
      ...prev,
      [`${selectedDay.day}:${key}`]: !currentExpanded,
    }));

  const handleAddJobSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !role.trim()) return;
    onAddJob({
      company: company.trim(),
      role: role.trim(),
      platform,
      remote,
      status: 'Applied',
      appliedDate: getTodayKey(),
      url: jobUrl.trim() || undefined,
    });
    setCompany('');
    setJobUrl('');
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F7] sm:text-2xl">
            Code & Job Prep
          </h1>
          <p className="mt-1 text-xs text-[#8E8E98]">
            Sprint Day 6 → Day 21 ({sprintCompletedCount}/16 days completed • {sprintPct}%)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Current Day Switcher */}
          <div className="inline-flex items-center gap-1 rounded-lg border border-[#242429] bg-[#141417] p-1">
            <button
              type="button"
              onClick={() => onSelectDay(Math.max(6, state.activeCodingDay - 1))}
              disabled={state.activeCodingDay <= 6}
              className="flex h-8 w-8 items-center justify-center rounded text-[#A1A1AA] hover:bg-[#1E1E24] hover:text-[#F5F5F7] disabled:opacity-30"
              aria-label="Previous sprint day"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <select
              value={Math.max(6, state.activeCodingDay)}
              onChange={(e) => onSelectDay(Number(e.target.value))}
              aria-label="Current Day switcher"
              className="rounded bg-[#0B0B0D] px-2 py-1.5 font-mono text-xs text-[#F4F4F5] focus:outline-none"
            >
              {sprintDays.map((d) => (
                <option key={d.day} value={d.day}>
                  Day {d.day}: {d.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onSelectDay(Math.min(21, state.activeCodingDay + 1))}
              disabled={state.activeCodingDay >= 21}
              className="flex h-8 w-8 items-center justify-center rounded text-[#A1A1AA] hover:bg-[#1E1E24] hover:text-[#F5F5F7] disabled:opacity-30"
              aria-label="Next sprint day"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setNotesDrawerOpen(true)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#2A2A32] bg-[#1E1E24] px-3 py-1.5 text-xs font-semibold text-[#F4F4F5] hover:bg-[#27272F] transition-colors duration-150"
          >
            <FileText className="h-3.5 w-3.5 text-[#60A5FA]" />
            Notes Drawer
          </button>

          <div className="inline-flex rounded-lg border border-[#242429] bg-[#141417] p-1">
            {(
              [
                { id: 'curriculum', label: 'Sprint' },
                { id: 'jobs', label: `Jobs (${state.jobs.length})` },
                { id: 'commits', label: 'Git' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setSubTab(t.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
                  subTab === t.id
                    ? 'bg-[#F4F4F5] text-[#0B0B0D]'
                    : 'bg-[#141417] text-[#A1A1AA] hover:bg-[#1E1E24] hover:text-[#F4F4F5]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {subTab === 'curriculum' && (
        <div className="space-y-5">
          <WeeklyCodingOverview
            state={state}
            onJumpToDay={handleJumpToDay}
            onSendWeeklySummary={onSendWeeklySummary}
          />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Sprint Selector + Collapsed Archived Days 1-5 */}
          <div className="space-y-4 lg:col-span-4">
            <Card className="p-3 sm:p-4">
              <button
                type="button"
                onClick={() => setShowArchivedDays((v) => !v)}
                className="flex min-h-[36px] w-full items-center justify-between text-left"
              >
                <span className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#8E8E98]">
                  <Archive className="h-3.5 w-3.5 text-[#60A5FA]" />
                  Archived (Days 1–5)
                </span>
                {showArchivedDays ? (
                  <ChevronDown className="h-4 w-4 text-[#8E8E98]" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-[#8E8E98]" />
                )}
              </button>
              {showArchivedDays && (
                <div className="mt-2.5 space-y-1.5">
                  {archivedDays.map((dayObj) => {
                    const isDone = state.codingProgress[dayObj.day]?.completed ?? true;
                    return (
                      <button
                        key={dayObj.day}
                        type="button"
                        onClick={() => onSelectDay(dayObj.day)}
                        className="flex w-full items-center justify-between rounded-lg border border-[#242429] bg-[#0B0B0D] px-2.5 py-2 text-left text-xs text-[#8E8E98] hover:border-[#2E2E36]"
                      >
                        <span>
                          <span className="font-mono mr-1.5">D0{dayObj.day}</span>
                          {dayObj.title}
                        </span>
                        {isDone && <Check className="h-3 w-3 text-[#60A5FA]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </Card>

            {[1, 2, 3].map((weekNum) => {
              const weekDays = CURRICULUM_21_DAYS.filter(
                (d) => d.week === weekNum && d.day >= 6
              );
              if (weekDays.length === 0) return null;
              return (
                <Card key={weekNum} className="p-3 sm:p-4">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#60A5FA]">
                      Week {weekNum}
                    </span>
                    <span className="text-[11px] text-[#8E8E98]">{weekDays[0]?.weekTitle}</span>
                  </div>
                  <div className="space-y-1.5">
                    {weekDays.map((dayObj) => {
                      const isActive = dayObj.day === state.activeCodingDay;
                      const isDone = state.codingProgress[dayObj.day]?.completed ?? false;
                      return (
                        <div
                          key={dayObj.day}
                          className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 transition-colors duration-150 ${
                            isActive
                              ? 'border-[#3B82F6] bg-[#2B2B36]'
                              : 'border-[#242429] bg-[#0B0B0D] hover:bg-[#1E1E24]'
                          }`}
                        >
                          <button
                            type="button"
                            aria-label={`Mark Day ${dayObj.day} complete`}
                            onClick={() =>
                              onUpdateDayProgress(dayObj.day, (prev) => ({
                                ...prev,
                                completed: !prev.completed,
                              }))
                            }
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                              isDone
                                ? 'border-[#3B82F6] bg-[#3B82F6] text-[#FFFFFF]'
                                : 'border-[#3F3F46] bg-[#1E1E24] hover:border-[#60A5FA]'
                            }`}
                          >
                            {isDone && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectDay(dayObj.day)}
                            className="flex flex-1 items-center justify-between text-left"
                          >
                            <span
                              className={`text-xs font-medium ${
                                isActive ? 'text-[#F4F4F5]' : 'text-[#F5F5F7]'
                              }`}
                            >
                              <span className="font-mono text-[#8E8E98] mr-1.5">
                                D{String(dayObj.day).padStart(2, '0')}
                              </span>
                              {dayObj.title}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Right: Active Day Workspace */}
          <div ref={dayChecklistRef} className="space-y-4 lg:col-span-8 scroll-mt-4">
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="lime">Day {selectedDay.day} of 21</Badge>
                    <Badge variant="zinc">Week {selectedDay.week}</Badge>
                  </div>
                  <h2 className="mt-2 text-lg font-semibold text-[#F5F5F7]">
                    {selectedDay.title}
                  </h2>
                  <p className="mt-1 text-xs text-[#8E8E98]">{selectedDay.summary}</p>
                </div>
                <button
                  onClick={() =>
                    onUpdateDayProgress(selectedDay.day, (prev) => ({
                      ...prev,
                      completed: !prev.completed,
                    }))
                  }
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors duration-150 ${
                    progress.completed
                      ? 'bg-[#F4F4F5] text-[#0B0B0C]'
                      : 'border border-[#242429] bg-[#1E1E24] text-[#F5F5F7] hover:border-[#3B82F6]'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  {progress.completed ? 'Day Completed' : 'Mark Day Complete'}
                </button>
              </div>
              <div className="mt-4 space-y-1.5">
                <div className="flex justify-between font-mono text-xs">
                  <span className="text-[#8E8E98]">Checklist Completion</span>
                  <span className="text-[#F4F4F5]">{dayPct}%</span>
                </div>
                <ProgressBar value={dayPct} />
              </div>
            </Card>

            {/* Coding Schedule Blocks */}
            <Card>
              <SectionHeader
                title="Today’s Coding Blocks"
                subtitle="Synced to your 02:00 PM – 12:30 AM routine"
                right={
                  <Badge variant="zinc">
                    <Clock className="h-3 w-3" />
                    {progress.scheduleBlocksDone.length}/{DAILY_CODING_SCHEDULE.length}
                  </Badge>
                }
              />
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {DAILY_CODING_SCHEDULE.map((block) => {
                  const checked = progress.scheduleBlocksDone.includes(block.id);
                  return (
                    <button
                      key={block.id}
                      type="button"
                      onClick={() =>
                        onUpdateDayProgress(selectedDay.day, (prev) => ({
                          ...prev,
                          scheduleBlocksDone: toggleArrayItem(prev.scheduleBlocksDone, block.id),
                        }))
                      }
                      className={`flex min-h-[44px] items-start gap-2.5 rounded-lg border p-3 text-left transition-colors duration-150 ${
                        checked
                          ? 'border-[#3B82F6] bg-[#2B2B36]'
                          : 'border-[#2A2A32] bg-[#1E1E24] hover:bg-[#27272F]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          checked
                            ? 'border-[#3B82F6] bg-[#F4F4F5] text-[#0B0B0C]'
                            : 'border-[#3F3F46]'
                        }`}
                      >
                        {checked && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <div>
                        <div className="font-mono text-[11px] text-[#60A5FA]">{block.timeRange}</div>
                        <div className={`text-xs font-medium ${checked ? 'text-[#8E8E98] line-through' : 'text-[#F5F5F7]'}`}>
                          {block.title}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </Card>

            {/* Smart Auto-Collapsing Topics, Practice, Interview Qs & Deliverable */}
            <Card className="space-y-4">
              {/* Topics */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleSection('topics', isExpanded('topics', topicsAllDone))}
                  className="flex min-h-[36px] w-full items-center justify-between text-left"
                >
                  <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F7]">
                    {isExpanded('topics', topicsAllDone) ? (
                      <ChevronDown className="h-4 w-4 text-[#60A5FA]" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-[#8E8E98]" />
                    )}
                    Core Topics ({progress.completedTopics.length}/{selectedDay.topics.length})
                  </span>
                  {topicsAllDone && (
                    <span className="font-mono text-[11px] text-[#60A5FA]">All done · auto-collapsed</span>
                  )}
                </button>
                {isExpanded('topics', topicsAllDone) && (
                  <div className="mt-2 space-y-1.5 pl-1">
                    {selectedDay.topics.map((topic) => {
                      const done = progress.completedTopics.includes(topic);
                      return (
                        <label
                          key={topic}
                          className="flex min-h-[38px] cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-[#1E1E24]"
                        >
                          <input
                            type="checkbox"
                            checked={done}
                            onChange={() =>
                              onUpdateDayProgress(selectedDay.day, (prev) => ({
                                ...prev,
                                completedTopics: toggleArrayItem(prev.completedTopics, topic),
                              }))
                            }
                            className="h-4 w-4 accent-[#3B82F6]"
                          />
                          <span className={`text-xs ${done ? 'text-[#8E8E98] line-through' : 'text-[#F5F5F7]'}`}>
                            {topic}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="border-t border-[#242429]" />

              {/* Practice Items */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleSection('practice', isExpanded('practice', practiceAllDone))}
                  className="flex min-h-[36px] w-full items-center justify-between text-left"
                >
                  <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F7]">
                    {isExpanded('practice', practiceAllDone) ? (
                      <ChevronDown className="h-4 w-4 text-[#60A5FA]" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-[#8E8E98]" />
                    )}
                    Coding Practice ({progress.completedPractice.length}/{selectedDay.practiceItems.length})
                  </span>
                  {practiceAllDone && (
                    <span className="font-mono text-[11px] text-[#60A5FA]">All done · auto-collapsed</span>
                  )}
                </button>
                {isExpanded('practice', practiceAllDone) && (
                  <div className="mt-2 space-y-1.5 pl-1">
                    {selectedDay.practiceItems.map((item) => {
                      const done = progress.completedPractice.includes(item);
                      return (
                        <label
                          key={item}
                          className="flex min-h-[38px] cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-[#1E1E24]"
                        >
                          <input
                            type="checkbox"
                            checked={done}
                            onChange={() =>
                              onUpdateDayProgress(selectedDay.day, (prev) => ({
                                ...prev,
                                completedPractice: toggleArrayItem(prev.completedPractice, item),
                              }))
                            }
                            className="h-4 w-4 accent-[#3B82F6]"
                          />
                          <span className={`text-xs ${done ? 'text-[#8E8E98] line-through' : 'text-[#F5F5F7]'}`}>
                            {item}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="border-t border-[#242429]" />

              {/* Interview Questions */}
              <div>
                <button
                  type="button"
                  onClick={() =>
                    toggleSection('questions', isExpanded('questions', questionsAllDone))
                  }
                  className="flex min-h-[36px] w-full items-center justify-between text-left"
                >
                  <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#F5F5F7]">
                    {isExpanded('questions', questionsAllDone) ? (
                      <ChevronDown className="h-4 w-4 text-[#60A5FA]" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-[#8E8E98]" />
                    )}
                    Interview Prep ({progress.completedQuestions.length}/{selectedDay.interviewQuestions.length})
                  </span>
                  {questionsAllDone && (
                    <span className="font-mono text-[11px] text-[#60A5FA]">All done · auto-collapsed</span>
                  )}
                </button>
                {isExpanded('questions', questionsAllDone) && (
                  <div className="mt-2 space-y-1.5 pl-1">
                    {selectedDay.interviewQuestions.map((q) => {
                      const done = progress.completedQuestions.includes(q);
                      return (
                        <label
                          key={q}
                          className="flex min-h-[38px] cursor-pointer items-start gap-2.5 rounded-md px-2 py-1.5 hover:bg-[#1E1E24]"
                        >
                          <input
                            type="checkbox"
                            checked={done}
                            onChange={() =>
                              onUpdateDayProgress(selectedDay.day, (prev) => ({
                                ...prev,
                                completedQuestions: toggleArrayItem(prev.completedQuestions, q),
                              }))
                            }
                            className="mt-0.5 h-4 w-4 accent-[#3B82F6]"
                          />
                          <span className={`text-xs ${done ? 'text-[#8E8E98] line-through' : 'text-[#F5F5F7]'}`}>
                            {q}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="border-t border-[#242429]" />

              {/* Daily Deliverable */}
              <div className="rounded-lg border border-[#242429] bg-[#0B0B0D] p-3">
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={progress.deliverableDone}
                    onChange={() =>
                      onUpdateDayProgress(selectedDay.day, (prev) => ({
                        ...prev,
                        deliverableDone: !prev.deliverableDone,
                      }))
                    }
                    className="h-4 w-4 accent-[#3B82F6]"
                  />
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#60A5FA]">
                      Day {selectedDay.day} Deliverable
                    </div>
                    <div className="text-xs font-medium text-[#F5F5F7]">
                      {selectedDay.deliverable}
                    </div>
                  </div>
                </label>
              </div>
            </Card>
          </div>
          </div>
        </div>
      )}

      {subTab === 'jobs' && (
        <div className="space-y-5">
          <Card>
            <SectionHeader
              title="Add Target Application"
              subtitle="Track Junior Full Stack, MERN, React, Node & Remote roles"
              right={
                <div className="inline-flex rounded-lg border border-[#242429] bg-[#0B0B0D] p-0.5">
                  <button
                    type="button"
                    onClick={() => setJobViewMode('table')}
                    className={`rounded px-2.5 py-1 text-[11px] font-medium ${
                      jobViewMode === 'table' ? 'bg-[#232329] text-[#F5F5F7]' : 'text-[#8E8E98]'
                    }`}
                  >
                    Table
                  </button>
                  <button
                    type="button"
                    onClick={() => setJobViewMode('kanban')}
                    className={`rounded px-2.5 py-1 text-[11px] font-medium ${
                      jobViewMode === 'kanban' ? 'bg-[#232329] text-[#F5F5F7]' : 'text-[#8E8E98]'
                    }`}
                  >
                    Kanban
                  </button>
                </div>
              }
            />
            <form onSubmit={handleAddJobSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company name"
                className="min-h-[42px] rounded-lg border border-[#242429] bg-[#0B0B0D] px-3 text-xs text-[#F5F5F7] placeholder-[#8E8E98] focus:border-[#3B82F6] focus:outline-none"
                required
              />
              <input
                type="text"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                placeholder="Role title"
                className="min-h-[42px] rounded-lg border border-[#242429] bg-[#0B0B0D] px-3 text-xs text-[#F5F5F7] placeholder-[#8E8E98] focus:border-[#3B82F6] focus:outline-none lg:col-span-2"
                required
              />
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as JobPlatform)}
                className="min-h-[42px] rounded-lg border border-[#242429] bg-[#0B0B0D] px-3 text-xs text-[#F5F5F7] focus:border-[#3B82F6] focus:outline-none"
              >
                {PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <input
                type="url"
                value={jobUrl}
                onChange={(e) => setJobUrl(e.target.value)}
                placeholder="Job URL (optional)"
                className="min-h-[42px] rounded-lg border border-[#242429] bg-[#0B0B0D] px-3 text-xs text-[#F5F5F7] placeholder-[#8E8E98] focus:border-[#3B82F6] focus:outline-none"
              />
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                  <input
                    type="checkbox"
                    checked={remote}
                    onChange={(e) => setRemote(e.target.checked)}
                    className="h-4 w-4 accent-[#3B82F6]"
                  />
                  Remote
                </label>
                <button
                  type="submit"
                  className="ml-auto inline-flex min-h-[42px] items-center gap-1 rounded-lg bg-[#3B82F6] px-3.5 text-xs font-semibold text-[#0B0B0C] hover:bg-[#2563EB]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </button>
              </div>
            </form>
          </Card>

          {jobViewMode === 'table' ? (
            <Card className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#242429] font-mono text-[11px] text-[#8E8E98]">
                    <th className="pb-3 pr-4">COMPANY</th>
                    <th className="pb-3 pr-4">ROLE</th>
                    <th className="pb-3 pr-4">PLATFORM</th>
                    <th className="pb-3 pr-4">STATUS</th>
                    <th className="pb-3 pr-4">DATE</th>
                    <th className="pb-3 text-right">ACTIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#232329]">
                  {state.jobs.map((job) => (
                    <tr key={job.id} className="hover:bg-[#1E1E24]">
                      <td className="py-3 pr-4 font-medium text-[#F5F5F7]">
                        <div className="flex items-center gap-1.5">
                          <Briefcase className="h-3.5 w-3.5 text-[#60A5FA]" />
                          {job.company}
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-[#A1A1AA]">
                        {job.role}
                        {job.remote && (
                          <span className="ml-2 rounded border border-[#242429] bg-[#0B0B0D] px-1.5 py-0.5 font-mono text-[10px] text-[#F4F4F5]">
                            REMOTE
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-4 font-mono text-[11px] text-[#A1A1AA]">
                        {job.platform}
                      </td>
                      <td className="py-3 pr-4">
                        <select
                          value={job.status}
                          onChange={(e) =>
                            onUpdateJobStatus(job.id, e.target.value as JobStatus)
                          }
                          className="rounded border border-[#242429] bg-[#0B0B0D] px-2 py-1 font-mono text-[11px] text-[#F5F5F7]"
                        >
                          {JOB_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 pr-4 font-mono text-[11px] text-[#8E8E98]">
                        {job.appliedDate}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {job.url && (
                            <a
                              href={job.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#8E8E98] hover:text-[#60A5FA]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                          <button
                            onClick={() => onDeleteJob(job.id)}
                            className="text-[#8E8E98] hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-5">
              {JOB_STATUSES.map((colStatus) => {
                const colJobs = state.jobs.filter((j) => j.status === colStatus);
                return (
                  <Card key={colStatus} className="p-3">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="font-mono text-xs font-semibold text-[#F5F5F7]">
                        {colStatus}
                      </span>
                      <Badge variant={colStatus === 'Offer' ? 'lime' : 'zinc'}>
                        {colJobs.length}
                      </Badge>
                    </div>
                    <div className="space-y-2">
                      {colJobs.map((job) => (
                        <div
                          key={job.id}
                          className="rounded-lg border border-[#242429] bg-[#0B0B0D] p-2.5 space-y-1.5"
                        >
                          <div className="text-xs font-semibold text-[#F5F5F7]">{job.company}</div>
                          <div className="text-[11px] text-[#8E8E98]">{job.role}</div>
                          <div className="flex items-center justify-between pt-1">
                            <span className="font-mono text-[10px] text-[#60A5FA]">
                              {job.platform}
                            </span>
                            <select
                              value={job.status}
                              onChange={(e) =>
                                onUpdateJobStatus(job.id, e.target.value as JobStatus)
                              }
                              className="rounded border border-[#242429] bg-[#141417] px-1.5 py-0.5 font-mono text-[10px] text-[#A1A1AA]"
                            >
                              {JOB_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {subTab === 'commits' && <GitCommitsView state={state} onLogCommit={onLogCommit} />}

      {/* Slide-Over Drawer for Concept / Interview / Mistake Notes + Nightly Prompts */}
      {notesDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/75">
          <div className="flex h-full w-full max-w-lg flex-col border-l border-[#242429] bg-[#0B0B0D] p-5 shadow-2xl transition-transform duration-150 overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#242429] pb-4">
              <div>
                <div className="font-mono text-[11px] text-[#60A5FA]">
                  DAY {selectedDay.day} REVISION DRAWER
                </div>
                <h3 className="text-sm font-semibold text-[#F5F5F7]">{selectedDay.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setNotesDrawerOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#242429] bg-[#141417] text-[#A1A1AA] hover:text-[#F5F5F7]"
                aria-label="Close notes drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'concept', label: 'Concept Notes' },
                  { id: 'interview', label: 'Interview Notes' },
                  { id: 'mistake', label: 'Mistake Notes' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setNotesTab(t.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    notesTab === t.id
                      ? 'border border-[#F4F4F5] bg-[#F4F4F5] text-[#0B0B0D]'
                      : 'border border-[#2A2A32] bg-[#1E1E24] text-[#A1A1AA] hover:bg-[#27272F] hover:text-[#F4F4F5]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <textarea
              rows={8}
              value={
                notesTab === 'concept'
                  ? progress.conceptNotes
                  : notesTab === 'interview'
                    ? progress.interviewNotes
                    : progress.mistakeNotes
              }
              onChange={(e) => {
                const val = e.target.value;
                onUpdateDayProgress(selectedDay.day, (prev) => ({
                  ...prev,
                  ...(notesTab === 'concept'
                    ? { conceptNotes: val }
                    : notesTab === 'interview'
                      ? { interviewNotes: val }
                      : { mistakeNotes: val }),
                }));
              }}
              placeholder={
                notesTab === 'concept'
                  ? 'Write mental models, edge cases, and code snippets...'
                  : notesTab === 'interview'
                    ? 'Draft crisp 60-second verbal answers to today’s questions...'
                    : 'Log bugs, wrong assumptions, and what fixed them...'
              }
              className="mt-3 w-full rounded-lg border border-[#242429] bg-[#141417] p-3 font-mono text-xs text-[#F5F5F7] placeholder-[#8E8E98] focus:border-[#3B82F6] focus:outline-none"
            />

            <div className="mt-5">
              <div className="mb-2 font-mono text-[11px] uppercase tracking-wider text-[#8E8E98]">
                7 Nightly Revision Prompts ({progress.nightlyPromptsDone.length}/7)
              </div>
              <div className="space-y-1.5">
                {NIGHTLY_REVISION_PROMPTS.map((prompt, idx) => {
                  const checked = progress.nightlyPromptsDone.includes(idx);
                  return (
                    <label
                      key={idx}
                      className="flex cursor-pointer items-center gap-2.5 rounded-md border border-[#242429] bg-[#141417] px-3 py-2"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          onUpdateDayProgress(selectedDay.day, (prev) => ({
                            ...prev,
                            nightlyPromptsDone: togglePromptIndex(prev.nightlyPromptsDone, idx),
                          }))
                        }
                        className="h-4 w-4 accent-[#3B82F6]"
                      />
                      <span className="font-mono text-[11px] text-[#8E8E98]">0{idx + 1}.</span>
                      <span
                        className={`text-xs ${
                          checked ? 'text-[#8E8E98] line-through' : 'text-[#F5F5F7]'
                        }`}
                      >
                        {prompt}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
