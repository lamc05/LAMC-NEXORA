import Link from 'next/link';
import type { Metadata } from 'next';
import { isSupabaseConfigured } from '@/lib/env';
import { SetupRequired } from '@/components/layout/setup-required';
import { SignupForm } from './signup-form';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Create account' };

export default function SignupPage() {
  if (!isSupabaseConfigured()) return <SetupRequired />;

  return (
    <div className="w-full max-w-sm animate-fade-up">
      <h1 className="text-2xl font-semibold tracking-tight text-white">Create your account</h1>
      <p className="mt-1.5 text-sm text-slate-400">
        One profile for NEXORA, AIVERSE, BUILDVERSE, MINDS, SHOWCASE and ORBIT.
      </p>

      <SignupForm />

      <p className="mt-6 text-center text-sm text-slate-400">
        Already have an account?{' '}
        <Link href="/login" className="link font-medium">
          Sign in
        </Link>
      </p>
    </div>
  );
}
