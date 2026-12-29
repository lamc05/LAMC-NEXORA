import Link from 'next/link';
import type { ReactNode } from 'react';
import { Sparkles } from 'lucide-react';
import { MODULES } from '@/lib/modules';

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-3" aria-label="LAMC NEXORA home">
      <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 text-white shadow-glow">
        <Sparkles className="h-5 w-5" aria-hidden />
      </span>
      <span className="text-sm font-bold tracking-[0.16em] text-white">LAMC NEXORA</span>
    </Link>
  );
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen">
      <aside className="relative hidden w-1/2 flex-col justify-between overflow-hidden border-r border-white/[0.06] p-10 lg:flex xl:w-[55%]">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_10%,transparent_75%)]" />
        <div className="pointer-events-none absolute -left-24 top-1/4 h-80 w-80 rounded-full bg-brand-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-cyan-500/15 blur-3xl" />

        <div className="relative z-10">
          <Brand />
        </div>

        <div className="relative z-10 max-w-lg">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-brand-300">
            One account · Six modules
          </p>
          <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-white xl:text-4xl">
            Your whole creative and developer world in <span className="gradient-text">one place</span>.
          </h2>
          <div className="mt-8 grid grid-cols-2 gap-3">
            {MODULES.map((module) => {
              const Icon = module.icon;
              return (
                <div key={module.key} className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.03] px-3 py-2.5">
                  <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${module.gradient} text-white`}>
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold tracking-wide text-white">{module.name}</p>
                    <p className="truncate text-[11px] text-slate-500">{module.tagline}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          Secure accounts with Supabase Auth · Real data in Supabase PostgreSQL
        </p>
      </aside>

      <div className="flex w-full flex-col lg:w-1/2 xl:w-[45%]">
        <div className="flex items-center justify-between p-5 lg:hidden">
          <Brand />
          <Link href="/" className="text-xs text-slate-400 transition hover:text-white">
            Back to home
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-10">{children}</div>
      </div>
    </div>
  );
}
