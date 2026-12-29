import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { notify } from '@/lib/notifications';
import { truncate } from '@/lib/utils';
import { firstIssue, replySchema } from '@/lib/validation';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid discussion id.');
    const { supabase, user } = await getAuthed();
    const raw = await readJson(req);
    const parsed = replySchema.safeParse(raw);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));

    const { data: discussionData } = await supabase
      .from('discussions')
      .select('id, author_id, title')
      .eq('id', id)
      .maybeSingle();
    const discussion = discussionData as { id: string; author_id: string; title: string } | null;
    if (!discussion) throw new ApiError(404, 'That discussion no longer exists.');

    const { data: reply, error } = await supabase
      .from('discussion_replies')
      .insert({ discussion_id: id, author_id: user.id, body: parsed.data.body })
      .select('id, discussion_id, author_id, body, created_at')
      .single();
    if (error || !reply) throw new ApiError(400, 'Could not post the reply. Try again.');

    const { data: meData } = await supabase
      .from('profiles')
      .select('id, username, display_name, avatar_url, role')
      .eq('id', user.id)
      .single();
    const me = meData as { id: string; username: string; display_name: string; avatar_url: string | null; role: string } | null;

    if (me) {
      await notify({
        userId: discussion.author_id,
        actorId: user.id,
        type: 'reply',
        title: `${me.display_name} replied to "${truncate(discussion.title, 60)}"`,
        body: truncate(parsed.data.body, 140),
        link: `/minds/${discussion.id}#reply-${(reply as { id: string }).id}`,
      });
    }

    return NextResponse.json({
      ok: true,
      reply: {
        ...(reply as { id: string; discussion_id: string; author_id: string; body: string; created_at: string }),
        author: me,
      },
    });
  });
}
