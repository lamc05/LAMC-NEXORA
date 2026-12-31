/**
 * MINDS data layer — the single place that knows how discussions, replies and
 * votes are read. Server Components and API routes both go through here so the
 * feed, dashboard, search and trending views stay consistent.
 *
 * Everything runs through the user-scoped Supabase client, so RLS is always
 * applied. No service-role access is needed for reads.
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { DISCUSSION_CATEGORIES } from '@/lib/permissions';
import { sanitizeSearchTerm } from '@/lib/utils';

export const DISCUSSION_SELECT =
  'id, title, body, category, tags, accepted_reply_id, created_at, updated_at, author:profiles!discussions_author_id_fkey(id, username, display_name, avatar_url, role), discussion_replies(id), discussion_votes(user_id)';

export interface DiscussionCardRow {
  id: string;
  title: string;
  body: string;
  category: string;
  tags: string[];
  accepted_reply_id: string | null;
  created_at: string;
  updated_at: string;
  author: { id: string; username: string; display_name: string; avatar_url: string | null; role: string } | null;
  discussion_replies: { id: string }[];
  discussion_votes: { user_id: string }[];
}

export type DiscussionSort = 'recent' | 'trending' | 'top' | 'unanswered' | 'resolved';

export const DISCUSSION_SORTS: DiscussionSort[] = ['recent', 'trending', 'top', 'unanswered', 'resolved'];

export const SORT_LABELS: Record<DiscussionSort, string> = {
  recent: 'Latest',
  trending: 'Trending',
  top: 'Most upvoted',
  unanswered: 'Unanswered',
  resolved: 'Resolved',
};

export function isDiscussionSort(value: string | null | undefined): value is DiscussionSort {
  return Boolean(value && (DISCUSSION_SORTS as string[]).includes(value));
}

/**
 * Trending score: upvotes weigh more than replies, and a recency bonus keeps
 * fresh discussions visible. Computed in JS from the joined rows so the same
 * formula drives the dashboard, the feed and the search page.
 */
export function trendingScore(row: DiscussionCardRow): number {
  const ageDays = Math.max(0, (Date.now() - new Date(row.created_at).getTime()) / 86_400_000);
  const recency = Math.max(0, 14 - ageDays);
  return row.discussion_votes.length * 3 + row.discussion_replies.length * 2 + recency;
}

export interface ListDiscussionsOptions {
  q?: string | null;
  category?: string | null;
  tag?: string | null;
  sort?: DiscussionSort;
  authorId?: string | null;
  limit?: number;
}

export async function listDiscussions(
  supabase: SupabaseClient,
  options: ListDiscussionsOptions = {},
): Promise<DiscussionCardRow[]> {
  const { q, category, tag, sort = 'recent', authorId, limit = 40 } = options;
  const term = q ? sanitizeSearchTerm(q) : '';

  let query = supabase.from('discussions').select(DISCUSSION_SELECT);

  if (category && (DISCUSSION_CATEGORIES as readonly string[]).includes(category)) {
    query = query.eq('category', category);
  }
  if (tag) {
    query = query.contains('tags', [tag.toLowerCase()]);
  }
  if (authorId) {
    query = query.eq('author_id', authorId);
  }
  if (term) {
    query = query.or(`title.ilike.%${term}%,body.ilike.%${term}%`);
  }
  if (sort === 'recent' || sort === 'resolved') {
    query = query.order('created_at', { ascending: false });
  }
  if (sort === 'resolved') {
    query = query.not('accepted_reply_id', 'is', null);
  }

  const { data, error } = await query.limit(limit);
  if (error) throw new Error(error.message);

  let rows = (data ?? []) as unknown as DiscussionCardRow[];

  if (sort === 'top') {
    rows = [...rows].sort((a, b) => b.discussion_votes.length - a.discussion_votes.length);
  }
  if (sort === 'trending') {
    rows = [...rows].sort((a, b) => trendingScore(b) - trendingScore(a));
  }
  if (sort === 'unanswered') {
    rows = rows.filter((row) => row.discussion_replies.length === 0);
  }

  return rows;
}

export async function getDiscussionById(
  supabase: SupabaseClient,
  id: string,
): Promise<DiscussionCardRow | null> {
  const { data, error } = await supabase
    .from('discussions')
    .select(DISCUSSION_SELECT)
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as unknown as DiscussionCardRow | null) ?? null;
}

export interface MindsStats {
  discussions: number;
  replies: number;
  votes: number;
  members: number;
  resolved: number;
  thisWeek: number;
}

export async function getMindsStats(supabase: SupabaseClient): Promise<MindsStats> {
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
  const [discussions, replies, votes, members, resolved, thisWeek] = await Promise.all([
    supabase.from('discussions').select('id', { count: 'exact', head: true }),
    supabase.from('discussion_replies').select('id', { count: 'exact', head: true }),
    supabase.from('discussion_votes').select('discussion_id', { count: 'exact', head: true }),
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('discussions').select('id', { count: 'exact', head: true }).not('accepted_reply_id', 'is', null),
    supabase.from('discussions').select('id', { count: 'exact', head: true }).gte('created_at', weekAgo),
  ]);

  return {
    discussions: discussions.count ?? 0,
    replies: replies.count ?? 0,
    votes: votes.count ?? 0,
    members: members.count ?? 0,
    resolved: resolved.count ?? 0,
    thisWeek: thisWeek.count ?? 0,
  };
}

export interface CategoryCount {
  category: string;
  count: number;
}

export async function getCategoryCounts(supabase: SupabaseClient): Promise<CategoryCount[]> {
  const { data, error } = await supabase.from('discussions').select('category');
  if (error) throw new Error(error.message);

  const counts = new Map<string, number>();
  for (const row of (data ?? []) as { category: string }[]) {
    counts.set(row.category, (counts.get(row.category) ?? 0) + 1);
  }

  return DISCUSSION_CATEGORIES.map((category) => ({
    category,
    count: counts.get(category) ?? 0,
  }));
}

export interface TagCount {
  tag: string;
  count: number;
}

export async function getTopTags(supabase: SupabaseClient, limit = 12): Promise<TagCount[]> {
  const { data, error } = await supabase.from('discussions').select('tags');
  if (error) throw new Error(error.message);

  const counts = new Map<string, number>();
  for (const row of (data ?? []) as { tags: string[] | null }[]) {
    for (const tag of row.tags ?? []) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .slice(0, limit);
}

export interface ContributorRow {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  role: string;
  discussions: number;
  replies: number;
  votesReceived: number;
}

export async function getTopContributors(supabase: SupabaseClient, limit = 5): Promise<ContributorRow[]> {
  const [discussions, replies, votes] = await Promise.all([
    supabase.from('discussions').select('author_id'),
    supabase.from('discussion_replies').select('author_id'),
    supabase.from('discussion_votes').select('discussion_id, discussion:discussions!discussion_votes_discussion_id_fkey(author_id)'),
  ]);

  const tally = new Map<string, { discussions: number; replies: number; votesReceived: number }>();
  const bump = (id: string, key: 'discussions' | 'replies' | 'votesReceived') => {
    const entry = tally.get(id) ?? { discussions: 0, replies: 0, votesReceived: 0 };
    entry[key] += 1;
    tally.set(id, entry);
  };

  for (const row of (discussions.data ?? []) as { author_id: string }[]) bump(row.author_id, 'discussions');
  for (const row of (replies.data ?? []) as { author_id: string }[]) bump(row.author_id, 'replies');
  for (const row of (votes.data ?? []) as { discussion: { author_id: string }[] | null }[]) {
    const authorId = Array.isArray(row.discussion) ? row.discussion[0]?.author_id : null;
    if (authorId) bump(authorId, 'votesReceived');
  }

  const topIds = [...tally.entries()]
    .sort((a, b) => b[1].votesReceived - a[1].votesReceived || b[1].discussions - a[1].discussions)
    .slice(0, limit)
    .map(([id]) => id);

  if (topIds.length === 0) return [];

  const { data: profiles, error } = await supabase
    .from('profiles')
    .select('id, username, display_name, avatar_url, role')
    .in('id', topIds);
  if (error) throw new Error(error.message);

  const byId = new Map(
    ((profiles ?? []) as { id: string; username: string; display_name: string; avatar_url: string | null; role: string }[]).map(
      (profile) => [profile.id, profile],
    ),
  );

  return topIds
    .map((id) => {
      const profile = byId.get(id);
      const stats = tally.get(id) ?? { discussions: 0, replies: 0, votesReceived: 0 };
      if (!profile) return null;
      return { ...profile, ...stats };
    })
    .filter((row): row is ContributorRow => row !== null);
}
