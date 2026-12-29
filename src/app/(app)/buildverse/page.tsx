import Link from 'next/link';
import type { Metadata } from 'next';
import { Code2, FolderGit2, Lock, Plus, Search } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { PageHeader } from '@/components/ui/page-header';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { buttonClassName } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { PROJECT_STATUS_TONES } from '@/lib/labels';
import { formatRelative, sanitizeSearchTerm, truncate } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'BUILDVERSE · Developer workspace' };

interface ProjectCardRow {
  id: string;
  name: string;
  slug: string;
  description: string;
  visibility: string;
  status: string;
  language: string | null;
  tags: string[];
  updated_at: string;
  owner: { username: string; display_name: string; avatar_url: string | null } | null;
  project_members: { user_id: string }[];
}

export default async function BuildversePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { supabase, user } = await requireProfile();
  const params = await searchParams;
  const rawQuery = typeof params.q === 'string' ? params.q : '';
  const q = sanitizeSearchTerm(rawQuery);

  let query = supabase
    .from('projects')
    .select(
      'id, name, slug, description, visibility, status, language, tags, updated_at, owner:profiles!projects_owner_id_fkey(username, display_name, avatar_url), project_members(user_id)',
    )
    .order('updated_at', { ascending: false })
    .limit(30);

  if (q.length >= 2) {
    query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%`);
  }

  const { data } = await query;
  const projects = (data ?? []) as unknown as ProjectCardRow[];

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Module 03"
        title="BUILDVERSE"
        description="Your developer workspace. Create coding projects, invite collaborators and keep repositories and tasks together."
        icon={Code2}
        actions={
          <Link href="/buildverse/new" className={buttonClassName()}>
            <Plus className="h-4 w-4" aria-hidden />
            New project
          </Link>
        }
      />

      <form action="/buildverse" method="get" role="search" className="relative mb-6 max-w-lg">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden />
        <input
          type="search"
          name="q"
          defaultValue={rawQuery}
          placeholder="Search projects by name or description..."
          aria-label="Search projects"
          className="input-base h-11 pl-10"
        />
      </form>

      {projects.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title={q ? `No projects match "${q}"` : 'No projects yet'}
          description={
            q
              ? 'Try a different word. You only see public projects, projects you belong to, and your own projects.'
              : 'Create your first project. Add a repository link, invite collaborators and publish it to SHOWCASE when it is ready.'
          }
          action={
            q ? (
              <Link href="/buildverse" className={buttonClassName({ variant: 'secondary', size: 'sm' })}>
                Clear search
              </Link>
            ) : (
              <Link href="/buildverse/new" className={buttonClassName({ size: 'sm' })}>
                <Plus className="h-4 w-4" aria-hidden />
                New project
              </Link>
            )
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {projects.map((project) => (
            <article key={project.id} className="surface surface-hover flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <Link href={`/buildverse/${project.id}`} className="group min-w-0">
                  <h2 className="truncate text-base font-semibold text-white transition group-hover:text-emerald-200">
                    {project.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">/{project.slug}</p>
                </Link>
                <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
                  <Badge tone={PROJECT_STATUS_TONES[project.status] ?? 'neutral'}>{project.status}</Badge>
                  {project.visibility === 'private' ? (
                    <Badge tone="warning">
                      <Lock className="h-3 w-3" aria-hidden />
                      Private
                    </Badge>
                  ) : null}
                </div>
              </div>

              <p className="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-400">
                {project.description || 'No description yet.'}
              </p>

              {project.tags?.length || project.language ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {project.language ? (
                    <span className="chip border-emerald-400/20 bg-emerald-500/10 text-emerald-200">{project.language}</span>
                  ) : null}
                  {project.tags?.map((tag) => (
                    <span key={tag} className="chip">
                      #{tag}
                    </span>
                  ))}
                </div>
              ) : null}

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3 text-xs text-slate-500">
                <span className="flex min-w-0 items-center gap-2">
                  <Avatar src={project.owner?.avatar_url} name={project.owner?.display_name ?? 'Owner'} size="xs" />
                  <span className="truncate">{project.owner?.display_name ?? 'Owner'}</span>
                </span>
                <span className="shrink-0">
                  {project.project_members?.length ?? 0} member{(project.project_members?.length ?? 0) === 1 ? '' : 's'} ·{' '}
                  {formatRelative(project.updated_at)}
                </span>
              </div>
              {project.project_members?.some((m) => m.user_id === user.id) ? (
                <p className="mt-2 truncate text-[11px] text-slate-500">{truncate(`You are a member of ${project.name}`, 60)}</p>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
