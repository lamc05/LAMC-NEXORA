import type { SupabaseClient, User } from '@supabase/supabase-js';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/env';
import type { Profile } from '@/types';

function safeUsernameBase(raw: string): string {
  let base = raw
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '');
  if (base.length < 3) base = 'user';
  return base.slice(0, 14);
}

/** Unique fallback username used only when the DB trigger did not create a profile. */
export function deriveUsername(user: User): string {
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const fromMeta = typeof meta.username === 'string' ? meta.username : '';
  const raw = fromMeta || (user.email ?? 'user').split('@')[0];
  const base = safeUsernameBase(raw);
  const suffix = user.id.replace(/-/g, '').slice(0, 5) || '00000';
  return `${base}_${suffix}`.slice(0, 20);
}

export async function getProfileById(supabase: SupabaseClient, id: string): Promise<Profile | null> {
  const { data } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle();
  return (data as Profile | null) ?? null;
}

/**
 * Load the signed-in user's profile. If the signup trigger did not create one
 * (for example when the SQL migration was not applied yet), try once to create
 * it from the auth metadata.
 */
export async function ensureProfile(supabase: SupabaseClient, user: User): Promise<Profile> {
  const existing = await getProfileById(supabase, user.id);
  if (existing) return existing;

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const displayName =
    typeof meta.display_name === 'string' && meta.display_name.trim()
      ? meta.display_name.trim().slice(0, 60)
      : (user.email ?? 'Member').split('@')[0].slice(0, 60);

  const { data, error } = await supabase
    .from('profiles')
    .insert({ id: user.id, username: deriveUsername(user), display_name: displayName })
    .select('*')
    .single();

  if (error || !data) {
    const again = await getProfileById(supabase, user.id);
    if (again) return again;
    throw new Error(error?.message ?? 'Could not load your profile.');
  }
  return data as Profile;
}

export interface SessionProfile {
  supabase: SupabaseClient;
  user: User;
  profile: Profile;
}

/** For server components and API routes: current user + profile, or null. */
export async function getSessionProfile(): Promise<SessionProfile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const profile = await ensureProfile(supabase, user);
  return { supabase, user, profile };
}

/**
 * For protected server components: redirects to /login when signed out.
 * When Supabase env vars are missing, redirect to /login as well - that page
 * renders the "Setup required" screen, so no page throws during render.
 */
export async function requireProfile(): Promise<SessionProfile> {
  if (!isSupabaseConfigured()) redirect('/login');
  const session = await getSessionProfile();
  if (!session) redirect('/login');
  return session;
}
