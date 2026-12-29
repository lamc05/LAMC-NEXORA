import Link from 'next/link';
import type { Metadata } from 'next';
import { Users } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { PageHeader } from '@/components/ui/page-header';
import { Avatar } from '@/components/ui/avatar';
import { EmptyState } from '@/components/ui/empty-state';
import { CommunityCreateForm, JoinButton } from '@/components/nexora/community-actions';
import type { CommunityWithMeta } from '@/types';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'NEXORA · Communities' };

export default async function CommunitiesPage() {
  const { supabase, user } = await requireProfile();

  const { data } = await supabase
    .from('communities')
    .select(
      'id, owner_id, slug, name, description, created_at, owner:profiles!communities_owner_id_fkey(id, username, display_name, avatar_url, role), community_members(user_id, role)',
    )
    .order('created_at', { ascending: false })
    .limit(50);

  const communities = (data ?? []) as unknown as CommunityWithMeta[];

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="NEXORA"
        title="Communities"
        description="Join spaces built around shared interests. Post inside a community to reach the right people."
        icon={Users}
        actions={
          <Link href="/nexora" className="text-sm text-slate-400 transition hover:text-white">
            ← Back to feed
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-4">
          {communities.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No communities yet"
              description="Create the first community for your topic, tool or team."
              className="lg:hidden"
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {communities.map((community) => {
                const isMember = community.community_members.some((m) => m.user_id === user.id);
                const isOwner = community.owner_id === user.id;
                return (
                  <article key={community.id} className="surface surface-hover flex flex-col p-4 sm:p-5">
                    <Link href={`/nexora/communities/${community.slug}`} className="group">
                      <h2 className="text-base font-semibold text-white transition group-hover:text-brand-200">
                        {community.name}
                      </h2>
                      <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-slate-400">
                        {community.description || 'No description yet.'}
                      </p>
                    </Link>
                    <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                      {community.owner ? (
                        <Link href={`/u/${community.owner.username}`} className="inline-flex items-center gap-2 hover:text-slate-300">
                          <Avatar src={community.owner.avatar_url} name={community.owner.display_name} size="xs" />
                          <span>{community.owner.display_name}</span>
                        </Link>
                      ) : null}
                      <span>·</span>
                      <span>
                        {community.community_members.length} member{community.community_members.length === 1 ? '' : 's'}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
                      <Link href={`/nexora/communities/${community.slug}`} className="text-xs text-slate-400 transition hover:text-white">
                        Open community →
                      </Link>
                      {isOwner ? (
                        <span className="chip border-brand-400/25 bg-brand-500/10 text-brand-200">Owner</span>
                      ) : (
                        <JoinButton communityId={community.id} initialJoined={isMember} />
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <CommunityCreateForm />
        </aside>
      </div>

      {communities.length === 0 ? (
        <div className="hidden lg:block">
          <EmptyState
            icon={Users}
            title="No communities yet"
            description="Use the form to create the first community."
            className="mt-4"
          />
        </div>
      ) : null}
    </div>
  );
}
