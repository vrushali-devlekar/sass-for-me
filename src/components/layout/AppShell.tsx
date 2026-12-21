import React from 'react';
import {
  Activity,
  Bell,
  CalendarCheck,
  Clock,
  Code2,
  Flame,
  HeartPulse,
  Mic,
  Search,
  Settings,
} from 'lucide-react';
import type { NavTab } from '../../types';
import { getTodayKey } from '../../utils/date';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenCommandPalette: () => void;
  streakDays: number;
  activeCodingDay: number;
  workoutWeek: number;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: NavTab;
  label: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'today', label: 'Today', title: 'Dashboard', icon: CalendarCheck },
  { id: 'log', label: 'Check-In', title: 'Check-In & Time Log', icon: Clock },
  { id: 'code', label: 'Code', title: 'Code & Job Prep', icon: Code2 },
  { id: 'health', label: 'Health', title: 'Health & Wellness', icon: HeartPulse },
  { id: 'speak', label: 'Speak', title: 'Talking Skills', icon: Mic },
  { id: 'settings', label: 'Settings', title: 'Settings & Alerts', icon: Settings },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeTab,
  onSelectTab,
  onOpenCommandPalette,
  streakDays,
  activeCodingDay,
  workoutWeek,
  children,
}) => {
  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];
  const todayKey = getTodayKey();

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-[#F4F4F5] flex flex-col lg:flex-row">
      {/* Desktop Slim Solid Sidebar */}
      <aside className="hidden lg:flex lg:w-56 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#1F1F24] bg-[#101013]">
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#1F1F24]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#3B82F6] bg-[#3B82F6]">
              <Activity className="h-4 w-4 text-[#FFFFFF]" />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight text-[#F4F4F5]">
                DevPulse <span className="text-[#60A5FA]">OS</span>
              </div>
              <div className="font-mono text-[10px] text-[#71717A]">LOCAL-FIRST</div>
            </div>
          </div>
        </div>

        {/* Cmd/Ctrl+K Trigger */}
        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="flex w-full items-center justify-between rounded-lg border border-[#2A2A32] bg-[#1E1E24] px-3 py-2 text-xs text-[#A1A1AA] hover:bg-[#27272F] hover:text-[#F4F4F5] transition-colors duration-150"
          >
            <span className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5 text-[#60A5FA]" />
              Quick Action
            </span>
            <kbd className="rounded border border-[#2A2A32] bg-[#141417] px-1.5 py-0.5 font-mono text-[10px] text-[#A1A1AA]">
              Ctrl K
            </kbd>
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors duration-150 ${
                  active
                    ? 'border-[#3A3A46] bg-[#2B2B36] text-[#F4F4F5]'
                    : 'border-transparent bg-[#101013] text-[#A1A1AA] hover:bg-[#1E1E24] hover:text-[#F4F4F5]'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#60A5FA]' : 'text-[#71717A]'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#1F1F24] p-3 space-y-2">
          <div className="flex items-center justify-between rounded-lg border border-[#242429] bg-[#141417] px-3 py-2">
            <span className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
              <Flame className="h-3.5 w-3.5 text-[#60A5FA]" />
              Streak
            </span>
            <span className="font-mono text-xs font-semibold text-[#F4F4F5]">
              {streakDays}d
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
            <div className="rounded-lg border border-[#242429] bg-[#141417] px-2.5 py-1.5">
              <div className="text-[#71717A]">PREP</div>
              <div className="text-[#F4F4F5] font-semibold">D{activeCodingDay}/21</div>
            </div>
            <div className="rounded-lg border border-[#242429] bg-[#141417] px-2.5 py-1.5">
              <div className="text-[#71717A]">LIFT</div>
              <div className="text-[#F4F4F5] font-semibold">W{workoutWeek}/12</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col lg:pl-56">
        {/* Solid Top Bar (Desktop & Mobile) */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#1F1F24] bg-[#101013] px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 lg:hidden">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#3B82F6]">
                <Activity className="h-3.5 w-3.5 text-[#FFFFFF]" />
              </div>
            </div>
            <h1 className="text-sm font-semibold tracking-tight text-[#F4F4F5] sm:text-base">
              {activeNav.title}
            </h1>
            <button
              type="button"
              onClick={() => onSelectTab('code')}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#2A2A32] bg-[#1E1E24] px-2.5 py-1 font-mono text-[11px] font-medium text-[#F4F4F5] hover:bg-[#27272F]"
            >
              <span>Day {activeCodingDay} / 21</span>
              <span className="text-[#71717A]">·</span>
              <span className="text-[#A1A1AA]">{todayKey}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A2A32] bg-[#1E1E24] px-2.5 py-1.5 text-xs font-medium text-[#A1A1AA] hover:bg-[#27272F] hover:text-[#F4F4F5]"
            >
              <Search className="h-3.5 w-3.5 text-[#60A5FA]" />
              <span className="hidden sm:inline">Search</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('settings')}
              aria-label="Notification settings"
              className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-[#2A2A32] bg-[#1E1E24] text-[#A1A1AA] hover:bg-[#27272F] hover:text-[#F4F4F5]"
            >
              <Bell className="h-3.5 w-3.5" />
              <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#3B82F6]" />
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 pb-24 lg:pb-8">
          <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:px-8">{children}</div>
        </main>
      </div>

      {/* Solid Mobile Bottom Nav (6 tabs, zero backdrop blur) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#1F1F24] bg-[#101013] lg:hidden">
        <div className="grid grid-cols-6 gap-1 px-1.5 py-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex min-h-[46px] flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[10px] font-medium transition-colors duration-150 ${
                  active
                    ? 'bg-[#2B2B36] text-[#F4F4F5]'
                    : 'bg-[#101013] text-[#A1A1AA] hover:bg-[#1E1E24]'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-[#60A5FA]' : 'text-[#71717A]'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
