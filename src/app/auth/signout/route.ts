import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/env';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      await supabase.auth.signOut();
    } catch {
      // Signing out locally is still fine if the remote call fails.
    }
  }

  const origin = request.headers.get('origin') ?? new URL(request.url).origin;
  return NextResponse.redirect(new URL('/login', origin), { status: 303 });
}
