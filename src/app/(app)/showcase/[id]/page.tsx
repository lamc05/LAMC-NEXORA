import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { Eye, ExternalLink, FolderGit2, Heart, Pencil, Rocket, Star } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { buttonClassName } from '@/components/ui/button';
import { canManageContent, canFeatureShowcase } from '@/lib/permissions';
import { formatDate, formatRelative, safeExternalUrl } from '@/lib/utils';
import {
  ShowcaseDeleteButton,
  ShowcaseLikeButton,
  ShowcasePublishToggle,
} from '@/components/showcase/showcase-actions';
import type { ShowcaseWithRelations } from '@/types';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'SHOWCASE · Project' };

export default async function ShowcaseItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const { supabase, user, profile } = await requireProfile();
  const { data } = await supabase
    .from('showcase_items')
    .select(
      '*, owner:profiles!showcase_items_owner_id_fkey(id, username, display_name, avatar_url, role), project:projects!showcase_items_project_id_fkey(id, name, slug), showcase_likes(user_id)',
    )
    .eq('id', id)
    .maybeSingle();
  if (!data) notFound();

  const item = data as unknown as ShowcaseWithRelations;
  const isOwner = item.owner_id === user.id;
  const canManage = canManageContent({ id: user.id, role: profile.role }, item.owner_id);
  const liked = item.showcase_likes.some((like) => like.user_id === user.id);

  // Count a view once per visit when someone else opens a published item.
  let views = item.views;
  if (item.status === 'published' && !isOwner) {
    const { error } = await supabase.rpc('increment_showcase_views', { item_id: item.id });
    if (!error) views += 1;
  }

  const demoUrl = safeExternalUrl(item.demo_url);
  const repoUrl = safeExternalUrl(item.repo_url);
  const coverUrl = safeExternalUrl(item.cover_url);

  return (
    <div className="animate-fade-up">
      <div className="mb-4">
        <Link href="/showcase" className="text-sm text-slate-400 transition hover:text-white">
          ← Back to SHOWCASE
        </Link>
      </div>

      {item.status === 'draft' ? (
        <p className="mb-4 rounded-xl border border-amber-400/25 bg-amber-500/10 px-4 py-2.5 text-sm text-amber-100">
          This item is a draft. Only you and admins can see it until you publish it.
        </p>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          <article className="surface overflow-hidden">
            <div className="relative h-52 w-full bg-gradient-to-br from-rose-500/25 via-pink-500/15 to-purple-700/25 sm:h-72">
              {coverUrl ? (
                <Image
                  src={coverUrl}
                  alt={`${item.title} cover`}
                  width={1200}
                  height={600}
                  unoptimized
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center">
                  <Rocket className="h-14 w-14 text-white/20" aria-hidden />
                </div>
              )}
            </div>
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={item.status === 'published' ? 'success' : 'warning'}>{item.status}</Badge>
                {item.featured ? (
                  <Badge tone="warning">
                    <Star className="h-3 w-3 fill-amber-200" aria-hidden />
                    Featured
                  </Badge>
                ) : null}
                {item.tags?.map((tag) => (
                  <span key={tag} className="chip">
                    #{tag}
                  </span>
                ))}
              </div>

              <h1 className="mt-3 text-2xl font-semibold leading-tight tracking-tight text-white sm:text-3xl">
                {item.title}
              </h1>
              <p className="mt-2 text-base leading-relaxed text-slate-300">{item.tagline}</p>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                {item.owner ? (
                  <Link href={`/u/${item.owner.username}`} className="inline-flex items-center gap-2 text-slate-300 hover:text-white">
                    <Avatar src={item.owner.avatar_url} name={item.owner.display_name} size="xs" />
                    {item.owner.display_name}
                  </Link>
                ) : null}
                <span className="inline-flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5" aria-hidden />
                  {views} view{views === 1 ? '' : 's'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Heart className="h-3.5 w-3.5" aria-hidden />
                  {item.showcase_likes.length} like{item.showcase_likes.length === 1 ? '' : 's'}
                </span>
                <span>
                  {item.status === 'published' && item.published_at
                    ? `Published ${formatRelative(item.published_at)}`
                    : `Updated ${formatRelative(item.updated_at)}`}
                </span>
              </div>

              {item.description ? (
                <div className="mt-6 border-t border-white/[0.06] pt-5">
                  <h2 className="text-sm font-semibold text-white">About this project</h2>
                  <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-slate-300 sm:text-[15px]">
                    {item.description}
                  </p>
                </div>
              ) : null}

              <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/[0.06] pt-5">
                <ShowcaseLikeButton
                  itemId={item.id}
                  initialLiked={liked}
                  initialCount={item.showcase_likes.length}
                />
                {demoUrl ? (
                  <a
                    href={demoUrl}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className={buttonClassName({ variant: 'secondary' })}
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden />
                    Live demo
                  </a>
                ) : null}
                {repoUrl ? (
                  <a
                    href={repoUrl}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className={buttonClassName({ variant: 'secondary' })}
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden />
                    Repository
                  </a>
                ) : null}
              </div>
            </div>
          </article>
        </div>

        <aside className="space-y-4">
          {canManage ? (
            <Card className="p-5">
              <h2 className="text-sm font-semibold text-white">Manage this item</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  href={`/showcase/${item.id}/edit`}
                  className={buttonClassName({ variant: 'secondary', size: 'sm' })}
                >
                  <Pencil className="h-4 w-4" aria-hidden />
                  Edit
                </Link>
                <ShowcasePublishToggle itemId={item.id} status={item.status} />
              </div>
              <div className="mt-3">
                <ShowcaseDeleteButton itemId={item.id} />
              </div>
              {!canFeatureShowcase({ id: user.id, role: profile.role }) ? (
                <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
                  Admins can feature items to highlight them on the SHOWCASE page.
                </p>
              ) : null}
            </Card>
          ) : null}

          {item.project ? (
            <Card className="p-5">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                <FolderGit2 className="h-4 w-4 text-emerald-300" aria-hidden />
                BUILDVERSE project
              </h2>
              <Link href={`/buildverse/${item.project.id}`} className="mt-3 block text-sm font-medium text-slate-200 hover:text-white">
                {item.project.name} →
              </Link>
            </Card>
          ) : null}

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-white">Details</h2>
            <dl className="mt-3 space-y-3 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">Creator</dt>
                <dd className="mt-1">
                  {item.owner ? (
                    <Link href={`/u/${item.owner.username}`} className="inline-flex items-center gap-2 text-slate-200 hover:text-white">
                      <Avatar src={item.owner.avatar_url} name={item.owner.display_name} size="xs" />
                      {item.owner.display_name}
                    </Link>
                  ) : (
                    <span className="text-slate-400">Member</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">Created</dt>
                <dd className="mt-0.5 text-slate-200">{formatDate(item.created_at)}</dd>
              </div>
            </dl>
          </Card>
        </aside>
      </div>
    </div>
  );
}
