import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError, getAuthed, handle } from '@/lib/api';
import { canManageContent } from '@/lib/permissions';

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid comment id.');
    const { supabase, user } = await getAuthed();

    const { data: commentData } = await supabase
      .from('post_comments')
      .select('id, post_id, author_id, post:posts!post_comments_post_id_fkey(author_id)')
      .eq('id', id)
      .maybeSingle();
    const comment = commentData as { id: string; post_id: string; author_id: string; post: { author_id: string } | null } | null;
    if (!comment) throw new ApiError(404, 'That comment no longer exists.');

    const { data: meData } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    const me = meData as { role: string } | null;
    const actor = { id: user.id, role: me?.role };

    const allowed =
      canManageContent(actor, comment.author_id) || (comment.post ? comment.post.author_id === user.id : false);
    if (!allowed) throw new ApiError(403, 'You cannot delete this comment.');

    const { error } = await supabase.from('post_comments').delete().eq('id', id);
    if (error) throw new ApiError(400, 'Could not delete the comment.');
    return NextResponse.json({ ok: true });
  });
}
