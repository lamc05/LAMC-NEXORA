import { NextResponse } from 'next/server';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { notify } from '@/lib/notifications';
import { firstIssue, usernameSchema } from '@/lib/validation';
import { z } from 'zod';

const followSchema = z.object({ username: usernameSchema });

export async function POST(req: Request) {
  return handle(async () => {
    const { supabase, user } = await getAuthed();
    const body = await readJson(req);
    const parsed = followSchema.safeParse(body);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));

    const { data: targetData } = await supabase
      .from('profiles')
      .select('id, username, display_name')
      .eq('username', parsed.data.username)
      .maybeSingle();
    const target = targetData as { id: string; username: string; display_name: string } | null;
    if (!target) throw new ApiError(404, 'That profile does not exist.');
    if (target.id === user.id) throw new ApiError(400, 'You cannot follow yourself.');

    const { data: existing } = await supabase
      .from('follows')
      .select('follower_id')
      .eq('follower_id', user.id)
      .eq('following_id', target.id)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase
        .from('follows')
        .delete()
        .eq('follower_id', user.id)
        .eq('following_id', target.id);
      if (error) throw new ApiError(400, 'Could not unfollow. Try again.');
      return NextResponse.json({ ok: true, following: false });
    }

    const { error } = await supabase.from('follows').insert({
      follower_id: user.id,
      following_id: target.id,
    });
    if (error) {
      if (error.code === '23505') return NextResponse.json({ ok: true, following: true });
      throw new ApiError(400, 'Could not follow. Try again.');
    }

    const { data: meData } = await supabase
      .from('profiles')
      .select('username, display_name')
      .eq('id', user.id)
      .maybeSingle();
    const me = meData as { username: string; display_name: string } | null;
    if (me) {
      await notify({
        userId: target.id,
        actorId: user.id,
        type: 'follow',
        title: `${me.display_name} started following you`,
        link: `/u/${me.username}`,
      });
    }

    return NextResponse.json({ ok: true, following: true });
  });
}
