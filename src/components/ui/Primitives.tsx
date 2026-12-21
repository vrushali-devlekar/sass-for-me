import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ children, className = '' }) => (
  <div
    className={`rounded-2xl border border-[#242429] bg-[#141417] p-5 transition-colors duration-150 ${className}`}
  >
    {children}
  </div>
);

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({ title, subtitle, right }) => (
  <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
    <div>
      <h2 className="text-sm font-semibold tracking-tight text-[#F4F4F5] sm:text-base">{title}</h2>
      {subtitle && <p className="mt-0.5 text-xs text-[#A1A1AA]">{subtitle}</p>}
    </div>
    {right && <div className="flex items-center gap-2">{right}</div>}
  </div>
);

interface ProgressBarProps {
  value: number; // 0..100
  className?: string;
  heightClass?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  className = '',
  heightClass = 'h-2',
}) => {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={`w-full overflow-hidden rounded-full bg-[#1E1E24] ${heightClass} ${className}`}>
      <div
        className="h-full rounded-full bg-[#3B82F6] transition-all duration-150"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};

interface DotMatrixBarProps {
  value: number; // 0..100
  segments?: number;
  className?: string;
}

export const DotMatrixBar: React.FC<DotMatrixBarProps> = ({
  value,
  segments = 12,
  className = '',
}) => {
  const clamped = Math.max(0, Math.min(100, value));
  const filled = Math.round((clamped / 100) * segments);
  return (
    <div
      className={`grid gap-1 ${className}`}
      style={{ gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: segments }).map((_, idx) => (
        <span
          key={idx}
          className={`h-2 rounded-sm transition-colors duration-150 ${
            idx < filled ? 'bg-[#3B82F6]' : 'bg-[#1E1E24]'
          }`}
        />
      ))}
    </div>
  );
};

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'lime' | 'zinc' | 'amber' | 'red' | 'cream' | 'gold' | 'blue';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'zinc',
  className = '',
}) => {
  const styles: Record<NonNullable<BadgeProps['variant']>, string> = {
    cream: 'border-[#F4F4F5] bg-[#F4F4F5] text-[#0B0B0D]',
    gold: 'border-[#3B82F6] bg-[#1E293B] text-[#60A5FA]',
    lime: 'border-[#3B82F6] bg-[#1E293B] text-[#60A5FA]',
    blue: 'border-[#3B82F6] bg-[#3B82F6] text-[#FFFFFF]',
    zinc: 'border-[#2A2A32] bg-[#1E1E24] text-[#A1A1AA]',
    amber: 'border-[#92400E] bg-[#271C11] text-[#FBBF24]',
    red: 'border-[#991B1B] bg-[#2A1416] text-[#F87171]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};
