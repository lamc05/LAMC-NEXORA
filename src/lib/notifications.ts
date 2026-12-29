import { createAdminClient } from '@/lib/supabase/admin';
import type { NotificationType } from '@/types';

export interface NotifyInput {
  /** Recipient user id. */
  userId: string;
  /** User who caused the event. No notification is sent when actor === recipient. */
  actorId?: string | null;
  type: NotificationType;
  title: string;
  body?: string | null;
  link?: string | null;
}

/**
 * Create a notification for another user. Uses the service-role key because
 * normal users are not allowed to insert rows for other people (by RLS design).
 * Failures are logged and never break the main action.
 */
export async function notify(input: NotifyInput): Promise<void> {
  if (input.actorId && input.actorId === input.userId) return;

  const admin = createAdminClient();
  if (!admin) {
    console.warn('[notifications] SUPABASE_SERVICE_ROLE_KEY is not set. Notification skipped.');
    return;
  }

  const { error } = await admin.from('notifications').insert({
    user_id: input.userId,
    actor_id: input.actorId ?? null,
    type: input.type,
    title: input.title.slice(0, 160),
    body: input.body ? input.body.slice(0, 300) : null,
    link: input.link ?? null,
  });

  if (error) {
    console.error('[notifications] Could not create notification:', error.message);
  }
}

export async function notifyMany(inputs: NotifyInput[]): Promise<void> {
  await Promise.allSettled(inputs.map((input) => notify(input)));
}
