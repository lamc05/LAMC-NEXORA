import { NextResponse } from 'next/server';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { parseTags, slugify, uniqueSlug } from '@/lib/utils';
import { firstIssue, normalizeOptional, projectCreateSchema } from '@/lib/validation';

export async function POST(req: Request) {
  return handle(async () => {
    const { supabase, user } = await getAuthed();
    const body = await readJson(req);
    const parsed = projectCreateSchema.safeParse(body);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));
    const data = parsed.data;

    const requestedSlug = data.slug?.trim() ?? '';
    let slug = requestedSlug || slugify(data.name) || 'project';

    const { data: clash } = await supabase
      .from('projects')
      .select('id')
      .eq('owner_id', user.id)
      .eq('slug', slug)
      .maybeSingle();
    if (clash) {
      if (requestedSlug) throw new ApiError(409, 'You already have a project with that slug.');
      slug = uniqueSlug(data.name);
    }

    const { data: project, error } = await supabase
      .from('projects')
      .insert({
        owner_id: user.id,
        name: data.name,
        slug,
        description: normalizeOptional(data.description) ?? '',
        visibility: data.visibility,
        status: data.status,
        language: normalizeOptional(data.language),
        repo_url: normalizeOptional(data.repoUrl),
        tags: parseTags(data.tags),
      })
      .select('id')
      .single();

    if (error || !project) {
      if (error?.code === '23505') throw new ApiError(409, 'You already have a project with that slug.');
      console.error('[projects] create failed:', error?.message);
      throw new ApiError(400, 'Could not create the project. Try again.');
    }

    return NextResponse.json({ ok: true, id: (project as { id: string }).id }, { status: 201 });
  });
}
