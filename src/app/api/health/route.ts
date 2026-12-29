import { NextResponse } from 'next/server';
import { isAiConfigured, isServiceRoleConfigured, isSupabaseConfigured } from '@/lib/env';

/** Setup health check. Returns booleans only - never secret values. */
export async function GET() {
  const services = {
    supabase: isSupabaseConfigured(),
    serviceRole: isServiceRoleConfigured(),
    ai: isAiConfigured(),
  };
  const ok = services.supabase;
  return NextResponse.json({ ok, services }, { status: ok ? 200 : 503 });
}
