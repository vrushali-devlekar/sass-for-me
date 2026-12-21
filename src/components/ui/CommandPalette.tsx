import React, { useEffect, useState } from 'react';
import {
  CalendarCheck,
  Code2,
  Droplets,
  GitCommitHorizontal,
  HeartPulse,
  Mic,
  Plus,
  Search,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import type { HealthSubTab } from '../../data/routine';
import type { NavTab } from '../../types';

interface CommandPaletteProps {
  isOpen: boolean;
  onOpen: () => void;
  onClose: () => void;
  onNavigate: (tab: NavTab, healthSub?: HealthSubTab) => void;
  onAddWater: (amountMl: number) => void;
  onLogCommit: (payload: { message: string; repo: string; branch: string }) => void;
  onLogPostureReset: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onOpen,
  onClose,
  onNavigate,
  onAddWater,
  onLogCommit,
  onLogPostureReset,
}) => {
  const [query, setQuery] = useState('');
  const [quickCommit, setQuickCommit] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else onOpen();
      } else if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onOpen, onClose]);

  const actions = [
    {
      id: 'water-250',
      label: 'Log +250 ml Water',
      group: 'Quick Action',
      icon: Droplets,
      run: () => {
        onAddWater(250);
        onClose();
      },
    },
    {
      id: 'posture-reset',
      label: 'Log 2-Min Desk Posture & Eye Reset',
      group: 'Quick Action',
      icon: Sparkles,
      run: () => {
        onLogPostureReset();
        onNavigate('health', 'wellness');
        onClose();
      },
    },
    {
      id: 'nav-today',
      label: 'Go to Today (Command Center)',
      group: 'Navigate',
      icon: CalendarCheck,
      run: () => {
        onNavigate('today');
        onClose();
      },
    },
    {
      id: 'nav-code',
      label: 'Go to Code (Sprint Day 6–21 & Jobs)',
      group: 'Navigate',
      icon: Code2,
      run: () => {
        onNavigate('code');
        onClose();
      },
    },
    {
      id: 'nav-health',
      label: 'Go to Health (Workout, Nutrition, Skin)',
      group: 'Navigate',
      icon: HeartPulse,
      run: () => {
        onNavigate('health', 'workout');
        onClose();
      },
    },
    {
      id: 'nav-speak',
      label: 'Go to Speak (Talking Skills Studio)',
      group: 'Navigate',
      icon: Mic,
      run: () => {
        onNavigate('speak');
        onClose();
      },
    },
    {
      id: 'nav-settings',
      label: 'Go to Settings & Notifications',
      group: 'Navigate',
      icon: Settings,
      run: () => {
        onNavigate('settings');
        onClose();
      },
    },
  ];

  const filtered = actions.filter((a) =>
    a.label.toLowerCase().includes(query.trim().toLowerCase())
  );

  const handleCommitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickCommit.trim();
    if (!/^(feat|fix|chore|docs|refactor)(\(.+\))?:\s+.+/.test(trimmed)) return;
    onLogCommit({ message: trimmed, repo: 'vrushali-saas', branch: 'main' });
    setQuickCommit('');
    onClose();
  };

  return (
    <>
      {/* Floating Quick-Add (+) Button */}
      <button
        type="button"
        onClick={onOpen}
        aria-label="Open Quick Actions (Ctrl+K)"
        className="fixed right-4 bottom-16 lg:bottom-6 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-[#FAF3D3] text-[#0B0B0C] shadow-xl hover:bg-[#FAF3D3] transition-transform duration-150 active:scale-95"
      >
        <Plus className="h-5 w-5 stroke-[2.5]" />
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 px-4 pt-20"
          onClick={onClose}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-[#242429] bg-[#141417] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-[#242429] pb-3">
              <Search className="h-4 w-4 text-[#60A5FA]" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to module or run quick action..."
                className="flex-1 rounded bg-[#141417] text-xs text-[#F4F4F5] placeholder-[#71717A] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#2A2A32] bg-[#1E1E24] p-1 text-[#A1A1AA] hover:bg-[#27272F] hover:text-[#F4F4F5]"
                aria-label="Close palette"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 max-h-60 space-y-1 overflow-y-auto">
              {filtered.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={item.run}
                    className="flex min-h-[42px] w-full items-center justify-between rounded-lg border border-[#242429] bg-[#1E1E24] px-3 py-2 text-left text-xs text-[#F4F4F5] hover:bg-[#27272F] transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-[#60A5FA]" />
                      {item.label}
                    </span>
                    <span className="font-mono text-[10px] text-[#A1A1AA]">{item.group}</span>
                  </button>
                );
              })}
            </div>

            {/* Quick Commit inside Palette */}
            <form onSubmit={handleCommitSubmit} className="mt-3 border-t border-[#242429] pt-3">
              <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] text-[#A1A1AA]">
                <GitCommitHorizontal className="h-3 w-3 text-[#60A5FA]" />
                QUICK COMMIT (feat:, fix:, chore:)
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={quickCommit}
                  onChange={(e) => setQuickCommit(e.target.value)}
                  placeholder="feat: add posture reset timer"
                  className="flex-1 rounded-lg border border-[#2A2A32] bg-[#0B0B0D] px-3 py-2 font-mono text-xs text-[#F4F4F5] placeholder-[#71717A] focus:border-[#3B82F6] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#3B82F6] px-3 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#2563EB]"
                >
                  Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
