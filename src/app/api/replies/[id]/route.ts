import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError, getAuthed, handle } from '@/lib/api';
import { canManageContent } from '@/lib/permissions';

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid reply id.');
    const { supabase, user } = await getAuthed();

    const { data: replyData } = await supabase
      .from('discussion_replies')
      .select('id, discussion_id, author_id, discussion:discussions!discussion_replies_discussion_id_fkey(author_id)')
      .eq('id', id)
      .maybeSingle();
    const reply = replyData as {
      id: string;
      discussion_id: string;
      author_id: string;
      discussion: { author_id: string } | null;
    } | null;
    if (!reply) throw new ApiError(404, 'That reply no longer exists.');

    const { data: meData } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    const me = meData as { role: string } | null;
    const actor = { id: user.id, role: me?.role };

    const allowed =
      canManageContent(actor, reply.author_id) || (reply.discussion ? reply.discussion.author_id === user.id : false);
    if (!allowed) throw new ApiError(403, 'You cannot delete this reply.');

    const { error } = await supabase.from('discussion_replies').delete().eq('id', id);
    if (error) throw new ApiError(400, 'Could not delete the reply.');
    return NextResponse.json({ ok: true });
  });
}
