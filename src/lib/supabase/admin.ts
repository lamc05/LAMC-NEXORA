import { createClient as createSupabaseClient, type SupabaseClient } from '@supabase/supabase-js';
import { getServiceRoleKey, getSupabaseUrl } from '@/lib/env';

/**
 * Service-role client. SERVER ONLY - bypasses Row Level Security.
 * Use it only for actions the user cannot do themselves (for example creating
 * a notification for another user). Returns null when not configured.
 */
export function createAdminClient(): SupabaseClient | null {
  const url = getSupabaseUrl();
  const serviceRoleKey = getServiceRoleKey();
  if (!url || !serviceRoleKey) return null;

  return createSupabaseClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
