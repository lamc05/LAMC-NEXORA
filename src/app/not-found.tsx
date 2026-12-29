import Link from 'next/link';
import { Compass } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="surface w-full max-w-md p-7 text-center">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-brand-500/25 to-cyan-500/10 text-brand-100">
          <Compass className="h-5 w-5" aria-hidden />
        </span>
        <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-300">404</p>
        <h1 className="mt-1 text-lg font-semibold text-white">This page does not exist</h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          The link may be old, or the item was removed.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 inline-flex h-10 items-center justify-center rounded-xl bg-gradient-to-r from-brand-500 to-indigo-500 px-5 text-sm font-medium text-white transition hover:from-brand-400 hover:to-indigo-400"
        >
          Go to dashboard
        </Link>
      </div>
    </div>
  );
}
