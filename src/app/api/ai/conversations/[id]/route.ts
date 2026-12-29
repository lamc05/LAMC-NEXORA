import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError, getAuthed, handle } from '@/lib/api';
import { isAdmin } from '@/lib/permissions';

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid conversation id.');
    const { supabase, user } = await getAuthed();

    const [{ data: convData }, { data: meData }] = await Promise.all([
      supabase.from('ai_conversations').select('id, user_id').eq('id', id).maybeSingle(),
      supabase.from('profiles').select('role').eq('id', user.id).single(),
    ]);
    const conversation = convData as { id: string; user_id: string } | null;
    if (!conversation) throw new ApiError(404, 'That conversation does not exist.');

    const me = meData as { role: string } | null;
    if (conversation.user_id !== user.id && !isAdmin({ id: user.id, role: me?.role })) {
      throw new ApiError(403, 'You can only delete your own conversations.');
    }

    const { error } = await supabase.from('ai_conversations').delete().eq('id', id);
    if (error) throw new ApiError(400, 'Could not delete the conversation.');
    return NextResponse.json({ ok: true });
  });
}
