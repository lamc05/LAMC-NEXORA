import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Eye, Heart, Plus, Rocket, Star } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { PageHeader } from '@/components/ui/page-header';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { buttonClassName } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { formatRelative } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'SHOWCASE · Portfolios' };

interface GalleryRow {
  id: string;
  title: string;
  tagline: string;
  cover_url: string | null;
  tags: string[];
  featured: boolean;
  views: number;
  published_at: string | null;
  owner: { username: string; display_name: string; avatar_url: string | null } | null;
  showcase_likes: { user_id: string }[];
}

interface MineRow {
  id: string;
  title: string;
  status: string;
  views: number;
  updated_at: string;
  showcase_likes: { user_id: string }[];
}

export default async function ShowcasePage() {
  const { supabase, user } = await requireProfile();

  const [publishedRes, mineRes] = await Promise.all([
    supabase
      .from('showcase_items')
      .select(
        'id, title, tagline, cover_url, tags, featured, views, published_at, owner:profiles!showcase_items_owner_id_fkey(username, display_name, avatar_url), showcase_likes(user_id)',
      )
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .limit(30),
    supabase
      .from('showcase_items')
      .select('id, title, status, views, updated_at, showcase_likes(user_id)')
      .eq('owner_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(20),
  ]);

  const items = (publishedRes.data ?? []) as unknown as GalleryRow[];
  const mine = (mineRes.data ?? []) as unknown as MineRow[];

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Module 05"
        title="SHOWCASE"
        description="Developer portfolios and project discovery. Publish your best work and get noticed by the community."
        icon={Rocket}
        actions={
          <Link href="/showcase/new" className={buttonClassName()}>
            <Plus className="h-4 w-4" aria-hidden />
            New showcase item
          </Link>
        }
      />

      {mine.length > 0 ? (
        <section className="surface mb-7 p-4 sm:p-5" aria-labelledby="my-work-heading">
          <h2 id="my-work-heading" className="text-sm font-semibold text-white">
            Your work
          </h2>
          <ul className="mt-3 divide-y divide-white/[0.06]">
            {mine.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center gap-2 py-2.5">
                <Link href={`/showcase/${item.id}`} className="min-w-0 flex-1 truncate text-sm font-medium text-slate-200 hover:text-white">
                  {item.title}
                </Link>
                <Badge tone={item.status === 'published' ? 'success' : 'warning'}>{item.status}</Badge>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Heart className="h-3.5 w-3.5" aria-hidden />
                  {item.showcase_likes?.length ?? 0}
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Eye className="h-3.5 w-3.5" aria-hidden />
                  {item.views}
                </span>
                <Link href={`/showcase/${item.id}/edit`} className="text-xs text-slate-400 transition hover:text-white">
                  Edit
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          icon={Rocket}
          title="Nothing published yet"
          description="Publish your first project. Add a cover, a clear tagline and links to the demo and repository."
          action={
            <Link href="/showcase/new" className={buttonClassName({ size: 'sm' })}>
              <Plus className="h-4 w-4" aria-hidden />
              New showcase item
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article key={item.id} className="surface surface-hover group flex flex-col overflow-hidden">
              <Link href={`/showcase/${item.id}`} className="block">
                <div className="relative h-40 w-full overflow-hidden bg-gradient-to-br from-rose-500/25 via-pink-500/15 to-purple-700/25">
                  {item.cover_url ? (
                    <Image
                      src={item.cover_url}
                      alt={`${item.title} cover`}
                      width={640}
                      height={360}
                      unoptimized
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <Rocket className="h-10 w-10 text-white/25 transition duration-500 group-hover:scale-110" aria-hidden />
                    </div>
                  )}
                  {item.featured ? (
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-amber-300/40 bg-amber-500/25 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-amber-100 backdrop-blur">
                      <Star className="h-3 w-3 fill-amber-200 text-amber-200" aria-hidden />
                      Featured
                    </span>
                  ) : null}
                </div>
              </Link>
              <div className="flex flex-1 flex-col p-4">
                <Link href={`/showcase/${item.id}`} className="group/title">
                  <h2 className="text-base font-semibold leading-snug text-white transition group-hover/title:text-rose-200">
                    {item.title}
                  </h2>
                </Link>
                <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-400">{item.tagline}</p>
                {item.tags?.length ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.tags.slice(0, 3).map((tag) => (
                      <span key={tag} className="chip">
                        #{tag}
                      </span>
                    ))}
                  </div>
                ) : null}
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-xs text-slate-500">
                  <span className="flex min-w-0 items-center gap-2">
                    <Avatar src={item.owner?.avatar_url} name={item.owner?.display_name ?? 'Member'} size="xs" />
                    <span className="truncate">{item.owner?.display_name ?? 'Member'}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="h-3.5 w-3.5" aria-hidden />
                      {item.showcase_likes?.length ?? 0}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" aria-hidden />
                      {item.views}
                    </span>
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-slate-600">
                  {item.published_at ? `Published ${formatRelative(item.published_at)}` : ''}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
