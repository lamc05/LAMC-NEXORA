import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MessagesSquare, Users } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { Avatar } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PostComposer } from '@/components/nexora/post-composer';
import { PostCard } from '@/components/nexora/post-card';
import { JoinButton } from '@/components/nexora/community-actions';
import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/utils';
import type { CommunityWithMeta, PostWithRelations, PublicProfile } from '@/types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  return { title: `NEXORA · ${(await params).slug}` };
}

interface MemberRow {
  user_id: string;
  role: string;
  profile: PublicProfile | null;
}

export default async function CommunityPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { supabase, user, profile } = await requireProfile();

  const { data } = await supabase
    .from('communities')
    .select(
      'id, owner_id, slug, name, description, created_at, owner:profiles!communities_owner_id_fkey(id, username, display_name, avatar_url, role), community_members(user_id, role)',
    )
    .eq('slug', slug.toLowerCase())
    .maybeSingle();
  if (!data) notFound();
  const community = data as unknown as CommunityWithMeta;

  const [postsRes, membersRes] = await Promise.all([
    supabase
      .from('posts')
      .select(
        'id, author_id, community_id, body, tags, created_at, updated_at, author:profiles!posts_author_id_fkey(id, username, display_name, avatar_url, role), community:communities!posts_community_id_fkey(id, name, slug), post_likes(user_id), post_comments(id, post_id, author_id, body, created_at, author:profiles!post_comments_author_id_fkey(id, username, display_name, avatar_url, role))',
      )
      .eq('community_id', community.id)
      .order('created_at', { ascending: false })
      .limit(30),
    supabase
      .from('community_members')
      .select('user_id, role, profile:profiles!community_members_user_id_fkey(id, username, display_name, avatar_url, role)')
      .eq('community_id', community.id)
      .order('joined_at', { ascending: true })
      .limit(30),
  ]);

  const posts = (postsRes.data ?? []) as unknown as PostWithRelations[];
  const members = (membersRes.data ?? []) as unknown as MemberRow[];
  const isMember = community.community_members.some((m) => m.user_id === user.id);
  const isOwner = community.owner_id === user.id;

  return (
    <div className="animate-fade-up">
      <section className="surface relative overflow-hidden p-5 sm:p-7">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-r from-fuchsia-500/20 via-brand-500/15 to-cyan-500/10 blur-2xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-300">
              <Link href="/nexora/communities" className="hover:text-brand-200">
                Communities
              </Link>{' '}
              / {community.slug}
            </p>
            <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight text-white">
              {community.name}
              {isOwner ? <Badge tone="brand">Owner</Badge> : isMember ? <Badge tone="cyan">Member</Badge> : null}
            </h1>
            {community.description ? (
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">{community.description}</p>
            ) : null}
            <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500">
              {community.owner ? (
                <Link href={`/u/${community.owner.username}`} className="inline-flex items-center gap-2 hover:text-slate-300">
                  <Avatar src={community.owner.avatar_url} name={community.owner.display_name} size="xs" />
                  Started by {community.owner.display_name}
                </Link>
              ) : null}
              <span>· {community.community_members.length} members</span>
              <span>· Created {formatDate(community.created_at)}</span>
            </div>
          </div>
          {!isOwner ? (
            <div className="shrink-0">
              <JoinButton communityId={community.id} initialJoined={isMember} size="md" />
            </div>
          ) : null}
        </div>
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0 space-y-4">
          {isMember ? (
            <PostComposer fixedCommunityId={community.id} placeholder={`Post in ${community.name}...`} />
          ) : (
            <p className="surface px-4 py-3 text-sm text-slate-400">
              Join this community to post in it. You can still read every post.
            </p>
          )}

          {posts.length === 0 ? (
            <EmptyState
              icon={MessagesSquare}
              title="No posts in this community yet"
              description={isMember ? 'Start the conversation with the first post.' : 'Join and share the first post.'}
            />
          ) : (
            posts.map((post) => (
              <PostCard key={post.id} post={post} currentUser={{ id: user.id, role: profile.role }} />
            ))
          )}
        </div>

        <aside>
          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Users className="h-4 w-4 text-fuchsia-300" aria-hidden />
              Members
            </h2>
            <ul className="mt-3 space-y-2.5">
              {members.map((member) => (
                <li key={member.user_id}>
                  <Link href={`/u/${member.profile?.username ?? ''}`} className="flex items-center gap-2.5 rounded-lg px-1 py-1 transition hover:bg-white/[0.04]">
                    <Avatar src={member.profile?.avatar_url} name={member.profile?.display_name ?? 'Member'} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm text-slate-200">{member.profile?.display_name ?? 'Member'}</p>
                      <p className="truncate text-xs capitalize text-slate-500">{member.role}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  );
}
