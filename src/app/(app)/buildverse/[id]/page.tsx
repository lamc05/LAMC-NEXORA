import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import {
  Calendar,
  ExternalLink,
  FolderGit2,
  GitBranch,
  ListTodo,
  Lock,
  Pencil,
  Rocket,
  Users,
} from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { buttonClassName } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ProjectMembersPanel } from '@/components/buildverse/project-members';
import { canManageContent } from '@/lib/permissions';
import { PROJECT_STATUS_TONES, TASK_PRIORITY_TONES, TASK_STATUS_LABELS, TASK_STATUS_TONES } from '@/lib/labels';
import { formatDate, formatRelative, safeExternalUrl } from '@/lib/utils';
import type { ProjectWithRelations, Task } from '@/types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  return { title: `BUILDVERSE · ${(await params).id.slice(0, 8)}` };
}

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const { supabase, user, profile } = await requireProfile();

  const { data } = await supabase
    .from('projects')
    .select(
      '*, owner:profiles!projects_owner_id_fkey(id, username, display_name, avatar_url, role), project_members(user_id, role, added_by, joined_at, profile:profiles!project_members_user_id_fkey(id, username, display_name, avatar_url, role))',
    )
    .eq('id', id)
    .maybeSingle();
  if (!data) notFound();

  const project = data as unknown as ProjectWithRelations;
  const { data: tasksData } = await supabase
    .from('tasks')
    .select('id, owner_id, team_id, project_id, title, description, status, priority, due_date, completed_at, created_at, updated_at')
    .eq('project_id', id)
    .order('created_at', { ascending: false })
    .limit(50);
  const tasks = (tasksData ?? []) as unknown as Task[];

  const actor = { id: user.id, role: profile.role };
  const canManage = canManageContent(actor, project.owner_id);
  const repoUrl = safeExternalUrl(project.repo_url);
  const doneCount = tasks.filter((task) => task.status === 'done').length;

  return (
    <div className="animate-fade-up">
      <section className="surface relative overflow-hidden p-5 sm:p-7">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-r from-emerald-500/20 via-teal-500/10 to-cyan-500/10 blur-2xl" />
        <div className="relative">
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
            <Link href="/buildverse" className="hover:text-emerald-200">
              BUILDVERSE
            </Link>{' '}
            / {project.slug}
          </p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight text-white">
                {project.name}
                <Badge tone={PROJECT_STATUS_TONES[project.status] ?? 'neutral'}>{project.status}</Badge>
                {project.visibility === 'private' ? (
                  <Badge tone="warning">
                    <Lock className="h-3 w-3" aria-hidden />
                    Private
                  </Badge>
                ) : null}
              </h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                {project.owner ? (
                  <Link href={`/u/${project.owner.username}`} className="inline-flex items-center gap-2 hover:text-slate-300">
                    <Avatar src={project.owner.avatar_url} name={project.owner.display_name} size="xs" />
                    Owned by {project.owner.display_name}
                  </Link>
                ) : null}
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" aria-hidden />
                  Updated {formatRelative(project.updated_at)}
                </span>
                {project.language ? (
                  <span className="inline-flex items-center gap-1.5">
                    <GitBranch className="h-3.5 w-3.5" aria-hidden />
                    {project.language}
                  </span>
                ) : null}
              </div>
              {project.tags?.length ? (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {project.tags.map((tag) => (
                    <span key={tag} className="chip">
                      #{tag}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              {repoUrl ? (
                <a href={repoUrl} target="_blank" rel="noopener noreferrer nofollow" className={buttonClassName({ variant: 'secondary', size: 'sm' })}>
                  <ExternalLink className="h-4 w-4" aria-hidden />
                  Repository
                </a>
              ) : null}
              {canManage ? (
                <>
                  <Link href={`/buildverse/${project.id}/edit`} className={buttonClassName({ variant: 'secondary', size: 'sm' })}>
                    <Pencil className="h-4 w-4" aria-hidden />
                    Edit
                  </Link>
                  <Link href={`/showcase/new?project=${project.id}`} className={buttonClassName({ size: 'sm' })}>
                    <Rocket className="h-4 w-4" aria-hidden />
                    Publish to SHOWCASE
                  </Link>
                </>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          <Card className="p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <FolderGit2 className="h-4 w-4 text-emerald-300" aria-hidden />
              About this project
            </h2>
            {project.description ? (
              <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-slate-300">
                {project.description}
              </p>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                No description yet.{' '}
                {canManage ? (
                  <Link href={`/buildverse/${project.id}/edit`} className="link">
                    Add one
                  </Link>
                ) : null}
              </p>
            )}
            <p className="mt-4 text-xs text-slate-500">Created {formatDate(project.created_at)}</p>
          </Card>

          <Card className="p-5 sm:p-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                <ListTodo className="h-4 w-4 text-indigo-300" aria-hidden />
                Tasks
                <span className="text-xs font-normal text-slate-500">
                  {doneCount}/{tasks.length} done
                </span>
              </h2>
              <Link href={`/orbit?project=${project.id}`} className="text-xs text-slate-400 transition hover:text-white">
                Manage on the ORBIT board →
              </Link>
            </div>

            {tasks.length === 0 ? (
              <EmptyState
                icon={ListTodo}
                title="No tasks linked yet"
                description="Break the work into tasks on the ORBIT board and link them to this project."
                className="mt-4 border-0 bg-transparent py-6"
                action={
                  <Link href={`/orbit?project=${project.id}`} className={buttonClassName({ variant: 'secondary', size: 'sm' })}>
                    Open ORBIT
                  </Link>
                }
              />
            ) : (
              <ul className="mt-4 divide-y divide-white/[0.06]">
                {tasks.map((task) => (
                  <li key={task.id} className="flex flex-wrap items-center gap-2 py-3">
                    <span className="min-w-0 flex-1 truncate text-sm text-slate-200">{task.title}</span>
                    <Badge tone={TASK_PRIORITY_TONES[task.priority] ?? 'neutral'}>{task.priority}</Badge>
                    <Badge tone={TASK_STATUS_TONES[task.status] ?? 'neutral'}>
                      {TASK_STATUS_LABELS[task.status] ?? task.status}
                    </Badge>
                    {task.due_date ? <span className="text-xs text-slate-500">{task.due_date}</span> : null}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <aside className="min-w-0">
          <ProjectMembersPanel
            projectId={project.id}
            projectName={project.name}
            ownerId={project.owner_id}
            members={project.project_members ?? []}
            currentUser={{ id: user.id, role: profile.role }}
          />
          <p className="mt-4 flex items-center gap-2 px-1 text-xs text-slate-500">
            <Users className="h-3.5 w-3.5" aria-hidden />
            {project.project_members?.length ?? 0} collaborator{(project.project_members?.length ?? 0) === 1 ? '' : 's'}
          </p>
        </aside>
      </div>
    </div>
  );
}
