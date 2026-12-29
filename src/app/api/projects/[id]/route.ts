import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { notify } from '@/lib/notifications';
import { canManageContent, canManageMembers, PROJECT_MEMBER_ROLES } from '@/lib/permissions';
import { parseTags, slugify, uniqueSlug } from '@/lib/utils';
import {
  firstIssue,
  normalizeOptional,
  projectMemberSchema,
  projectUpdateSchema,
  usernameSchema,
} from '@/lib/validation';

type AuthedSupabase = Awaited<ReturnType<typeof getAuthed>>['supabase'];

interface ProjectRow {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
}

async function loadProjectAndActor(supabase: AuthedSupabase, userId: string, projectId: string) {
  const [{ data: projectData }, { data: meData }] = await Promise.all([
    supabase.from('projects').select('id, owner_id, name, slug').eq('id', projectId).maybeSingle(),
    supabase.from('profiles').select('id, role, display_name').eq('id', userId).single(),
  ]);
  const project = projectData as ProjectRow | null;
  if (!project) throw new ApiError(404, 'That project does not exist, or you cannot access it.');
  const me = meData as { id: string; role: string; display_name: string } | null;
  return { project, me, actor: { id: userId, role: me?.role } };
}

const memberActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('add_member'), username: usernameSchema, role: z.enum(PROJECT_MEMBER_ROLES).optional() }),
  z.object({ action: z.literal('remove_member'), userId: z.string().uuid('Invalid member id.') }),
]);

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid project id.');
    const { supabase, user } = await getAuthed();
    const { project, me, actor } = await loadProjectAndActor(supabase, user.id, id);
    const raw = await readJson(req);
    const parsed = memberActionSchema.safeParse(raw);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));

    if (parsed.data.action === 'add_member') {
      if (!canManageMembers(actor, project.owner_id)) {
        throw new ApiError(403, 'Only the project owner or an admin can add members.');
      }
      const memberParsed = projectMemberSchema.safeParse({
        username: parsed.data.username,
        role: parsed.data.role ?? 'member',
      });
      if (!memberParsed.success) throw new ApiError(400, firstIssue(memberParsed.error));

      const { data: targetData } = await supabase
        .from('profiles')
        .select('id, username, display_name')
        .eq('username', memberParsed.data.username)
        .maybeSingle();
      const target = targetData as { id: string; username: string; display_name: string } | null;
      if (!target) throw new ApiError(404, 'No member with that username exists.');
      if (target.id === project.owner_id) throw new ApiError(400, 'The project owner is already on this project.');

      const { data: existing } = await supabase
        .from('project_members')
        .select('user_id')
        .eq('project_id', id)
        .eq('user_id', target.id)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from('project_members')
          .update({ role: memberParsed.data.role })
          .eq('project_id', id)
          .eq('user_id', target.id);
        if (error) throw new ApiError(400, 'Could not update the member role.');
        return NextResponse.json({ ok: true, updated: true });
      }

      const { error } = await supabase.from('project_members').insert({
        project_id: id,
        user_id: target.id,
        role: memberParsed.data.role,
        added_by: user.id,
      });
      if (error) {
        console.error('[projects] add member failed:', error.message);
        throw new ApiError(400, 'Could not add the member. Try again.');
      }

      if (me) {
        await notify({
          userId: target.id,
          actorId: user.id,
          type: 'project_invite',
          title: `${me.display_name} added you to ${project.name}`,
          body: `You joined as ${memberParsed.data.role}.`,
          link: `/buildverse/${project.id}`,
        });
      }
      return NextResponse.json({ ok: true });
    }

    // remove_member
    const targetId = parsed.data.userId;
    const isSelf = targetId === user.id;
    if (!canManageMembers(actor, project.owner_id) && !isSelf) {
      throw new ApiError(403, 'Only the project owner or an admin can remove members.');
    }
    if (targetId === project.owner_id) {
      throw new ApiError(400, 'The project owner cannot be removed from the project.');
    }
    const { error } = await supabase
      .from('project_members')
      .delete()
      .eq('project_id', id)
      .eq('user_id', targetId);
    if (error) throw new ApiError(400, 'Could not remove the member.');
    return NextResponse.json({ ok: true });
  });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid project id.');
    const { supabase, user } = await getAuthed();
    const { project, actor } = await loadProjectAndActor(supabase, user.id, id);
    if (!canManageContent(actor, project.owner_id)) {
      throw new ApiError(403, 'Only the project owner or an admin can edit this project.');
    }

    const raw = await readJson(req);
    const parsed = projectUpdateSchema.safeParse(raw);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));
    const data = parsed.data;

    const update: Record<string, unknown> = {};
    if (data.name !== undefined) update.name = data.name;
    if (data.slug !== undefined && data.slug.trim() !== '') {
      let slug = slugify(data.slug);
      if (!slug) throw new ApiError(400, 'Slug must contain letters or numbers.');
      if (slug !== project.slug) {
        const { data: clash } = await supabase
          .from('projects')
          .select('id')
          .eq('owner_id', user.id)
          .eq('slug', slug)
          .neq('id', id)
          .maybeSingle();
        if (clash) slug = uniqueSlug(slug);
        update.slug = slug;
      }
    }
    if (data.description !== undefined) update.description = normalizeOptional(data.description) ?? '';
    if (data.visibility !== undefined) update.visibility = data.visibility;
    if (data.status !== undefined) update.status = data.status;
    if (data.language !== undefined) update.language = normalizeOptional(data.language);
    if (data.repoUrl !== undefined) update.repo_url = normalizeOptional(data.repoUrl);
    if (data.tags !== undefined) update.tags = parseTags(data.tags);

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ ok: true });
    }

    const { error } = await supabase.from('projects').update(update).eq('id', id);
    if (error) {
      console.error('[projects] update failed:', error.message);
      throw new ApiError(400, 'Could not update the project. Try again.');
    }
    return NextResponse.json({ ok: true });
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid project id.');
    const { supabase, user } = await getAuthed();
    const { project, actor } = await loadProjectAndActor(supabase, user.id, id);
    if (!canManageContent(actor, project.owner_id)) {
      throw new ApiError(403, 'Only the project owner or an admin can delete this project.');
    }
    const { error } = await supabase.from('projects').delete().eq('id', id);
    if (error) throw new ApiError(400, 'Could not delete the project.');
    return NextResponse.json({ ok: true });
  });
}
