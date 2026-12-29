'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bell,
  Check,
  CheckCheck,
  Heart,
  MessageCircle,
  MessagesSquare,
  UserPlus,
  type LucideIcon,
} from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { apiRequest, errorMessage } from '@/lib/client-api';
import { cn, formatRelative } from '@/lib/utils';
import type { NotificationItem } from '@/types';

const icons: Record<string, LucideIcon> = {
  like: Heart,
  comment: MessageCircle,
  follow: UserPlus,
  reply: MessagesSquare,
  project_invite: Bell,
  team_invite: Bell,
  system: Bell,
  mention: Bell,
};

export function MarkAllReadButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function markAll() {
    setLoading(true);
    setError(null);
    try {
      await apiRequest('/api/notifications', { method: 'PATCH', body: { action: 'mark_all_read' } });
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button variant="secondary" size="sm" onClick={markAll} loading={loading}>
        {!loading ? <CheckCheck className="h-4 w-4" aria-hidden /> : null}
        Mark all as read
      </Button>
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}
    </div>
  );
}

export function NotificationRow({ item }: { item: NotificationItem }) {
  const router = useRouter();
  const [read, setRead] = useState(Boolean(item.read_at));
  const [pending, setPending] = useState(false);
  const Icon = icons[item.type] ?? Bell;

  async function markRead() {
    if (read) return;
    setPending(true);
    try {
      await apiRequest('/api/notifications', { method: 'PATCH', body: { action: 'mark_read', id: item.id } });
      setRead(true);
      router.refresh();
    } catch {
      // Keep the row as unread; the user can try again.
    } finally {
      setPending(false);
    }
  }

  const content = (
    <div className="flex items-start gap-3">
      <div className="relative shrink-0">
        {item.actor ? (
          <Avatar src={item.actor.avatar_url} name={item.actor.display_name} size="md" />
        ) : (
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-slate-300">
            <Icon className="h-4 w-4" aria-hidden />
          </span>
        )}
        <span className="absolute -bottom-0.5 -right-0.5 inline-flex h-5 w-5 items-center justify-center rounded-full border border-ink-900 bg-gradient-to-br from-brand-500 to-cyan-500 text-white">
          <Icon className="h-2.5 w-2.5" aria-hidden />
        </span>
      </div>
      <div className="min-w-0 flex-1">
        <p className={cn('text-sm leading-snug', read ? 'text-slate-300' : 'font-medium text-white')}>
          {item.title}
        </p>
        {item.body ? <p className="mt-0.5 line-clamp-2 text-sm text-slate-400">{item.body}</p> : null}
        <p className="mt-1 text-xs text-slate-500">{formatRelative(item.created_at)}</p>
      </div>
      {!read ? <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-cyan-400" aria-label="Unread" /> : null}
    </div>
  );

  return (
    <div className={cn('flex items-start gap-3 px-4 py-3.5 transition sm:px-5', !read ? 'bg-brand-500/[0.05]' : '')}>
      <div className="min-w-0 flex-1">
        {item.link ? (
          <Link href={item.link} onClick={() => void markRead()} className="block rounded-lg transition hover:opacity-90">
            {content}
          </Link>
        ) : (
          content
        )}
      </div>
      {!read ? (
        <button
          type="button"
          onClick={() => void markRead()}
          disabled={pending}
          className="mt-1 inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-[11px] text-slate-400 transition hover:border-white/25 hover:text-white disabled:opacity-50"
          aria-label="Mark notification as read"
        >
          <Check className="h-3 w-3" aria-hidden />
          Read
        </button>
      ) : null}
    </div>
  );
}
