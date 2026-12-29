import type { Metadata } from 'next';
import { Bell } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import type { NotificationItem } from '@/types';
import { MarkAllReadButton, NotificationRow } from './notification-row';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Notifications' };

export default async function NotificationsPage() {
  const { supabase, user } = await requireProfile();

  const { data } = await supabase
    .from('notifications')
    .select(
      'id, user_id, actor_id, type, title, body, link, read_at, created_at, actor:profiles!notifications_actor_id_fkey(id, username, display_name, avatar_url, role)',
    )
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50);

  const items = (data ?? []) as unknown as NotificationItem[];
  const unread = items.filter((item) => !item.read_at).length;

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Notifications"
        description="Likes, comments, follows, replies and project invitations - all in one place."
        icon={Bell}
        actions={unread > 0 ? <MarkAllReadButton /> : null}
      />

      {items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="When people follow you, like your posts or reply to your discussions, you will see it here."
        />
      ) : (
        <div className="surface divide-y divide-white/[0.06] overflow-hidden">
          {items.map((item) => (
            <NotificationRow key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
