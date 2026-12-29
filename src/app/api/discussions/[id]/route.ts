import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { canManageContent } from '@/lib/permissions';
import { firstIssue } from '@/lib/validation';

type AuthedSupabase = Awaited<ReturnType<typeof getAuthed>>['supabase'];

interface DiscussionRow {
  id: string;
  author_id: string;
  title: string;
}

async function loadDiscussionAndActor(supabase: AuthedSupabase, userId: string, discussionId: string) {
  const [{ data: discussionData }, { data: meData }] = await Promise.all([
    supabase.from('discussions').select('id, author_id, title').eq('id', discussionId).maybeSingle(),
    supabase.from('profiles').select('id, role').eq('id', userId).single(),
  ]);
  const discussion = discussionData as DiscussionRow | null;
  if (!discussion) throw new ApiError(404, 'That discussion no longer exists.');
  const me = meData as { id: string; role: string } | null;
  return { discussion, actor: { id: userId, role: me?.role } };
}

const postActionSchema = z.object({ action: z.literal('toggle_vote') });

const patchSchema = z.object({
  action: z.literal('accept_reply'),
  replyId: z.string().uuid('Invalid reply id.').nullable(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid discussion id.');
    const { supabase, user } = await getAuthed();
    const raw = await readJson(req);
    if (!postActionSchema.safeParse(raw).success) throw new ApiError(400, 'Unknown action.');
    await loadDiscussionAndActor(supabase, user.id, id);

    const { data: existing } = await supabase
      .from('discussion_votes')
      .select('discussion_id')
      .eq('discussion_id', id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase
        .from('discussion_votes')
        .delete()
        .eq('discussion_id', id)
        .eq('user_id', user.id);
      if (error) throw new ApiError(400, 'Could not remove the vote.');
      return NextResponse.json({ ok: true, voted: false });
    }

    const { error } = await supabase.from('discussion_votes').insert({ discussion_id: id, user_id: user.id });
    if (error && error.code !== '23505') throw new ApiError(400, 'Could not save the vote.');
    return NextResponse.json({ ok: true, voted: true });
  });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid discussion id.');
    const { supabase, user } = await getAuthed();
    const { discussion, actor } = await loadDiscussionAndActor(supabase, user.id, id);
    const raw = await readJson(req);
    const parsed = patchSchema.safeParse(raw);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));

    if (!canManageContent(actor, discussion.author_id)) {
      throw new ApiError(403, 'Only the author can mark an accepted answer.');
    }

    if (parsed.data.replyId) {
      const { data: reply } = await supabase
        .from('discussion_replies')
        .select('id, discussion_id')
        .eq('id', parsed.data.replyId)
        .maybeSingle();
      const replyRow = reply as { id: string; discussion_id: string } | null;
      if (!replyRow || replyRow.discussion_id !== id) {
        throw new ApiError(404, 'That reply is not part of this discussion.');
      }
    }

    const { error } = await supabase
      .from('discussions')
      .update({ accepted_reply_id: parsed.data.replyId })
      .eq('id', id);
    if (error) throw new ApiError(400, 'Could not update the accepted answer.');

    return NextResponse.json({ ok: true });
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid discussion id.');
    const { supabase, user } = await getAuthed();
    const { discussion, actor } = await loadDiscussionAndActor(supabase, user.id, id);
    if (!canManageContent(actor, discussion.author_id)) {
      throw new ApiError(403, 'Only the author or an admin can delete this discussion.');
    }
    const { error } = await supabase.from('discussions').delete().eq('id', id);
    if (error) throw new ApiError(400, 'Could not delete the discussion.');
    return NextResponse.json({ ok: true });
  });
}
