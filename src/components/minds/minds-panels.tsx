import Link from 'next/link';
import { Flame, MessageSquare, TrendingUp, Users } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { DISCUSSION_CATEGORY_TONES, labelize } from '@/lib/labels';
import { cn, formatRelative, truncate } from '@/lib/utils';
import { trendingScore, type ContributorRow, type DiscussionCardRow } from '@/lib/minds/queries';

export function TrendingPanel({
  items,
  title = 'Trending ideas',
}: {
  items: DiscussionCardRow[];
  title?: string;
}) {
  const ranked = [...items].sort((a, b) => trendingScore(b) - trendingScore(a)).slice(0, 5);

  return (
    <section className="surface p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
        <Flame className="h-4 w-4 text-amber-300" aria-hidden />
        {title}
      </h2>
      {ranked.length === 0 ? (
        <p className="mt-3 text-xs text-slate-500">No trending discussions yet.</p>
      ) : (
        <ol className="mt-4 space-y-3">
          {ranked.map((item, index) => (
            <li key={item.id} className="flex gap-3">
              <span className="mt-0.5 w-5 shrink-0 text-center text-xs font-semibold text-slate-600">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <Link href={`/minds/${item.id}`} className="group block">
                  <p className="truncate text-sm font-medium text-slate-200 transition group-hover:text-amber-200">
                    {item.title}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    <span className="text-amber-300/80">{item.discussion_votes.length} votes</span> ·{' '}
                    {item.discussion_replies.length} replies · {truncate(item.author?.display_name ?? 'Member', 18)}
                  </p>
                </Link>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function CategoriesPanel({
  counts,
  active,
  total,
}: {
  counts: { category: string; count: number }[];
  active?: string;
  total: number;
}) {
  return (
    <section className="surface p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
        <TrendingUp className="h-4 w-4 text-brand-300" aria-hidden />
        Topic categories
      </h2>
      <ul className="mt-3 space-y-1.5">
        {counts.map(({ category, count }) => {
          const isActive = active === category;
          return (
            <li key={category}>
              <Link
                href={`/minds?category=${category}`}
                className={cn(
                  'flex items-center justify-between rounded-xl px-3 py-2 text-sm transition',
                  isActive
                    ? 'bg-gradient-to-r from-brand-500/25 to-cyan-500/10 text-white'
                    : 'text-slate-400 hover:bg-white/[0.05] hover:text-white',
                )}
              >
                <span className="flex items-center gap-2">
                  <span
                    className={cn(
                      'h-1.5 w-1.5 rounded-full',
                      DISCUSSION_CATEGORY_TONES[category] === 'warning' && 'bg-amber-400',
                      DISCUSSION_CATEGORY_TONES[category] === 'cyan' && 'bg-cyan-400',
                      DISCUSSION_CATEGORY_TONES[category] === 'brand' && 'bg-brand-400',
                      DISCUSSION_CATEGORY_TONES[category] === 'success' && 'bg-emerald-400',
                    )}
                    aria-hidden
                  />
                  {labelize(category)}
                </span>
                <span className="text-xs text-slate-500">{count}</span>
              </Link>
            </li>
          );
        })}
        <li className="border-t border-white/[0.06] pt-2">
          <Link
            href="/minds"
            className={cn(
              'flex items-center justify-between rounded-xl px-3 py-2 text-sm transition',
              !active ? 'text-white' : 'text-slate-400 hover:text-white',
            )}
          >
            All discussions
            <span className="text-xs text-slate-500">{total}</span>
          </Link>
        </li>
      </ul>
    </section>
  );
}

export function ContributorsPanel({ items }: { items: ContributorRow[] }) {
  return (
    <section className="surface p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
        <Users className="h-4 w-4 text-cyan-300" aria-hidden />
        Top contributors
      </h2>
      {items.length === 0 ? (
        <p className="mt-3 text-xs text-slate-500">No contributors yet.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {items.map((person) => (
            <li key={person.id} className="flex items-center gap-3">
              <Avatar src={person.avatar_url} name={person.display_name} size="sm" />
              <div className="min-w-0 flex-1">
                <Link
                  href={`/u/${person.username}`}
                  className="block truncate text-sm font-medium text-slate-200 hover:text-white"
                >
                  {person.display_name}
                </Link>
                <p className="truncate text-[11px] text-slate-500">
                  {person.discussions} discussions · {person.replies} replies
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function TagsPanel({ tags }: { tags: { tag: string; count: number }[] }) {
  return (
    <section className="surface p-4 sm:p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
        <MessageSquare className="h-4 w-4 text-brand-300" aria-hidden />
        Popular tags
      </h2>
      {tags.length === 0 ? (
        <p className="mt-3 text-xs text-slate-500">No tags yet.</p>
      ) : (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {tags.map(({ tag, count }) => (
            <Link
              key={tag}
              href={`/minds?tag=${encodeURIComponent(tag)}`}
              className="chip transition hover:border-white/25 hover:text-white"
            >
              #{tag}
              <span className="text-slate-500">{count}</span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export function StatsRow({
  stats,
}: {
  stats: { label: string; value: string | number; hint?: string }[];
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {stats.map((stat) => (
        <div key={stat.label} className="surface surface-hover p-4">
          <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-500">{stat.label}</p>
          <p className="mt-2 text-2xl font-semibold text-white">{stat.value}</p>
          {stat.hint ? <p className="mt-1 text-xs text-slate-500">{stat.hint}</p> : null}
        </div>
      ))}
    </div>
  );
}

export function DiscussionMeta({ item }: { item: DiscussionCardRow }) {
  return (
    <span className="text-[11px] text-slate-500">
      {formatRelative(item.created_at)} · {item.discussion_replies.length} replies
    </span>
  );
}
