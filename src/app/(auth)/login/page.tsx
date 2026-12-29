import Link from 'next/link';
import type { Metadata } from 'next';
import { isSupabaseConfigured } from '@/lib/env';
import { SetupRequired } from '@/components/layout/setup-required';
import { LoginForm } from './login-form';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Sign in' };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  if (!isSupabaseConfigured()) return <SetupRequired />;

  const params = await searchParams;
  const next =
    typeof params.next === 'string' && params.next.startsWith('/') && !params.next.startsWith('//')
      ? params.next
      : '/dashboard';

  return (
    <div className="w-full max-w-sm animate-fade-up">
      <h1 className="text-2xl font-semibold tracking-tight text-white">Welcome back</h1>
      <p className="mt-1.5 text-sm text-slate-400">Sign in to continue to your NEXORA workspace.</p>

      {params.error ? (
        <p className="mt-4 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3.5 py-2.5 text-sm text-amber-100">
          The sign-in link is invalid or expired. Sign in again.
        </p>
      ) : null}

      <LoginForm next={next} />

      <p className="mt-6 text-center text-sm text-slate-400">
        New to LAMC NEXORA?{' '}
        <Link href="/signup" className="link font-medium">
          Create an account
        </Link>
      </p>
    </div>
  );
}
