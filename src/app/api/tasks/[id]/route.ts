import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { canManageContent } from '@/lib/permissions';
import { firstIssue, normalizeOptional, normalizeUuid, taskUpdateSchema } from '@/lib/validation';

type AuthedSupabase = Awaited<ReturnType<typeof getAuthed>>['supabase'];

interface TaskRow {
  id: string;
  owner_id: string;
  team_id: string | null;
  project_id: string | null;
  status: string;
}

async function loadTaskAndActor(supabase: AuthedSupabase, userId: string, taskId: string) {
  const [{ data: taskData }, { data: meData }] = await Promise.all([
    supabase.from('tasks').select('id, owner_id, team_id, project_id, status').eq('id', taskId).maybeSingle(),
    supabase.from('profiles').select('id, role').eq('id', userId).single(),
  ]);
  const task = taskData as TaskRow | null;
  if (!task) throw new ApiError(404, 'That task does not exist, or you cannot access it.');
  const me = meData as { id: string; role: string } | null;
  return { task, actor: { id: userId, role: me?.role } };
}

async function isTeamMember(supabase: AuthedSupabase, teamId: string, userId: string): Promise<boolean> {
  const { data } = await supabase
    .from('team_members')
    .select('team_id')
    .eq('team_id', teamId)
    .eq('user_id', userId)
    .maybeSingle();
  return Boolean(data);
}

async function canSeeProject(supabase: AuthedSupabase, projectId: string, userId: string): Promise<boolean> {
  const { data } = await supabase
    .from('projects')
    .select('id, owner_id, visibility')
    .eq('id', projectId)
    .maybeSingle();
  const project = data as { id: string; owner_id: string; visibility: string } | null;
  if (!project) return false;
  if (project.visibility === 'public' || project.owner_id === userId) return true;
  const { data: member } = await supabase
    .from('project_members')
    .select('project_id')
    .eq('project_id', projectId)
    .eq('user_id', userId)
    .maybeSingle();
  return Boolean(member);
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid task id.');
    const { supabase, user } = await getAuthed();
    const { task, actor } = await loadTaskAndActor(supabase, user.id, id);
    const raw = await readJson(req);
    const parsed = taskUpdateSchema.safeParse(raw);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));
    const data = parsed.data;

    const isOwner = canManageContent(actor, task.owner_id);
    const memberOfTaskTeam = task.team_id ? await isTeamMember(supabase, task.team_id, user.id) : false;
    if (!isOwner && !memberOfTaskTeam) {
      throw new ApiError(403, 'Only the task owner, a team member or an admin can update this task.');
    }

    const update: Record<string, unknown> = {};
    if (data.title !== undefined) update.title = data.title;
    if (data.description !== undefined) update.description = normalizeOptional(data.description) ?? '';
    if (data.priority !== undefined) update.priority = data.priority;
    if (data.status !== undefined) {
      update.status = data.status;
      update.completed_at = data.status === 'done' ? new Date().toISOString() : null;
    }
    if (data.dueDate !== undefined) update.due_date = normalizeOptional(data.dueDate);

    if (data.teamId !== undefined) {
      const teamId = normalizeUuid(data.teamId);
      if (teamId) {
        const member = await isTeamMember(supabase, teamId, user.id);
        if (!member) throw new ApiError(403, 'You must be a member of the team to move a task into it.');
      }
      update.team_id = teamId;
    }

    if (data.projectId !== undefined) {
      const projectId = normalizeUuid(data.projectId);
      if (projectId) {
        if (projectId !== task.project_id) {
          const visible = await canSeeProject(supabase, projectId, user.id);
          if (!visible) throw new ApiError(403, 'You cannot link tasks to that project.');
        }
      }
      update.project_id = projectId;
    }

    if (Object.keys(update).length === 0) return NextResponse.json({ ok: true });

    const { error } = await supabase.from('tasks').update(update).eq('id', id);
    if (error) {
      console.error('[tasks] update failed:', error.message);
      throw new ApiError(400, 'Could not update the task.');
    }
    return NextResponse.json({ ok: true });
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid task id.');
    const { supabase, user } = await getAuthed();
    const { task, actor } = await loadTaskAndActor(supabase, user.id, id);
    if (!canManageContent(actor, task.owner_id)) {
      throw new ApiError(403, 'Only the task owner or an admin can delete this task.');
    }
    const { error } = await supabase.from('tasks').delete().eq('id', id);
    if (error) throw new ApiError(400, 'Could not delete the task.');
    return NextResponse.json({ ok: true });
  });
}
