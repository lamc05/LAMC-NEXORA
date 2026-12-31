import { NextResponse } from 'next/server';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { parseTags } from '@/lib/utils';
import { discussionSchema, firstIssue } from '@/lib/validation';
import { isDiscussionSort, listDiscussions } from '@/lib/minds/queries';

/**
 * GET /api/discussions?q=&category=&tag=&sort=&authorId=&limit=
 * Public list endpoint used by the MINDS feed, search and trending views.
 */
export async function GET(req: Request) {
  return handle(async () => {
    const { supabase } = await getAuthed();
    const url = new URL(req.url);
    const sortParam = url.searchParams.get('sort');
    const limitParam = Number.parseInt(url.searchParams.get('limit') ?? '40', 10);

    const items = await listDiscussions(supabase, {
      q: url.searchParams.get('q'),
      category: url.searchParams.get('category'),
      tag: url.searchParams.get('tag'),
      authorId: url.searchParams.get('authorId'),
      sort: isDiscussionSort(sortParam) ? sortParam : 'recent',
      limit: Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 100) : 40,
    });

    return NextResponse.json({ items });
  });
}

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
