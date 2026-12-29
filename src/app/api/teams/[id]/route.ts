import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { notify } from '@/lib/notifications';
import { canManageContent } from '@/lib/permissions';
import { firstIssue, normalizeOptional, teamMemberSchema, teamUpdateSchema, usernameSchema } from '@/lib/validation';

type AuthedSupabase = Awaited<ReturnType<typeof getAuthed>>['supabase'];

interface TeamRow {
  id: string;
  owner_id: string;
  name: string;
}

async function loadTeamAndActor(supabase: AuthedSupabase, userId: string, teamId: string) {
  const [{ data: teamData }, { data: meData }] = await Promise.all([
    supabase.from('teams').select('id, owner_id, name').eq('id', teamId).maybeSingle(),
    supabase.from('profiles').select('id, role, display_name').eq('id', userId).single(),
  ]);
  const team = teamData as TeamRow | null;
  if (!team) throw new ApiError(404, 'That team does not exist, or you are not a member.');
  const me = meData as { id: string; role: string; display_name: string } | null;
  const actor = { id: userId, role: me?.role };

  let teamAdmin = canManageContent(actor, team.owner_id);
  if (!teamAdmin) {
    const { data: membership } = await supabase
      .from('team_members')
      .select('role')
      .eq('team_id', teamId)
      .eq('user_id', userId)
      .maybeSingle();
    const role = (membership as { role: string } | null)?.role;
    teamAdmin = role === 'owner' || role === 'admin';
  }
  return { team, me, actor, teamAdmin };
}

const memberActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('add_member'), username: usernameSchema, role: z.enum(['admin', 'member']).optional() }),
  z.object({ action: z.literal('remove_member'), userId: z.string().uuid('Invalid member id.') }),
]);

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid team id.');
    const { supabase, user } = await getAuthed();
    const { team, me, teamAdmin } = await loadTeamAndActor(supabase, user.id, id);
    const raw = await readJson(req);
    const parsed = memberActionSchema.safeParse(raw);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));

    if (parsed.data.action === 'add_member') {
      if (!teamAdmin) throw new ApiError(403, 'Only team admins can add members.');
      const memberParsed = teamMemberSchema.safeParse({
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
      if (target.id === team.owner_id) throw new ApiError(400, 'The team owner is already on this team.');

      const { data: existing } = await supabase
        .from('team_members')
        .select('user_id')
        .eq('team_id', id)
        .eq('user_id', target.id)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from('team_members')
          .update({ role: memberParsed.data.role })
          .eq('team_id', id)
          .eq('user_id', target.id);
        if (error) throw new ApiError(400, 'Could not update the member role.');
        return NextResponse.json({ ok: true, updated: true });
      }

      const { error } = await supabase
        .from('team_members')
        .insert({ team_id: id, user_id: target.id, role: memberParsed.data.role });
      if (error) {
        console.error('[teams] add member failed:', error.message);
        throw new ApiError(400, 'Could not add the member. Try again.');
      }

      if (me) {
        await notify({
          userId: target.id,
          actorId: user.id,
          type: 'team_invite',
          title: `${me.display_name} added you to the team ${team.name}`,
          body: `Your role: ${memberParsed.data.role}.`,
          link: `/orbit/teams/${team.id}`,
        });
      }
      return NextResponse.json({ ok: true });
    }

    const targetId = parsed.data.userId;
    if (!teamAdmin && targetId !== user.id) {
      throw new ApiError(403, 'Only team admins can remove members.');
    }
    if (targetId === team.owner_id) throw new ApiError(400, 'The team owner cannot be removed.');

    const { error } = await supabase.from('team_members').delete().eq('team_id', id).eq('user_id', targetId);
    if (error) throw new ApiError(400, 'Could not remove the member.');
    return NextResponse.json({ ok: true });
  });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid team id.');
    const { supabase, user } = await getAuthed();
    const { teamAdmin } = await loadTeamAndActor(supabase, user.id, id);
    if (!teamAdmin) throw new ApiError(403, 'Only team admins can edit the team.');

    const raw = await readJson(req);
    const parsed = teamUpdateSchema.safeParse(raw);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));

    const update: Record<string, unknown> = {};
    if (parsed.data.name !== undefined) update.name = parsed.data.name;
    if (parsed.data.description !== undefined) update.description = normalizeOptional(parsed.data.description) ?? '';
    if (Object.keys(update).length === 0) return NextResponse.json({ ok: true });

    const { error } = await supabase.from('teams').update(update).eq('id', id);
    if (error) throw new ApiError(400, 'Could not update the team.');
    return NextResponse.json({ ok: true });
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid team id.');
    const { supabase, user } = await getAuthed();
    const { team, actor } = await loadTeamAndActor(supabase, user.id, id);
    if (!canManageContent(actor, team.owner_id)) {
      throw new ApiError(403, 'Only the team owner or an admin can delete this team.');
    }
    const { error } = await supabase.from('teams').delete().eq('id', id);
    if (error) throw new ApiError(400, 'Could not delete the team.');
    return NextResponse.json({ ok: true });
  });
}
