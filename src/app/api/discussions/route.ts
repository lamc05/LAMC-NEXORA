import { NextResponse } from 'next/server';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { parseTags } from '@/lib/utils';
import { discussionSchema, firstIssue } from '@/lib/validation';

export async function POST(req: Request) {
  return handle(async () => {
    const { supabase, user } = await getAuthed();
    const body = await readJson(req);
    const parsed = discussionSchema.safeParse(body);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));

    const { data: discussion, error } = await supabase
      .from('discussions')
      .insert({
        author_id: user.id,
        title: parsed.data.title,
        body: parsed.data.body,
        category: parsed.data.category,
        tags: parseTags(parsed.data.tags),
      })
      .select('id')
      .single();

    if (error || !discussion) {
      console.error('[discussions] create failed:', error?.message);
      throw new ApiError(400, 'Could not start the discussion. Try again.');
    }

    return NextResponse.json({ ok: true, id: (discussion as { id: string }).id }, { status: 201 });
  });
}
