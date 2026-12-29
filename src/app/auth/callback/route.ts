import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/env';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const redirectTo = (path: string) => NextResponse.redirect(new URL(path, url.origin));

  if (!isSupabaseConfigured()) return redirectTo('/login');

  const code = url.searchParams.get('code');
  const nextParam = url.searchParams.get('next');
  if (!code) return redirectTo('/login?error=missing_code');

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return redirectTo('/login?error=link_expired');
  } catch {
    return redirectTo('/login?error=link_expired');
  }

  const safeNext =
    nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//') ? nextParam : '/dashboard';
  return redirectTo(safeNext);
}
