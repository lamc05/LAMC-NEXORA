'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('[app] Module error:', error);
  }, [error]);

  return (
    <div className="surface mx-auto max-w-lg p-7 text-center">
      <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-400/25 bg-rose-500/10 text-rose-200">
        <AlertTriangle className="h-5 w-5" aria-hidden />
      </span>
      <h1 className="mt-4 text-lg font-semibold text-white">This section failed to load</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-400">
        The request to the database did not finish. Try again. If it keeps failing, check the
        Supabase project status and that the SQL migration has been applied.
      </p>
      <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-indigo-500 px-4 text-sm font-medium text-white transition hover:from-brand-400 hover:to-indigo-400"
        >
          <RotateCcw className="h-4 w-4" aria-hidden />
          Try again
        </button>
        <Link
          href="/dashboard"
          className="inline-flex h-10 items-center justify-center rounded-xl border border-white/15 px-4 text-sm text-slate-100 transition hover:border-white/30"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}
