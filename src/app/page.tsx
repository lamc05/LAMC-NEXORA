import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { MODULES } from '@/lib/modules';
import { isSupabaseConfigured } from '@/lib/env';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

async function hasSession(): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return Boolean(user);
  } catch {
    return false;
  }
}

export default async function LandingPage() {
  const signedIn = await hasSession();

  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[620px] bg-grid opacity-70 [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_72%)]" />
      <div className="pointer-events-none absolute -left-40 top-10 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 top-40 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="LAMC NEXORA home">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 text-white shadow-glow">
            <Sparkles className="h-5 w-5" aria-hidden />
          </span>
          <span className="text-sm font-bold tracking-[0.16em] text-white">LAMC NEXORA</span>
        </Link>
        <div className="flex items-center gap-2">
          {signedIn ? (
            <Link
              href="/dashboard"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-indigo-500 px-4 text-sm font-medium text-white shadow-lg shadow-indigo-500/20 transition hover:from-brand-400 hover:to-indigo-400"
            >
              Open dashboard
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-10 items-center rounded-xl px-4 text-sm text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-indigo-500 px-4 text-sm font-medium text-white shadow-lg shadow-indigo-500/20 transition hover:from-brand-400 hover:to-indigo-400"
              >
                Get started
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </>
          )}
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-5 pb-20 sm:px-8">
        <section className="py-14 text-center sm:py-20">
          <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs text-slate-300 animate-fade-up">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden />
            One ecosystem · Six modules · One account
          </p>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold leading-[1.08] tracking-tight text-white animate-fade-up sm:text-6xl">
            Build, create and ship together with{' '}
            <span className="gradient-text">LAMC NEXORA</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-400 animate-fade-up sm:text-lg">
            A collaborative, AI-powered home for creators and developers. Share your work, build
            projects, learn with the community and keep your team moving - all in one platform.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 animate-fade-up sm:flex-row">
            <Link
              href={signedIn ? '/dashboard' : '/signup'}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-indigo-500 px-6 text-sm font-medium text-white shadow-lg shadow-indigo-500/25 transition hover:from-brand-400 hover:to-indigo-400 sm:w-auto"
            >
              {signedIn ? 'Go to your dashboard' : 'Create your free account'}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href="/login"
              className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-white/15 px-6 text-sm text-slate-100 transition hover:border-white/30 hover:bg-white/[0.04] sm:w-auto"
            >
              Sign in
            </Link>
          </div>
        </section>

        <section aria-labelledby="modules-heading" className="mt-4">
          <div className="mb-8 text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-300">Six modules</p>
            <h2 id="modules-heading" className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Everything you need, connected
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((module) => {
              const Icon = module.icon;
              return (
                <article key={module.key} className="surface surface-hover group p-5">
                  <span
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${module.gradient} text-white shadow-lg transition duration-300 group-hover:scale-105`}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h3 className="mt-4 text-base font-semibold tracking-wide text-white">{module.name}</h3>
                  <p className="mt-0.5 text-xs font-medium uppercase tracking-wider text-slate-500">{module.tagline}</p>
                  <p className="mt-3 text-sm leading-relaxed text-slate-400">{module.description}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="mt-20 grid gap-4 rounded-3xl border border-white/[0.07] bg-white/[0.02] p-6 sm:grid-cols-3 sm:p-8">
          {[
            { step: '01', title: 'Create one profile', text: 'One account and one profile for every module. Follow creators and join communities.' },
            { step: '02', title: 'Build and share', text: 'Start projects, publish them on your portfolio and discuss ideas with the community.' },
            { step: '03', title: 'Ship with AI and teams', text: 'Use AI agents in AIVERSE and run your team tasks on the ORBIT board.' },
          ].map((item) => (
            <div key={item.step}>
              <p className="text-xs font-semibold tracking-[0.2em] text-brand-300">{item.step}</p>
              <h3 className="mt-2 text-base font-semibold text-white">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{item.text}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/[0.06] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 text-xs text-slate-500 sm:flex-row sm:px-8">
          <p>© {new Date().getFullYear()} LAMC NEXORA. One collaborative ecosystem.</p>
          <p>Built with Next.js, Supabase and Gemini.</p>
        </div>
      </footer>
    </div>
  );
}
