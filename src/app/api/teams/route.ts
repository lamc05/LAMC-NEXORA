import { NextResponse } from 'next/server';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { firstIssue, normalizeOptional, teamSchema } from '@/lib/validation';

export async function POST(req: Request) {
  return handle(async () => {
    const { supabase, user } = await getAuthed();
    const body = await readJson(req);
    const parsed = teamSchema.safeParse(body);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));

    const { data: team, error } = await supabase
      .from('teams')
      .insert({
        owner_id: user.id,
        name: parsed.data.name,
        description: normalizeOptional(parsed.data.description) ?? '',
      })
      .select('id')
      .single();

    if (error || !team) {
      console.error('[teams] create failed:', error?.message);
      throw new ApiError(400, 'Could not create the team. Try again.');
    }

    return NextResponse.json({ ok: true, id: (team as { id: string }).id }, { status: 201 });
  });
}
