import { NextResponse } from 'next/server';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { parseTags } from '@/lib/utils';
import { firstIssue, normalizeOptional, normalizeUuid, showcaseCreateSchema } from '@/lib/validation';

export async function POST(req: Request) {
  return handle(async () => {
    const { supabase, user } = await getAuthed();
    const body = await readJson(req);
    const parsed = showcaseCreateSchema.safeParse(body);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));
    const data = parsed.data;

    const projectId = normalizeUuid(data.projectId);
    if (projectId) {
      const { data: project } = await supabase
        .from('projects')
        .select('id, owner_id')
        .eq('id', projectId)
        .maybeSingle();
      const row = project as { id: string; owner_id: string } | null;
      if (!row) throw new ApiError(404, 'That project does not exist.');
      if (row.owner_id !== user.id) throw new ApiError(403, 'You can only link your own projects.');
    }

    const now = new Date().toISOString();
    const { data: item, error } = await supabase
      .from('showcase_items')
      .insert({
        owner_id: user.id,
        project_id: projectId,
        title: data.title,
        tagline: data.tagline,
        description: normalizeOptional(data.description) ?? '',
        cover_url: normalizeOptional(data.coverUrl),
        demo_url: normalizeOptional(data.demoUrl),
        repo_url: normalizeOptional(data.repoUrl),
        tags: parseTags(data.tags),
        status: data.status,
        published_at: data.status === 'published' ? now : null,
      })
      .select('id')
      .single();

    if (error || !item) {
      console.error('[showcase] create failed:', error?.message);
      throw new ApiError(400, 'Could not create the showcase item. Try again.');
    }

    return NextResponse.json({ ok: true, id: (item as { id: string }).id }, { status: 201 });
  });
}
