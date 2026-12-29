import Link from 'next/link';
import type { Metadata } from 'next';
import { Search } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { MODULES } from '@/lib/modules';
import { PageHeader } from '@/components/ui/page-header';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { formatRelative, sanitizeSearchTerm, truncate } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Search' };

interface PersonRow {
  id: string;
  username: string;
  display_name: string;
  headline: string | null;
  avatar_url: string | null;
}
interface PostRow {
  id: string;
  body: string;
  created_at: string;
  author: { username: string; display_name: string } | null;
}
interface ProjectRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  status: string;
  language: string | null;
}
interface DiscussionRow {
  id: string;
  title: string;
  category: string;
  created_at: string;
}
interface ShowcaseRow {
  id: string;
  title: string;
  tagline: string;
}

function ResultSection({ title, count, children }: { title: string; count: number; children: React.ReactNode }) {
  if (count === 0) return null;
  return (
    <section className="surface p-5">
      <h2 className="mb-3 text-sm font-semibold text-white">
        {title} <span className="ml-1 text-xs font-normal text-slate-500">{count}</span>
      </h2>
      {children}
    </section>
  );
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { supabase } = await requireProfile();
  const params = await searchParams;
  const rawQuery = typeof params.q === 'string' ? params.q : '';
  const q = sanitizeSearchTerm(rawQuery);
  const pattern = `%${q}%`;

  let people: PersonRow[] = [];
  let posts: PostRow[] = [];
  let projects: ProjectRow[] = [];
  let discussions: DiscussionRow[] = [];
  let showcase: ShowcaseRow[] = [];

  if (q.length >= 2) {
    const [peopleRes, postsRes, projectsRes, discussionsRes, showcaseRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, username, display_name, headline, avatar_url')
        .or(`username.ilike.${pattern},display_name.ilike.${pattern},headline.ilike.${pattern}`)
        .limit(6),
      supabase
        .from('posts')
        .select('id, body, created_at, author:profiles!posts_author_id_fkey(username, display_name)')
        .ilike('body', pattern)
        .order('created_at', { ascending: false })
        .limit(5),
      supabase
        .from('projects')
        .select('id, name, slug, description, status, language')
        .or(`name.ilike.${pattern},description.ilike.${pattern}`)
        .order('updated_at', { ascending: false })
        .limit(6),
      supabase
        .from('discussions')
        .select('id, title, category, created_at')
        .or(`title.ilike.${pattern},body.ilike.${pattern}`)
        .order('created_at', { ascending: false })
        .limit(6),
      supabase
        .from('showcase_items')
        .select('id, title, tagline')
        .eq('status', 'published')
        .or(`title.ilike.${pattern},tagline.ilike.${pattern}`)
        .limit(6),
    ]);
    people = (peopleRes.data ?? []) as unknown as PersonRow[];
    posts = (postsRes.data ?? []) as unknown as PostRow[];
    projects = (projectsRes.data ?? []) as unknown as ProjectRow[];
    discussions = (discussionsRes.data ?? []) as unknown as DiscussionRow[];
    showcase = (showcaseRes.data ?? []) as unknown as ShowcaseRow[];
  }

  const total = people.length + posts.length + projects.length + discussions.length + showcase.length;
  const searched = q.length >= 2;

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Search"
        description="Find people, posts, projects, discussions and showcase items across all modules."
        icon={Search}
      />

      <form action="/search" method="get" role="search" className="relative mb-7 max-w-2xl">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden />
        <input
          type="search"
          name="q"
          defaultValue={rawQuery}
          placeholder="Search for people, projects, ideas..."
          aria-label="Search query"
          className="input-base h-12 pl-10 text-base"
          autoFocus
        />
      </form>

      {!searched ? (
        <div className="space-y-6">
          <p className="text-sm text-slate-400">
            Type at least 2 characters to search. Or jump straight to a module:
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((module) => {
              const Icon = module.icon;
              return (
                <Link key={module.key} href={module.href} className="surface surface-hover flex items-center gap-3 p-4">
                  <span className={`inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${module.gradient} text-white`}>
                    <Icon className="h-4 w-4" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold tracking-wide text-white">{module.name}</p>
                    <p className="truncate text-xs text-slate-500">{module.tagline}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      ) : total === 0 ? (
        <EmptyState
          icon={Search}
          title={`No results for "${q}"`}
          description="Try a shorter word, a different spelling, or search for a username or tag."
        />
      ) : (
        <div className="space-y-4">
          <ResultSection title="People" count={people.length}>
            <ul className="divide-y divide-white/[0.06]">
              {people.map((person) => (
                <li key={person.id}>
                  <Link href={`/u/${person.username}`} className="flex items-center gap-3 py-3 transition hover:opacity-90">
                    <Avatar src={person.avatar_url} name={person.display_name} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white">{person.display_name}</p>
                      <p className="truncate text-xs text-slate-500">
                        @{person.username}
                        {person.headline ? ` · ${person.headline}` : ''}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </ResultSection>

          <ResultSection title="Projects" count={projects.length}>
            <ul className="divide-y divide-white/[0.06]">
              {projects.map((project) => (
                <li key={project.id}>
                  <Link href={`/buildverse/${project.id}`} className="block py-3 transition hover:opacity-90">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-white">
                      {project.name}
                      <Badge tone={project.status === 'active' ? 'success' : 'neutral'}>{project.status}</Badge>
                      {project.language ? <span className="chip">{project.language}</span> : null}
                    </p>
                    <p className="mt-1 text-sm text-slate-400">{truncate(project.description || 'No description yet.', 140)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </ResultSection>

          <ResultSection title="Discussions in MINDS" count={discussions.length}>
            <ul className="divide-y divide-white/[0.06]">
              {discussions.map((item) => (
                <li key={item.id}>
                  <Link href={`/minds/${item.id}`} className="flex items-center gap-3 py-3 transition hover:opacity-90">
                    <Badge tone="warning">{item.category}</Badge>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-white">{item.title}</p>
                      <p className="text-xs text-slate-500">{formatRelative(item.created_at)}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </ResultSection>

          <ResultSection title="Posts in NEXORA" count={posts.length}>
            <ul className="divide-y divide-white/[0.06]">
              {posts.map((post) => (
                <li key={post.id}>
                  <Link href={`/nexora#post-${post.id}`} className="block py-3 transition hover:opacity-90">
                    <p className="text-sm text-slate-200">{truncate(post.body, 180)}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {post.author?.display_name ?? 'Member'} · {formatRelative(post.created_at)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </ResultSection>

          <ResultSection title="SHOWCASE" count={showcase.length}>
            <ul className="divide-y divide-white/[0.06]">
              {showcase.map((item) => (
                <li key={item.id}>
                  <Link href={`/showcase/${item.id}`} className="block py-3 transition hover:opacity-90">
                    <p className="text-sm font-medium text-white">{item.title}</p>
                    <p className="mt-0.5 text-sm text-slate-400">{truncate(item.tagline, 120)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </ResultSection>
        </div>
      )}
    </div>
  );
}
