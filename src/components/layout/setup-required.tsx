import { AlertTriangle, KeyRound, Server } from 'lucide-react';
import { getEnvReport } from '@/lib/env';

/**
 * Shown whenever required Supabase env vars are missing. The app never falls
 * back to fake data - it tells the owner exactly what to set instead.
 */
export function SetupRequired({
  title = 'Connect Supabase to start',
  message = 'LAMC NEXORA stores all accounts and content in Supabase. Add the values below to .env.local, then restart the app.',
}: {
  title?: string;
  message?: string;
}) {
  const env = getEnvReport();

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="surface w-full max-w-2xl p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-amber-400/25 bg-amber-500/10 text-amber-200">
            <AlertTriangle className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-300">Setup required</p>
            <h1 className="text-xl font-semibold text-white sm:text-2xl">{title}</h1>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-300">{message}</p>

        <ol className="mt-6 space-y-3 text-sm leading-relaxed text-slate-300">
          <li className="flex gap-3">
            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[11px] font-bold text-white">1</span>
            <span>
              Run the SQL migration in <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-brand-200">supabase/migrations/20261229000001_init.sql</code> in the Supabase SQL Editor (or run <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-brand-200">supabase db push</code>).
            </span>
          </li>
          <li className="flex gap-3">
            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[11px] font-bold text-white">2</span>
            <span>
              Copy <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-brand-200">.env.example</code> to <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-brand-200">.env.local</code> and fill in the values from Supabase Project Settings -&gt; API.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[11px] font-bold text-white">3</span>
            <span>Restart the dev server or rebuild the app. Full steps are in SETUP_CHECKLIST.md and README.md.</span>
          </li>
        </ol>

        <div className="mt-6 overflow-hidden rounded-xl border border-white/10">
          <table className="w-full text-left text-xs">
            <thead className="bg-white/[0.04] text-slate-400">
              <tr>
                <th className="px-3 py-2 font-medium">Variable</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="hidden px-3 py-2 font-medium sm:table-cell">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {env.map((item) => (
                <tr key={item.name}>
                  <td className="px-3 py-2 font-mono text-[11px] text-slate-200">
                    <span className="inline-flex items-center gap-1.5">
                      {item.secret ? <KeyRound className="h-3 w-3 text-slate-500" aria-hidden /> : <Server className="h-3 w-3 text-slate-500" aria-hidden />}
                      {item.name}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    {item.present ? (
                      <span className="rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-200">Set</span>
                    ) : (
                      <span className="rounded-full border border-rose-400/25 bg-rose-500/10 px-2 py-0.5 text-[10px] font-medium text-rose-200">
                        Missing{item.required ? '' : ' (optional)'}
                      </span>
                    )}
                  </td>
                  <td className="hidden px-3 py-2 text-slate-400 sm:table-cell">{item.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-slate-500">
          No demo or fake data is shown while these values are missing. Never commit real keys to git.
        </p>
      </div>
    </div>
  );
}
