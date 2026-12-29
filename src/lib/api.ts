import { NextResponse } from 'next/server';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { MissingSupabaseConfigError } from '@/lib/env';
import { AiNotConfiguredError, AiProviderError } from '@/lib/ai/provider';

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function jsonError(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

/** Require a signed-in user. Throws ApiError(401) when there is no session. */
export async function getAuthed(): Promise<{ supabase: SupabaseClient; user: User }> {
  let supabase: SupabaseClient;
  try {
    supabase = await createClient();
  } catch (error) {
    if (error instanceof MissingSupabaseConfigError) {
      throw new ApiError(503, error.message);
    }
    throw error;
  }
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new ApiError(401, 'You must be signed in.');
  return { supabase, user };
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  let data: unknown;
  try {
    data = await req.json();
  } catch {
    throw new ApiError(400, 'Invalid JSON body.');
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new ApiError(400, 'Invalid JSON body.');
  }
  return data as Record<string, unknown>;
}

/** Wrap a route handler so errors become clean JSON responses. */
export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof ApiError) return jsonError(error.message, error.status);
    if (error instanceof MissingSupabaseConfigError) return jsonError(error.message, 503);
    if (error instanceof AiNotConfiguredError) return jsonError(error.message, 503);
    if (error instanceof AiProviderError) {
      // Never leak provider internals to the browser; the message is already safe.
      const status = error.status === 401 || error.status === 403 ? 502 : error.status;
      return jsonError(error.message, status >= 400 && status < 600 ? status : 502);
    }
    console.error('[api] Unhandled error:', error);
    return jsonError('Something went wrong. Please try again.', 500);
  }
}
