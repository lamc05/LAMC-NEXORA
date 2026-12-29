import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

type Tone = 'neutral' | 'brand' | 'cyan' | 'success' | 'warning' | 'danger';

const tones: Record<Tone, string> = {
  neutral: 'border-white/10 bg-white/[0.05] text-slate-300',
  brand: 'border-brand-400/25 bg-brand-500/10 text-brand-200',
  cyan: 'border-cyan-400/25 bg-cyan-500/10 text-cyan-200',
  success: 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200',
  warning: 'border-amber-400/25 bg-amber-500/10 text-amber-200',
  danger: 'border-rose-400/25 bg-rose-500/10 text-rose-200',
};

export function Badge({
  tone = 'neutral',
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize',
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
