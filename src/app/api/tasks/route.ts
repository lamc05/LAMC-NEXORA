import { NextResponse } from 'next/server';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { firstIssue, normalizeOptional, normalizeUuid, taskCreateSchema } from '@/lib/validation';

export async function POST(req: Request) {
  return handle(async () => {
    const { supabase, user } = await getAuthed();
    const body = await readJson(req);
    const parsed = taskCreateSchema.safeParse(body);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));
    const data = parsed.data;

    const teamId = normalizeUuid(data.teamId);
    const projectId = normalizeUuid(data.projectId);

    if (teamId) {
      const { data: membership } = await supabase
        .from('team_members')
        .select('team_id')
        .eq('team_id', teamId)
        .eq('user_id', user.id)
        .maybeSingle();
      if (!membership) throw new ApiError(403, 'You must be a member of the team to add tasks to it.');
    }

    if (projectId) {
      const { data: projectData } = await supabase
        .from('projects')
        .select('id, owner_id, visibility')
        .eq('id', projectId)
        .maybeSingle();
      const project = projectData as { id: string; owner_id: string; visibility: string } | null;
      if (!project) throw new ApiError(404, 'That project does not exist.');
      if (project.visibility === 'private' && project.owner_id !== user.id) {
        const { data: membership } = await supabase
          .from('project_members')
          .select('project_id')
          .eq('project_id', projectId)
          .eq('user_id', user.id)
          .maybeSingle();
        if (!membership) throw new ApiError(403, 'You cannot link tasks to a private project you are not in.');
      }
    }

    const now = new Date().toISOString();
    const { data: task, error } = await supabase
      .from('tasks')
      .insert({
        owner_id: user.id,
        team_id: teamId,
        project_id: projectId,
        title: data.title,
        description: normalizeOptional(data.description) ?? '',
        status: data.status,
        priority: data.priority,
        due_date: normalizeOptional(data.dueDate),
        completed_at: data.status === 'done' ? now : null,
      })
      .select('id')
      .single();

    if (error || !task) {
      console.error('[tasks] create failed:', error?.message);
      throw new ApiError(400, 'Could not create the task. Try again.');
    }

    return NextResponse.json({ ok: true, id: (task as { id: string }).id }, { status: 201 });
  });
}
