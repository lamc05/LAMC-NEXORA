import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowUp, CheckCircle2, Lightbulb, MessageSquare, Plus } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { PageHeader } from '@/components/ui/page-header';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { buttonClassName } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { DISCUSSION_CATEGORIES } from '@/lib/permissions';
import { DISCUSSION_CATEGORY_TONES, labelize } from '@/lib/labels';
import { cn, formatRelative, truncate } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'MINDS · Ideas and knowledge' };

interface DiscussionCardRow {
  id: string;
  title: string;
  body: string;
  category: string;
  tags: string[];
  accepted_reply_id: string | null;
  created_at: string;
  author: { username: string; display_name: string; avatar_url: string | null } | null;
  discussion_replies: { id: string }[];
  discussion_votes: { user_id: string }[];
}

export default async function MindsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { supabase } = await requireProfile();
  const params = await searchParams;
  const category = (DISCUSSION_CATEGORIES as readonly string[]).includes(params.category ?? '')
    ? (params.category as string)
    : '';

  let query = supabase
    .from('discussions')
    .select(
      'id, title, body, category, tags, accepted_reply_id, created_at, author:profiles!discussions_author_id_fkey(username, display_name, avatar_url), discussion_replies(id), discussion_votes(user_id)',
    )
    .order('created_at', { ascending: false })
    .limit(40);
  if (category) query = query.eq('category', category);

  const { data } = await query;
  const discussions = (data ?? []) as unknown as DiscussionCardRow[];

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Module 04"
        title="MINDS"
        description="Ideas, discussions and knowledge sharing. Ask questions, share what you learn and help others grow."
        icon={Lightbulb}
        actions={
          <Link href="/minds/new" className={buttonClassName()}>
            <Plus className="h-4 w-4" aria-hidden />
            Start a discussion
          </Link>
        }
      />

      <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Filter by category">
        <Link
          href="/minds"
          className={cn(
            'rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
            !category
              ? 'border-brand-400/40 bg-brand-500/15 text-white'
              : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white',
          )}
        >
          All
        </Link>
        {DISCUSSION_CATEGORIES.map((value) => (
          <Link
            key={value}
            href={`/minds?category=${value}`}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
              category === value
                ? 'border-brand-400/40 bg-brand-500/15 text-white'
                : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white',
            )}
          >
            {labelize(value)}
          </Link>
        ))}
      </div>

      {discussions.length === 0 ? (
        <EmptyState
          icon={Lightbulb}
          title={category ? `No ${labelize(category).toLowerCase()} posts yet` : 'No discussions yet'}
          description="Start the first conversation. Ask a question, share an idea, or post a useful resource."
          action={
            <Link href="/minds/new" className={buttonClassName({ size: 'sm' })}>
              <Plus className="h-4 w-4" aria-hidden />
              Start a discussion
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {discussions.map((item) => (
            <article key={item.id} className="surface surface-hover p-4 sm:p-5">
              <div className="flex items-start gap-4">
                <div className="flex w-12 shrink-0 flex-col items-center gap-0.5 pt-0.5 text-slate-300">
                  <ArrowUp className="h-4 w-4 text-amber-300" aria-hidden />
                  <span className="text-sm font-semibold">{item.discussion_votes?.length ?? 0}</span>
                  <span className="text-[10px] uppercase tracking-wider text-slate-500">votes</span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={DISCUSSION_CATEGORY_TONES[item.category] ?? 'neutral'}>{item.category}</Badge>
                    {item.accepted_reply_id ? (
                      <Badge tone="success">
                        <CheckCircle2 className="h-3 w-3" aria-hidden />
                        Answered
                      </Badge>
                    ) : null}
                  </div>
                  <Link href={`/minds/${item.id}`} className="group mt-2 block">
                    <h2 className="text-base font-semibold leading-snug text-white transition group-hover:text-amber-200">
                      {item.title}
                    </h2>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-400">
                      {truncate(item.body, 220)}
                    </p>
                  </Link>

                  {item.tags?.length ? (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {item.tags.map((tag) => (
                        <span key={tag} className="chip">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  ) : null}

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-2">
                      <Avatar src={item.author?.avatar_url} name={item.author?.display_name ?? 'Member'} size="xs" />
                      <Link href={`/u/${item.author?.username ?? ''}`} className="hover:text-slate-300">
                        {item.author?.display_name ?? 'Member'}
                      </Link>
                    </span>
                    <span>{formatRelative(item.created_at)}</span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden />
                      {item.discussion_replies?.length ?? 0} repl{(item.discussion_replies?.length ?? 0) === 1 ? 'y' : 'ies'}
                    </span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
