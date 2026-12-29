import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { canManageContent } from '@/lib/permissions';
import { agentUpdateSchema, firstIssue, normalizeOptional } from '@/lib/validation';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid agent id.');
    const { supabase, user } = await getAuthed();

    const { data: agentData } = await supabase
      .from('ai_agents')
      .select('id, owner_id')
      .eq('id', id)
      .maybeSingle();
    const agent = agentData as { id: string; owner_id: string } | null;
    if (!agent) throw new ApiError(404, 'That agent does not exist.');

    const { data: meData } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    const me = meData as { role: string } | null;
    if (!canManageContent({ id: user.id, role: me?.role }, agent.owner_id)) {
      throw new ApiError(403, 'Only the owner or an admin can edit this agent.');
    }

    const raw = await readJson(req);
    const parsed = agentUpdateSchema.safeParse(raw);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));
    const data = parsed.data;

    const update: Record<string, unknown> = {};
    if (data.name !== undefined) update.name = data.name;
    if (data.description !== undefined) update.description = normalizeOptional(data.description) ?? '';
    if (data.systemPrompt !== undefined) update.system_prompt = data.systemPrompt;
    if (data.model !== undefined) update.model = data.model;
    if (data.temperature !== undefined) update.temperature = data.temperature;
    if (data.isPublic !== undefined) update.is_public = data.isPublic;

    if (Object.keys(update).length === 0) return NextResponse.json({ ok: true });

    const { error } = await supabase.from('ai_agents').update(update).eq('id', id);
    if (error) {
      console.error('[ai/agents] update failed:', error.message);
      throw new ApiError(400, 'Could not update the agent.');
    }
    return NextResponse.json({ ok: true });
  });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const { id } = await params;
    if (!z.string().uuid().safeParse(id).success) throw new ApiError(400, 'Invalid agent id.');
    const { supabase, user } = await getAuthed();

    const { data: agentData } = await supabase
      .from('ai_agents')
      .select('id, owner_id')
      .eq('id', id)
      .maybeSingle();
    const agent = agentData as { id: string; owner_id: string } | null;
    if (!agent) throw new ApiError(404, 'That agent does not exist.');

    const { data: meData } = await supabase.from('profiles').select('role').eq('id', user.id).single();
    const me = meData as { role: string } | null;
    if (!canManageContent({ id: user.id, role: me?.role }, agent.owner_id)) {
      throw new ApiError(403, 'Only the owner or an admin can delete this agent.');
    }

    const { error } = await supabase.from('ai_agents').delete().eq('id', id);
    if (error) throw new ApiError(400, 'Could not delete the agent.');
    return NextResponse.json({ ok: true });
  });
}
