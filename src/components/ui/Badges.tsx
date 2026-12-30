import React from 'react';
import { Verdict } from '../../engine/types';
import { CheckCircle2, Clock, EyeOff, ShieldOff } from 'lucide-react';

export const VerdictBadge: React.FC<{ verdict: Verdict; size?: 'sm' | 'md' }> = ({
  verdict,
  size = 'md',
}) => {
  const styles: Record<Verdict, { bg: string; text: string; border: string; label: string; icon: React.ReactNode }> = {
    SEND_NOW: {
      bg: 'bg-sage-50',
      text: 'text-sage-700',
      border: 'border-sage-200',
      label: 'Send Now',
      icon: <CheckCircle2 className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />,
    },
    DEFER_WINDOW: {
      bg: 'bg-amberwarn-50',
      text: 'text-amberwarn-700',
      border: 'border-amberwarn-200',
      label: 'Defer Window',
      icon: <Clock className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />,
    },
    DOWNGRADE_IN_APP: {
      bg: 'bg-subtle',
      text: 'text-ink-muted',
      border: 'border-line',
      label: 'In-App Only',
      icon: <EyeOff className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />,
    },
    SUPPRESS: {
      bg: 'bg-coral-50',
      text: 'text-coral-700',
      border: 'border-coral-200',
      label: 'Suppressed',
      icon: <ShieldOff className={size === 'sm' ? 'h-3 w-3' : 'h-3.5 w-3.5'} />,
    },
  };

  const s = styles[verdict];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium tracking-tight ${s.bg} ${s.text} ${s.border} ${
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      }`}
    >
      {s.icon}
      {s.label}
    </span>
  );
};

export const StageStatusBadge: React.FC<{ status: 'pass' | 'warn' | 'block' | 'modify' }> = ({
  status,
}) => {
  const map = {
    pass: 'bg-sage-50 text-sage-700 border-sage-200',
    modify: 'bg-subtle text-ink-muted border-line',
    warn: 'bg-amberwarn-50 text-amberwarn-700 border-amberwarn-200',
    block: 'bg-coral-50 text-coral-700 border-coral-200',
  };
  const labels = {
    pass: 'Pass',
    modify: 'Adapted',
    warn: 'Defer',
    block: 'Blocked',
  };
  return (
    <span className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider ${map[status]}`}>
      {labels[status]}
    </span>
  );
};
