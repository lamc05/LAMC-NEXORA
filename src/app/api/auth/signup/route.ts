import { NextResponse } from 'next/server';
import { ApiError, handle, readJson } from '@/lib/api';
import { getSiteUrl } from '@/lib/env';
import { createClient } from '@/lib/supabase/server';
import { firstIssue, signupSchema } from '@/lib/validation';

export async function POST(req: Request) {
  return handle(async () => {
    const body = await readJson(req);
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));

    const { email, password, username, displayName } = parsed.data;
    const supabase = await createClient();

    // Early, friendly check. The unique constraint on profiles.username is the final guard.
    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', username)
      .maybeSingle();
    if (existing) {
      throw new ApiError(409, 'That username is already taken. Pick another one.');
    }

    const origin = getSiteUrl() ?? req.headers.get('origin') ?? new URL(req.url).origin;

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username, display_name: displayName },
        emailRedirectTo: `${origin}/auth/callback`,
      },
    });

    if (error) {
      const text = error.message.toLowerCase();
      if (text.includes('already') || text.includes('exists') || text.includes('registered')) {
        throw new ApiError(409, 'An account with this email already exists. Try signing in.');
      }
      if (text.includes('password')) {
        throw new ApiError(400, 'Password is too weak. Use at least 8 characters.');
      }
      console.error('[auth/signup] Supabase error:', error.message);
      throw new ApiError(400, 'Could not create the account. Check your details and try again.');
    }

    // If email confirmation is enabled in Supabase, there is no session yet.
    return NextResponse.json({ ok: true, needsConfirmation: !data.session });
  });
}
