import React from 'react';
import { Droplets, RotateCcw } from 'lucide-react';
import type { DevPulseState } from '../../types';
import { formatTimeShort, getTodayKey } from '../../utils/date';
import { Badge, Card, SectionHeader } from '../ui/Primitives';

interface WaterTrackerViewProps {
  state: DevPulseState;
  onAddWater: (amountMl: number) => void;
  onUndoWater: () => void;
}

export const WaterTrackerView: React.FC<WaterTrackerViewProps> = ({
  state,
  onAddWater,
  onUndoWater,
}) => {
  const todayKey = getTodayKey();
  const logs = state.waterLogs[todayKey] ?? [];
  const totalMl = logs.reduce((acc, item) => acc + item.amountMl, 0);
  const pct = Math.min(100, Math.round((totalMl / state.waterTargetMl) * 100));
  const remainingMl = Math.max(0, state.waterTargetMl - totalMl);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[#F5F5F7] sm:text-2xl">
            Water Intake Tracker
          </h1>
          <p className="mt-1 text-xs text-[#8E8E98]">
            Daily hydration target: {(state.waterTargetMl / 1000).toFixed(2)} L (configurable in Settings)
          </p>
        </div>
        <Badge variant={pct >= 100 ? 'lime' : 'zinc'}>
          {pct >= 100 ? 'Goal Reached' : `${remainingMl} ml remaining`}
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Liquid Progress Widget */}
        <Card className="lg:col-span-6 flex flex-col items-center justify-center py-8">
          <div className="relative h-64 w-44 overflow-hidden rounded-2xl border border-[#232329] bg-[#0B0B0C]">
            {/* Liquid Fill */}
            <div
              className="absolute inset-x-0 bottom-0 bg-[#F5C563]/20 border-t-2 border-[#F5C563] transition-all duration-500"
              style={{ height: `${pct}%` }}
            />
            {/* Center Readout */}
            <div className="relative z-10 flex h-full flex-col items-center justify-center text-center">
              <Droplets className="h-6 w-6 text-[#F5C563]" />
              <div className="mt-2 font-mono text-3xl font-bold text-[#F5F5F7]">{pct}%</div>
              <div className="mt-1 font-mono text-xs text-[#FAF3D3]">
                {totalMl} / {state.waterTargetMl} ml
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            {[200, 250, 500].map((amt) => (
              <button
                key={amt}
                onClick={() => onAddWater(amt)}
                className="rounded-lg border border-[#F5C563]/30 bg-[#F5C563]/10 px-4 py-2 font-mono text-xs font-semibold text-[#FAF3D3] hover:bg-[#F5C563] hover:text-[#0B0B0C] transition-colors"
              >
                +{amt} ml
              </button>
            ))}
            <button
              onClick={onUndoWater}
              disabled={logs.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#232329] bg-[#1A1A1F] px-3 py-2 text-xs font-medium text-[#A1A1AA] hover:text-[#F5F5F7] disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Undo
            </button>
          </div>
        </Card>

        {/* Timestamped Drink Log */}
        <Card className="lg:col-span-6">
          <SectionHeader
            title="Today’s Hydration Log"
            subtitle="Every tap is timestamped automatically"
            right={<Badge variant="zinc">{logs.length} entries</Badge>}
          />
          {logs.length === 0 ? (
            <div className="rounded-lg border border-[#232329] bg-[#0B0B0C] p-8 text-center text-xs text-[#8E8E98]">
              No water logged yet today. Tap +200 ml, +250 ml, or +500 ml to start.
            </div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {[...logs].reverse().map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between rounded-lg border border-[#232329] bg-[#0B0B0C] px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <Droplets className="h-3.5 w-3.5 text-[#F5C563]" />
                    <span className="font-mono text-xs font-semibold text-[#F5F5F7]">
                      +{entry.amountMl} ml
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#8E8E98]">
                    {formatTimeShort(entry.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
