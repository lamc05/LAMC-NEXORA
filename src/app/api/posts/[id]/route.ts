import { NextResponse } from 'next/server';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { notify } from '@/lib/notifications';
import { canManageContent } from '@/lib/permissions';
import { truncate } from '@/lib/utils';
import { commentSchema, firstIssue } from '@/lib/validation';
import { z } from 'zod';

const postActionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('like') }),
  z.object({ action: z.literal('comment'), body: z.string() }),
]);

interface PostRow {
  id: string;
  author_id: string;
  body: string;
}

interface MeRow {
  id: string;
  role: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
}

async function loadPostAndMe(
  supabase: Awaited<ReturnType<typeof getAuthed>>['supabase'],
  userId: string,
  postId: string,
) {
  const [{ data: postData }, { data: meData }] = await Promise.all([
    supabase.from('posts').select('id, author_id, body').eq('id', postId).maybeSingle(),
    supabase.from('profiles').select('id, role, username, display_name, avatar_url').eq('id', userId).single(),
  ]);
  const post = postData as PostRow | null;
  if (!post) throw new ApiError(404, 'That post no longer exists.');
  const me = meData as MeRow | null;
  return { post, me };
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid post id.');
    const { supabase, user } = await getAuthed();
    const raw = await readJson(req);
    const parsedAction = postActionSchema.safeParse(raw);
    if (!parsedAction.success) throw new ApiError(400, 'Unknown action.');
    const { post, me } = await loadPostAndMe(supabase, user.id, id);

    if (parsedAction.data.action === 'like') {
      const { data: existing } = await supabase
        .from('post_likes')
        .select('post_id')
        .eq('post_id', id)
        .eq('user_id', user.id)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase.from('post_likes').delete().eq('post_id', id).eq('user_id', user.id);
        if (error) throw new ApiError(400, 'Could not remove the like.');
        return NextResponse.json({ ok: true, liked: false });
      }

      const { error } = await supabase.from('post_likes').insert({ post_id: id, user_id: user.id });
      if (error && error.code !== '23505') throw new ApiError(400, 'Could not like the post.');

      if (!error && me) {
        await notify({
          userId: post.author_id,
          actorId: user.id,
          type: 'like',
          title: `${me.display_name} liked your post`,
          body: truncate(post.body, 120),
          link: `/nexora#post-${post.id}`,
        });
      }
      return NextResponse.json({ ok: true, liked: true });
    }

    // Add a comment.
    const parsedComment = commentSchema.safeParse({ body: parsedAction.data.body });
    if (!parsedComment.success) throw new ApiError(400, firstIssue(parsedComment.error));

    const { data: comment, error } = await supabase
      .from('post_comments')
      .insert({ post_id: id, author_id: user.id, body: parsedComment.data.body })
      .select('id, post_id, author_id, body, created_at')
      .single();
    if (error || !comment) throw new ApiError(400, 'Could not add the comment. Try again.');

    if (me) {
      await notify({
        userId: post.author_id,
        actorId: user.id,
        type: 'comment',
        title: `${me.display_name} commented on your post`,
        body: truncate(parsedComment.data.body, 140),
        link: `/nexora#post-${post.id}`,
      });
    }

    return NextResponse.json({
      ok: true,
      comment: {
        ...(comment as { id: string; post_id: string; author_id: string; body: string; created_at: string }),
        author: me
          ? { id: me.id, username: me.username, display_name: me.display_name, avatar_url: me.avatar_url, role: me.role }
          : null,
      },
    });
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid post id.');
    const { supabase, user } = await getAuthed();
    const { post, me } = await loadPostAndMe(supabase, user.id, id);

    if (!canManageContent({ id: user.id, role: me?.role }, post.author_id)) {
      throw new ApiError(403, 'You can only delete your own posts.');
    }

    const { error } = await supabase.from('posts').delete().eq('id', id);
    if (error) throw new ApiError(400, 'Could not delete the post.');
    return NextResponse.json({ ok: true });
  });
}
