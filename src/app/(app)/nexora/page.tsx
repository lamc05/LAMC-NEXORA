import Link from 'next/link';
import type { Metadata } from 'next';
import { MessagesSquare, Sparkles, Users } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { PageHeader } from '@/components/ui/page-header';
import { Card } from '@/components/ui/card';
import { buttonClassName } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { PostComposer } from '@/components/nexora/post-composer';
import { PostCard } from '@/components/nexora/post-card';
import { truncate } from '@/lib/utils';
import type { PostWithRelations } from '@/types';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'NEXORA · Creator social' };

interface CommunityMini {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export default async function NexoraPage() {
  const { supabase, user, profile } = await requireProfile();

  const [postsRes, communitiesRes, membershipsRes] = await Promise.all([
    supabase
      .from('posts')
      .select(
        'id, author_id, community_id, body, tags, created_at, updated_at, author:profiles!posts_author_id_fkey(id, username, display_name, avatar_url, role), community:communities!posts_community_id_fkey(id, name, slug), post_likes(user_id), post_comments(id, post_id, author_id, body, created_at, author:profiles!post_comments_author_id_fkey(id, username, display_name, avatar_url, role))',
      )
      .order('created_at', { ascending: false })
      .limit(30),
    supabase
      .from('communities')
      .select('id, name, slug, description')
      .order('created_at', { ascending: false })
      .limit(8),
    supabase.from('community_members').select('community_id').eq('user_id', user.id),
  ]);

  const posts = (postsRes.data ?? []) as unknown as PostWithRelations[];
  const communities = (communitiesRes.data ?? []) as unknown as CommunityMini[];
  const myIds = new Set(((membershipsRes.data ?? []) as { community_id: string }[]).map((m) => m.community_id));
  const joinable = communities.filter((c) => myIds.has(c.id)).map((c) => ({ id: c.id, name: c.name }));

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Module 01"
        title="NEXORA"
        description="The creator social ecosystem. Share updates, grow a following and build communities with other creators."
        icon={Sparkles}
        actions={
          <Link href="/nexora/communities" className={buttonClassName({ variant: 'secondary' })}>
            <Users className="h-4 w-4" aria-hidden />
            Communities
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-4">
          <PostComposer communities={joinable} />

          {posts.length === 0 ? (
            <EmptyState
              icon={MessagesSquare}
              title="The feed is quiet"
              description="Be the first to share an update. Your post will show up here for the whole community."
            />
          ) : (
            posts.map((post) => (
              <PostCard key={post.id} post={post} currentUser={{ id: user.id, role: profile.role }} />
            ))
          )}
        </div>

        <aside className="space-y-4">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Users className="h-4 w-4 text-fuchsia-300" aria-hidden />
              Communities
            </h2>
            {communities.length === 0 ? (
              <p className="mt-3 text-sm leading-relaxed text-slate-500">
                No communities yet. Create the first one and invite people to join.
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {communities.map((community) => (
                  <li key={community.id}>
                    <Link href={`/nexora/communities/${community.slug}`} className="group block">
                      <p className="text-sm font-medium text-slate-200 transition group-hover:text-white">
                        {community.name}
                        {myIds.has(community.id) ? (
                          <span className="ml-2 text-[10px] font-medium uppercase tracking-wider text-cyan-300">Joined</span>
                        ) : null}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                        {truncate(community.description || 'Community', 80)}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/nexora/communities" className="link mt-4 inline-block text-sm">
              Explore communities →
            </Link>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-white">Your profile</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Your creator profile is shared across every module.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <Link href={`/u/${profile.username}`} className={buttonClassName({ variant: 'secondary', size: 'sm' })}>
                View my profile
              </Link>
              <Link href="/settings" className={buttonClassName({ variant: 'ghost', size: 'sm' })}>
                Edit profile
              </Link>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
