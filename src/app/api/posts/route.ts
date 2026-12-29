import { NextResponse } from 'next/server';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { parseTags } from '@/lib/utils';
import { firstIssue, normalizeUuid, postSchema } from '@/lib/validation';

export async function POST(req: Request) {
  return handle(async () => {
    const { supabase, user } = await getAuthed();
    const body = await readJson(req);
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));

    const communityId = normalizeUuid(parsed.data.communityId);

    if (communityId) {
      const { data: community } = await supabase
        .from('communities')
        .select('id')
        .eq('id', communityId)
        .maybeSingle();
      if (!community) throw new ApiError(404, 'That community does not exist.');
      const { data: member } = await supabase
        .from('community_members')
        .select('user_id')
        .eq('community_id', communityId)
        .eq('user_id', user.id)
        .maybeSingle();
      if (!member) throw new ApiError(403, 'Join the community before posting in it.');
    }

    const { data: post, error } = await supabase
      .from('posts')
      .insert({
        author_id: user.id,
        body: parsed.data.body,
        tags: parseTags(parsed.data.tags),
        community_id: communityId,
      })
      .select('id')
      .single();

    if (error || !post) {
      console.error('[posts] create failed:', error?.message);
      throw new ApiError(400, 'Could not publish the post. Try again.');
    }

    return NextResponse.json({ ok: true, id: (post as { id: string }).id }, { status: 201 });
  });
}
