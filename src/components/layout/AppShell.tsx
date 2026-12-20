import React from 'react';
import {
  Activity,
  CalendarCheck,
  Code2,
  Flame,
  HeartPulse,
  Mic,
  Search,
  Settings,
} from 'lucide-react';
import type { NavTab } from '../../types';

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
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'today', label: 'Today', icon: CalendarCheck },
  { id: 'code', label: 'Code', icon: Code2 },
  { id: 'health', label: 'Health', icon: HeartPulse },
  { id: 'speak', label: 'Speak', icon: Mic },
  { id: 'settings', label: 'Settings', icon: Settings },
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
  return (
    <div className="min-h-screen bg-[#0B0B0C] text-[#F5F5F7] flex flex-col lg:flex-row">
      {/* Desktop Slim Sidebar */}
      <aside className="hidden lg:flex lg:w-56 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#232329] bg-[#0B0B0C]">
        <div className="flex items-center justify-between px-4 py-4 border-b border-[#232329]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#232329] bg-[#131316]">
              <Activity className="h-4 w-4 text-[#F5C563]" />
            </div>
            <div>
              <div className="text-sm font-semibold tracking-tight text-[#F5F5F7]">
                Vrushali <span className="text-[#F5C563]">OS</span>
              </div>
              <div className="font-mono text-[10px] text-[#8E8E98]">LOCAL-FIRST</div>
            </div>
          </div>
        </div>

        {/* Cmd/Ctrl+K Trigger */}
        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="flex w-full items-center justify-between rounded-lg border border-[#232329] bg-[#131316] px-3 py-2 text-xs text-[#8E8E98] hover:border-[#F5C563]/40 hover:text-[#F5F5F7] transition-colors duration-150"
          >
            <span className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5 text-[#F5C563]" />
              Quick Action
            </span>
            <kbd className="rounded border border-[#232329] bg-[#0B0B0C] px-1.5 py-0.5 font-mono text-[10px] text-[#8E8E98]">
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
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-medium transition-colors duration-150 ${
                  active
                    ? 'bg-[#F5C563]/10 text-[#FAF3D3] border border-[#F5C563]/25'
                    : 'text-[#A1A1AA] hover:bg-[#131316] hover:text-[#F5F5F7] border border-transparent'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#F5C563]' : 'text-[#8E8E98]'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#232329] p-3 space-y-2">
          <div className="flex items-center justify-between rounded-lg border border-[#232329] bg-[#131316] px-3 py-2">
            <span className="flex items-center gap-1.5 text-xs text-[#8E8E98]">
              <Flame className="h-3.5 w-3.5 text-[#F5C563]" />
              Streak
            </span>
            <span className="font-mono text-xs font-semibold text-[#FAF3D3]">
              {streakDays}d
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
            <div className="rounded-lg border border-[#232329] bg-[#131316] px-2.5 py-1.5">
              <div className="text-[#8E8E98]">PREP</div>
              <div className="text-[#F5F5F7] font-semibold">D{activeCodingDay}/21</div>
            </div>
            <div className="rounded-lg border border-[#232329] bg-[#131316] px-2.5 py-1.5">
              <div className="text-[#8E8E98]">LIFT</div>
              <div className="text-[#F5F5F7] font-semibold">W{workoutWeek}/12</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#232329] bg-[#0B0B0C]/95 backdrop-blur px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-[#F5C563]" />
          <span className="text-sm font-semibold tracking-tight">
            Vrushali <span className="text-[#F5C563]">OS</span>
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span className="rounded border border-[#232329] bg-[#131316] px-2 py-0.5 text-[#FAF3D3]">
            Day {activeCodingDay}/21
          </span>
          <span className="flex items-center gap-1 rounded border border-[#232329] bg-[#131316] px-2 py-0.5 text-[#F5F5F7]">
            <Flame className="h-3 w-3 text-[#F5C563]" />
            {streakDays}d
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-56 pb-24 lg:pb-8">
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6 lg:px-8">{children}</div>
      </main>

      {/* Mobile Bottom Nav (5 clean tabs, min 44px tap height) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#232329] bg-[#0B0B0C]/95 backdrop-blur lg:hidden">
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onSelectTab(item.id)}
                className={`flex min-h-[52px] flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition-colors duration-150 ${
                  active ? 'text-[#FAF3D3]' : 'text-[#8E8E98]'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-[#F5C563]' : 'text-[#8E8E98]'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
