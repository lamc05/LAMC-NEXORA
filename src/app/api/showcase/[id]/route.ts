import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { notify } from '@/lib/notifications';
import { canManageContent } from '@/lib/permissions';
import { parseTags, truncate } from '@/lib/utils';
import {
  firstIssue,
  normalizeOptional,
  normalizeUuid,
  showcaseUpdateSchema,
} from '@/lib/validation';

type AuthedSupabase = Awaited<ReturnType<typeof getAuthed>>['supabase'];

interface ShowcaseRow {
  id: string;
  owner_id: string;
  title: string;
  status: string;
}

async function loadItemAndActor(supabase: AuthedSupabase, userId: string, itemId: string) {
  const [{ data: itemData }, { data: meData }] = await Promise.all([
    supabase.from('showcase_items').select('id, owner_id, title, status').eq('id', itemId).maybeSingle(),
    supabase.from('profiles').select('id, role, display_name').eq('id', userId).single(),
  ]);
  const item = itemData as ShowcaseRow | null;
  if (!item) throw new ApiError(404, 'That showcase item does not exist.');
  const me = meData as { id: string; role: string; display_name: string } | null;
  return { item, me, actor: { id: userId, role: me?.role } };
}

const likeSchema = z.object({ action: z.literal('toggle_like') });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid item id.');
    const { supabase, user } = await getAuthed();
    const raw = await readJson(req);
    if (!likeSchema.safeParse(raw).success) throw new ApiError(400, 'Unknown action.');
    const { item, me } = await loadItemAndActor(supabase, user.id, id);

    if (item.status !== 'published' && item.owner_id !== user.id) {
      throw new ApiError(404, 'That showcase item is not published.');
    }

    const { data: existing } = await supabase
      .from('showcase_likes')
      .select('item_id')
      .eq('item_id', id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase.from('showcase_likes').delete().eq('item_id', id).eq('user_id', user.id);
      if (error) throw new ApiError(400, 'Could not remove the like.');
      return NextResponse.json({ ok: true, liked: false });
    }

    const { error } = await supabase.from('showcase_likes').insert({ item_id: id, user_id: user.id });
    if (error && error.code !== '23505') throw new ApiError(400, 'Could not like this item.');

    if (!error && me) {
      await notify({
        userId: item.owner_id,
        actorId: user.id,
        type: 'like',
        title: `${me.display_name} liked "${truncate(item.title, 60)}" in SHOWCASE`,
        link: `/showcase/${item.id}`,
      });
    }

    return NextResponse.json({ ok: true, liked: true });
  });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid item id.');
    const { supabase, user } = await getAuthed();
    const { item, actor } = await loadItemAndActor(supabase, user.id, id);
    if (!canManageContent(actor, item.owner_id)) {
      throw new ApiError(403, 'Only the owner or an admin can edit this showcase item.');
    }

    const raw = await readJson(req);
    const parsed = showcaseUpdateSchema.safeParse(raw);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));
    const data = parsed.data;

    const update: Record<string, unknown> = {};
    if (data.title !== undefined) update.title = data.title;
    if (data.tagline !== undefined) update.tagline = data.tagline;
    if (data.description !== undefined) update.description = normalizeOptional(data.description) ?? '';
    if (data.coverUrl !== undefined) update.cover_url = normalizeOptional(data.coverUrl);
    if (data.demoUrl !== undefined) update.demo_url = normalizeOptional(data.demoUrl);
    if (data.repoUrl !== undefined) update.repo_url = normalizeOptional(data.repoUrl);
    if (data.tags !== undefined) update.tags = parseTags(data.tags);
    if (data.status !== undefined) {
      update.status = data.status;
      if (data.status === 'published' && item.status !== 'published') {
        update.published_at = new Date().toISOString();
      }
    }
    if (data.projectId !== undefined) {
      const projectId = normalizeUuid(data.projectId);
      if (projectId) {
        const { data: project } = await supabase
          .from('projects')
          .select('id, owner_id')
          .eq('id', projectId)
          .maybeSingle();
        const row = project as { id: string; owner_id: string } | null;
        if (!row) throw new ApiError(404, 'That project does not exist.');
        if (row.owner_id !== item.owner_id) {
          throw new ApiError(403, 'The linked project must belong to the item owner.');
        }
      }
      update.project_id = projectId;
    }

    if (Object.keys(update).length === 0) return NextResponse.json({ ok: true });

    const { error } = await supabase.from('showcase_items').update(update).eq('id', id);
    if (error) {
      console.error('[showcase] update failed:', error.message);
      throw new ApiError(400, 'Could not update the showcase item.');
    }
    return NextResponse.json({ ok: true });
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid item id.');
    const { supabase, user } = await getAuthed();
    const { item, actor } = await loadItemAndActor(supabase, user.id, id);
    if (!canManageContent(actor, item.owner_id)) {
      throw new ApiError(403, 'Only the owner or an admin can delete this showcase item.');
    }
    const { error } = await supabase.from('showcase_items').delete().eq('id', id);
    if (error) throw new ApiError(400, 'Could not delete the showcase item.');
    return NextResponse.json({ ok: true });
  });
}
