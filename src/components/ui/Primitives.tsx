import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ children, className = '' }) => (
  <div
    className={`rounded-2xl border border-[#232329] bg-[#131316] p-4 sm:p-5 transition-all duration-150 ${className}`}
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
      <h2 className="text-sm font-semibold tracking-tight text-[#F5F5F7] sm:text-base">{title}</h2>
      {subtitle && <p className="mt-0.5 text-xs text-[#8E8E98]">{subtitle}</p>}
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
  heightClass = 'h-1.5',
}) => {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className={`w-full overflow-hidden rounded-full bg-[#1E1E24] ${heightClass} ${className}`}>
      <div
        className="h-full rounded-full bg-gradient-to-r from-[#F5C563] to-[#FAF3D3] transition-all duration-150"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'lime' | 'zinc' | 'amber' | 'red' | 'cream' | 'gold';
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'zinc',
  className = '',
}) => {
  const styles: Record<NonNullable<BadgeProps['variant']>, string> = {
    cream: 'border-[#FAF3D3]/40 bg-[#FAF3D3] text-[#0B0B0C]',
    gold: 'border-[#F5C563]/35 bg-[#F5C563]/12 text-[#F5C563]',
    lime: 'border-[#F5C563]/35 bg-[#F5C563]/12 text-[#FAF3D3]',
    zinc: 'border-[#232329] bg-[#1A1A1F] text-[#A1A1AA]',
    amber: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    red: 'border-red-500/30 bg-red-500/10 text-red-300',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
};
