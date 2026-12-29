import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { notify } from '@/lib/notifications';
import { canManageContent } from '@/lib/permissions';
import { firstIssue, communitySchema } from '@/lib/validation';

const actionSchema = z.object({ action: z.literal('toggle_join') });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid community id.');
    const { supabase, user } = await getAuthed();
    const raw = await readJson(req);
    if (!actionSchema.safeParse(raw).success) throw new ApiError(400, 'Unknown action.');

    const { data: communityData } = await supabase
      .from('communities')
      .select('id, owner_id, name, slug')
      .eq('id', id)
      .maybeSingle();
    const community = communityData as { id: string; owner_id: string; name: string; slug: string } | null;
    if (!community) throw new ApiError(404, 'That community does not exist.');

    const { data: existing } = await supabase
      .from('community_members')
      .select('user_id')
      .eq('community_id', id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (existing) {
      if (community.owner_id === user.id) {
        throw new ApiError(400, 'Community owners cannot leave their own community.');
      }
      const { error } = await supabase
        .from('community_members')
        .delete()
        .eq('community_id', id)
        .eq('user_id', user.id);
      if (error) throw new ApiError(400, 'Could not leave the community.');
      return NextResponse.json({ ok: true, joined: false });
    }

    const { error } = await supabase
      .from('community_members')
      .insert({ community_id: id, user_id: user.id, role: 'member' });
    if (error && error.code !== '23505') throw new ApiError(400, 'Could not join the community.');

    if (!error) {
      const { data: meData } = await supabase
        .from('profiles')
        .select('display_name')
        .eq('id', user.id)
        .maybeSingle();
      const me = meData as { display_name: string } | null;
      if (me) {
        await notify({
          userId: community.owner_id,
          actorId: user.id,
          type: 'system',
          title: `${me.display_name} joined ${community.name}`,
          link: `/nexora/communities/${community.slug}`,
        });
      }
    }

    return NextResponse.json({ ok: true, joined: true });
  });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid community id.');
    const { supabase, user } = await getAuthed();
    const body = await readJson(req);
    const parsed = communitySchema.safeParse(body);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));

    const { data: communityData } = await supabase
      .from('communities')
      .select('owner_id')
      .eq('id', id)
      .maybeSingle();
    const community = communityData as { owner_id: string } | null;
    if (!community) throw new ApiError(404, 'That community does not exist.');

    const { data: meData } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    const me = meData as { role: string } | null;
    if (!canManageContent({ id: user.id, role: me?.role }, community.owner_id)) {
      throw new ApiError(403, 'Only the owner can edit this community.');
    }

    const { error } = await supabase
      .from('communities')
      .update({ name: parsed.data.name, description: parsed.data.description ?? '' })
      .eq('id', id);
    if (error) throw new ApiError(400, 'Could not update the community.');
    return NextResponse.json({ ok: true });
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid community id.');
    const { supabase, user } = await getAuthed();

    const { data: communityData } = await supabase
      .from('communities')
      .select('owner_id')
      .eq('id', id)
      .maybeSingle();
    const community = communityData as { owner_id: string } | null;
    if (!community) throw new ApiError(404, 'That community does not exist.');

    const { data: meData } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    const me = meData as { role: string } | null;
    if (!canManageContent({ id: user.id, role: me?.role }, community.owner_id)) {
      throw new ApiError(403, 'Only the owner can delete this community.');
    }

    const { error } = await supabase.from('communities').delete().eq('id', id);
    if (error) throw new ApiError(400, 'Could not delete the community.');
    return NextResponse.json({ ok: true });
  });
}
