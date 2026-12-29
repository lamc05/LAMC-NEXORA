import { NextResponse } from 'next/server';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { slugify } from '@/lib/utils';
import { communitySchema, firstIssue, normalizeOptional } from '@/lib/validation';

export async function POST(req: Request) {
  return handle(async () => {
    const { supabase, user } = await getAuthed();
    const body = await readJson(req);
    const parsed = communitySchema.safeParse(body);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));

    const slug = parsed.data.slug?.trim() || slugify(parsed.data.name);
    if (slug.length < 3) {
      throw new ApiError(400, 'Add a longer name or a custom slug (at least 3 characters).');
    }

    const { data: existing } = await supabase.from('communities').select('id').eq('slug', slug).maybeSingle();
    if (existing) throw new ApiError(409, 'A community with that name or slug already exists. Pick another.');

    const { data: community, error } = await supabase
      .from('communities')
      .insert({
        owner_id: user.id,
        name: parsed.data.name,
        slug,
        description: normalizeOptional(parsed.data.description) ?? '',
      })
      .select('id, slug')
      .single();

    if (error || !community) {
      if (error?.code === '23505') throw new ApiError(409, 'A community with that name or slug already exists.');
      console.error('[communities] create failed:', error?.message);
      throw new ApiError(400, 'Could not create the community. Try again.');
    }

    return NextResponse.json({ ok: true, community }, { status: 201 });
  });
}
