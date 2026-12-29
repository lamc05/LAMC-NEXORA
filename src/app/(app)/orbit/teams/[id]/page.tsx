import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { ListTodo, Orbit, Users } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { Avatar } from '@/components/ui/avatar';
import { EmptyState } from '@/components/ui/empty-state';
import { TaskBoard, type BoardTask } from '@/components/orbit/task-board';
import { TaskForm } from '@/components/orbit/task-form';
import { TeamMembersPanel } from '@/components/orbit/team-panel';
import { formatDate } from '@/lib/utils';
import type { TeamWithRelations } from '@/types';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'ORBIT · Team' };

export default async function TeamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const { supabase, user, profile } = await requireProfile();
  const { data } = await supabase
    .from('teams')
    .select(
      'id, owner_id, name, description, created_at, owner:profiles!teams_owner_id_fkey(id, username, display_name, avatar_url, role), team_members(user_id, role, joined_at, profile:profiles!team_members_user_id_fkey(id, username, display_name, avatar_url, role))',
    )
    .eq('id', id)
    .maybeSingle();
  if (!data) notFound();

  const team = data as unknown as TeamWithRelations;

  const [tasksRes, projectsRes] = await Promise.all([
    supabase
      .from('tasks')
      .select(
        'id, owner_id, team_id, project_id, title, description, status, priority, due_date, team:teams!tasks_team_id_fkey(id, name), project:projects!tasks_project_id_fkey(id, name, slug)',
      )
      .eq('team_id', id)
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('projects')
      .select('id, name')
      .eq('owner_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(30),
  ]);

  const tasks = (tasksRes.data ?? []) as unknown as BoardTask[];
  const myProjects = (projectsRes.data ?? []) as unknown as { id: string; name: string }[];
  const isOwner = team.owner_id === user.id;

  return (
    <div className="animate-fade-up">
      <div className="mb-4">
        <Link href="/orbit/teams" className="text-sm text-slate-400 transition hover:text-white">
          ← All teams
        </Link>
      </div>

      <section className="surface relative mb-5 overflow-hidden p-5 sm:p-7">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-r from-indigo-500/25 via-blue-500/10 to-violet-500/15 blur-2xl" />
        <div className="relative">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-indigo-300">ORBIT team</p>
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight text-white">
            <Orbit className="h-6 w-6 text-indigo-300" aria-hidden />
            {team.name}
          </h1>
          {team.description ? (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">{team.description}</p>
          ) : null}
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500">
            {team.owner ? (
              <Link href={`/u/${team.owner.username}`} className="inline-flex items-center gap-2 hover:text-slate-300">
                <Avatar src={team.owner.avatar_url} name={team.owner.display_name} size="xs" />
                Led by {team.owner.display_name}
              </Link>
            ) : null}
            <span>· {team.team_members?.length ?? 0} members</span>
            <span>· Created {formatDate(team.created_at)}</span>
            {isOwner ? <span className="chip border-brand-400/25 bg-brand-500/10 text-brand-200">Owner</span> : null}
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <aside className="min-w-0 space-y-4 lg:order-2">
          <TeamMembersPanel
            teamId={team.id}
            teamName={team.name}
            ownerId={team.owner_id}
            members={team.team_members ?? []}
            currentUser={{ id: user.id, role: profile.role }}
          />
          <TaskForm
            teams={[{ id: team.id, name: team.name }]}
            projects={myProjects}
            defaultTeamId={team.id}
            title={`New task for ${team.name}`}
          />
        </aside>

        <div className="min-w-0 lg:order-1">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
            <ListTodo className="h-4 w-4 text-indigo-300" aria-hidden />
            Team board
            <span className="text-xs font-normal text-slate-500">
              <Users className="mr-1 inline h-3 w-3" aria-hidden />
              visible to team members
            </span>
          </h2>
          {tasks.length === 0 ? (
            <EmptyState
              icon={ListTodo}
              title="No tasks in this team yet"
              description="Add the first task with the form. Every team member can see it and move it across the board."
            />
          ) : (
            <TaskBoard
              tasks={tasks}
              currentUser={{ id: user.id, role: profile.role }}
              memberTeamIds={[team.id]}
            />
          )}
        </div>
      </div>
    </div>
  );
}
