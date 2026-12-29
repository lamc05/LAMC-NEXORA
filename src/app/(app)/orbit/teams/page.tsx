import Link from 'next/link';
import type { Metadata } from 'next';
import { Orbit, Users } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { PageHeader } from '@/components/ui/page-header';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { TeamCreateForm } from '@/components/orbit/team-panel';
import { formatDate, truncate } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'ORBIT · Teams' };

interface TeamCardRow {
  id: string;
  name: string;
  description: string;
  owner_id: string;
  created_at: string;
  team_members: { user_id: string; role: string }[];
}

export default async function TeamsPage() {
  const { supabase, user } = await requireProfile();
  const { data } = await supabase
    .from('teams')
    .select('id, name, description, owner_id, created_at, team_members(user_id, role)')
    .order('created_at', { ascending: false })
    .limit(50);
  const teams = (data ?? []) as unknown as TeamCardRow[];

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="ORBIT"
        title="Teams"
        description="Every team has its own members, roles and task board. You see only the teams you belong to."
        icon={Users}
        actions={
          <Link href="/orbit" className="text-sm text-slate-400 transition hover:text-white">
            ← Back to board
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          {teams.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No teams yet"
              description="Create your first team. Add members by username and give them the admin or member role."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {teams.map((team) => (
                <article key={team.id} className="surface surface-hover flex flex-col p-4 sm:p-5">
                  <Link href={`/orbit/teams/${team.id}`} className="group">
                    <h2 className="flex items-center gap-2 text-base font-semibold text-white transition group-hover:text-indigo-200">
                      <Orbit className="h-4 w-4 text-indigo-300" aria-hidden />
                      {team.name}
                    </h2>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-400">
                      {truncate(team.description || 'No description yet.', 120)}
                    </p>
                  </Link>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-3 text-xs text-slate-500">
                    <span>
                      {team.team_members?.length ?? 0} member{(team.team_members?.length ?? 0) === 1 ? '' : 's'} ·{' '}
                      {team.owner_id === user.id ? 'You own this team' : 'You are a member'}
                    </span>
                    <span>{formatDate(team.created_at)}</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-white">How teams work</h2>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-400">
              <li>Owners and team admins add or remove members.</li>
              <li>Members can move their team&apos;s tasks across the board.</li>
              <li>Only the task owner or a global admin can delete a task.</li>
            </ul>
          </Card>
          <TeamCreateForm />
        </aside>
      </div>
    </div>
  );
}
