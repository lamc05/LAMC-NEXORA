import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowUp, CheckCircle2, Lightbulb, MessageSquare, Plus, Search } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { PageHeader } from '@/components/ui/page-header';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { buttonClassName } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { MindsSearch } from '@/components/minds/minds-search';
import {
  CategoriesPanel,
  ContributorsPanel,
  StatsRow,
  TagsPanel,
  TrendingPanel,
} from '@/components/minds/minds-panels';
import { DISCUSSION_CATEGORIES } from '@/lib/permissions';
import { DISCUSSION_CATEGORY_TONES, labelize } from '@/lib/labels';
import { cn, formatRelative, pluralize, truncate } from '@/lib/utils';
import {
  getCategoryCounts,
  getMindsStats,
  getTopContributors,
  getTopTags,
  isDiscussionSort,
  listDiscussions,
  SORT_LABELS,
  type DiscussionSort,
} from '@/lib/minds/queries';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'MINDS · Ideas and knowledge' };

export default async function MindsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string; tag?: string; sort?: string }>;
}) {
  const { supabase } = await requireProfile();
  const params = await searchParams;

  const category = (DISCUSSION_CATEGORIES as readonly string[]).includes(params.category ?? '')
    ? (params.category as string)
    : '';
  const query = (params.q ?? '').trim();
  const tag = (params.tag ?? '').trim().toLowerCase();
  const sort: DiscussionSort = isDiscussionSort(params.sort) ? params.sort : 'recent';

  const [stats, categories, contributors, tags, items] = await Promise.all([
    getMindsStats(supabase),
    getCategoryCounts(supabase),
    getTopContributors(supabase, 5),
    getTopTags(supabase, 10),
    listDiscussions(supabase, {
      q: query || null,
      category: category || null,
      tag: tag || null,
      sort,
      limit: 40,
    }),
  ]);

  const buildHref = (next: { category?: string; q?: string; tag?: string; sort?: string }) => {
    const search = new URLSearchParams();
    const nextCategory = next.category ?? category;
    const nextQuery = next.q ?? query;
    const nextTag = next.tag ?? tag;
    const nextSort = next.sort ?? sort;
    if (nextQuery) search.set('q', nextQuery);
    if (nextCategory) search.set('category', nextCategory);
    if (nextTag) search.set('tag', nextTag);
    if (nextSort !== 'recent') search.set('sort', nextSort);
    const qs = search.toString();
    return qs ? `/minds?${qs}` : '/minds';
  };

  const filtering = Boolean(query || category || tag || sort !== 'recent');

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

      <div className="space-y-6">
        <StatsRow
          stats={[
            { label: 'Discussions', value: stats.discussions, hint: `${stats.thisWeek} this week` },
            { label: 'Replies', value: stats.replies },
            { label: 'Upvotes', value: stats.votes },
            { label: 'Contributors', value: stats.members, hint: `${stats.resolved} resolved` },
          ]}
        />

        <MindsSearch initialQuery={query} />

        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter by category">
          <Link
            href={buildHref({ category: '' })}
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
              href={buildHref({ category: value })}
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
          <span className="ml-auto flex flex-wrap items-center gap-2">
            {(['recent', 'trending', 'top', 'unanswered', 'resolved'] as DiscussionSort[]).map((value) => (
              <Link
                key={value}
                href={buildHref({ sort: value })}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs font-medium transition',
                  sort === value
                    ? 'border-cyan-400/40 bg-cyan-500/15 text-white'
                    : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white',
                )}
              >
                {SORT_LABELS[value]}
              </Link>
            ))}
          </span>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div>
            {query ? (
              <p className="mb-3 flex flex-wrap items-center gap-2 text-sm text-slate-400">
                <Search className="h-4 w-4 text-slate-500" aria-hidden />
                {items.length > 0
                  ? `${items.length} ${pluralize(items.length, 'result')} for “${query}”`
                  : `No results for “${query}”`}
                {category ? <Badge tone="cyan">{labelize(category)}</Badge> : null}
                {tag ? <Badge tone="brand">#{tag}</Badge> : null}
              </p>
            ) : null}

            {items.length === 0 ? (
              <EmptyState
                icon={Lightbulb}
                title={
                  filtering
                    ? 'No discussions match these filters'
                    : category
                      ? `No ${labelize(category).toLowerCase()} posts yet`
                      : 'No discussions yet'
                }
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
                {items.map((item) => (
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
                            {item.tags.map((value) => (
                              <Link key={value} href={`/minds?tag=${encodeURIComponent(value)}`} className="chip hover:text-white">
                                #{value}
                              </Link>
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

          <aside className="space-y-4">
            <TrendingPanel items={items} />
            <CategoriesPanel counts={categories} active={category} total={stats.discussions} />
            <ContributorsPanel items={contributors} />
            <TagsPanel tags={tags} />
          </aside>
        </div>
      </div>
    </div>
  );
}
