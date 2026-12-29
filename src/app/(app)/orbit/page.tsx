import Link from 'next/link';
import type { Metadata } from 'next';
import { z } from 'zod';
import { ListTodo, Orbit, Users } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { PageHeader } from '@/components/ui/page-header';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { TaskForm } from '@/components/orbit/task-form';
import { TaskBoard, type BoardTask } from '@/components/orbit/task-board';
import { TeamCreateForm } from '@/components/orbit/team-panel';
import { buttonClassName } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'ORBIT · Teams and tasks' };

interface TeamRow {
  id: string;
  name: string;
  description: string;
  owner_id: string;
}

export default async function OrbitPage({
  searchParams,
}: {
  searchParams: Promise<{ team?: string; project?: string }>;
}) {
  const { supabase, user, profile } = await requireProfile();
  const params = await searchParams;

  const [teamsRes, membershipsRes, projectsRes] = await Promise.all([
    supabase.from('teams').select('id, name, description, owner_id').order('created_at', { ascending: false }).limit(30),
    supabase.from('team_members').select('team_id, role').eq('user_id', user.id),
    supabase
      .from('projects')
      .select('id, name')
      .eq('owner_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(30),
  ]);

  const teams = (teamsRes.data ?? []) as unknown as TeamRow[];
  const memberships = (membershipsRes.data ?? []) as unknown as { team_id: string; role: string }[];
  const myProjects = (projectsRes.data ?? []) as unknown as { id: string; name: string }[];
  const memberTeamIds = memberships.map((m) => m.team_id);

  const teamParam = typeof params.team === 'string' && z.string().uuid().safeParse(params.team).success ? params.team : '';
  const teamFilter = teams.some((team) => team.id === teamParam) ? teamParam : '';
  const projectParam =
    typeof params.project === 'string' && z.string().uuid().safeParse(params.project).success ? params.project : '';

  let projectFilter = '';
  let projectName = '';
  if (projectParam) {
    const { data: projectData } = await supabase
      .from('projects')
      .select('id, name')
      .eq('id', projectParam)
      .maybeSingle();
    const project = projectData as { id: string; name: string } | null;
    if (project) {
      projectFilter = project.id;
      projectName = project.name;
    }
  }

  let tasksQuery = supabase
    .from('tasks')
    .select(
      'id, owner_id, team_id, project_id, title, description, status, priority, due_date, team:teams!tasks_team_id_fkey(id, name), project:projects!tasks_project_id_fkey(id, name, slug)',
    )
    .order('created_at', { ascending: false })
    .limit(120);
  if (teamFilter) tasksQuery = tasksQuery.eq('team_id', teamFilter);
  if (projectFilter) tasksQuery = tasksQuery.eq('project_id', projectFilter);

  const { data: tasksData } = await tasksQuery;
  const tasks = (tasksData ?? []) as unknown as BoardTask[];

  const openCount = tasks.filter((task) => task.status !== 'done').length;

  function filterHref(teamId: string): string {
    const search = new URLSearchParams();
    if (teamId) search.set('team', teamId);
    if (projectFilter) search.set('project', projectFilter);
    const qs = search.toString();
    return qs ? `/orbit?${qs}` : '/orbit';
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Module 06"
        title="ORBIT"
        description="Teams, tasks and productivity. Plan work on a clear board, assign it to a team and link it to your BUILDVERSE projects."
        icon={Orbit}
        actions={
          <Link href="/orbit/teams" className={buttonClassName({ variant: 'secondary' })}>
            <Users className="h-4 w-4" aria-hidden />
            All teams
          </Link>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Link
          href={filterHref('')}
          className={cn(
            'rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
            !teamFilter
              ? 'border-indigo-400/40 bg-indigo-500/15 text-white'
              : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white',
          )}
        >
          All tasks
        </Link>
        {teams.map((team) => (
          <Link
            key={team.id}
            href={filterHref(team.id)}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-xs font-medium transition',
              teamFilter === team.id
                ? 'border-indigo-400/40 bg-indigo-500/15 text-white'
                : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white',
            )}
          >
            {team.name}
          </Link>
        ))}
        {projectFilter ? (
          <Link
            href={teamFilter ? `/orbit?team=${teamFilter}` : '/orbit'}
            className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/20"
          >
            Project: {projectName} ✕
          </Link>
        ) : null}
        <span className="ml-auto text-xs text-slate-500">
          {tasks.length} task{tasks.length === 1 ? '' : 's'} · {openCount} open
        </span>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <aside className="min-w-0 space-y-4 lg:order-2">
          <TaskForm
            teams={teams.map((team) => ({ id: team.id, name: team.name }))}
            projects={myProjects}
            defaultTeamId={teamFilter}
            defaultProjectId={projectFilter}
          />

          <Card className="p-4 sm:p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Users className="h-4 w-4 text-indigo-300" aria-hidden />
              Your teams
            </h2>
            {teams.length === 0 ? (
              <p className="mt-3 text-sm leading-relaxed text-slate-500">
                No teams yet. Create one below, then add people by username.
              </p>
            ) : (
              <ul className="mt-3 space-y-1.5">
                {teams.map((team) => (
                  <li key={team.id}>
                    <Link
                      href={`/orbit/teams/${team.id}`}
                      className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm text-slate-300 transition hover:bg-white/[0.05] hover:text-white"
                    >
                      <span className="truncate">{team.name}</span>
                      <span className="shrink-0 text-[11px] text-slate-500">
                        {team.owner_id === user.id ? 'Owner' : 'Member'}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <TeamCreateForm />
        </aside>

        <div className="min-w-0 lg:order-1">
          {tasks.length === 0 ? (
            <EmptyState
              icon={ListTodo}
              title={teamFilter || projectFilter ? 'No tasks match this filter' : 'No tasks yet'}
              description={
                teamFilter || projectFilter
                  ? 'Change the filter, or add a task with the form and it will appear on the board.'
                  : 'Add your first task. Use the form to set a priority, a due date, a team and a project.'
              }
            />
          ) : (
            <TaskBoard
              tasks={tasks}
              currentUser={{ id: user.id, role: profile.role }}
              memberTeamIds={memberTeamIds}
            />
          )}
        </div>
      </div>
    </div>
  );
}
