import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

type AlertTone = 'error' | 'success' | 'info' | 'warning';

const alertTones: Record<AlertTone, { className: string; icon: typeof Info }> = {
  error: { className: 'border-rose-400/25 bg-rose-500/10 text-rose-100', icon: AlertCircle },
  success: { className: 'border-emerald-400/25 bg-emerald-500/10 text-emerald-100', icon: CheckCircle2 },
  info: { className: 'border-cyan-400/25 bg-cyan-500/10 text-cyan-100', icon: Info },
  warning: { className: 'border-amber-400/25 bg-amber-500/10 text-amber-100', icon: AlertCircle },
};

export function Alert({
  tone = 'info',
  children,
  className,
}: {
  tone?: AlertTone;
  children: ReactNode;
  className?: string;
}) {
  const conf = alertTones[tone];
  const Icon = conf.icon;
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn('flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm leading-relaxed', conf.className, className)}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function Spinner({ className, label }: { className?: string; label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-slate-400">
      <Loader2 className={cn('h-4 w-4 animate-spin', className)} aria-hidden />
      {label ? <span>{label}</span> : <span className="sr-only">Loading</span>}
    </span>
  );
}
