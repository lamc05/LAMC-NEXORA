import { NextResponse } from 'next/server';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { agentCreateSchema, firstIssue, normalizeOptional } from '@/lib/validation';

export async function POST(req: Request) {
  return handle(async () => {
    const { supabase, user } = await getAuthed();
    const body = await readJson(req);
    const parsed = agentCreateSchema.safeParse(body);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));
    const data = parsed.data;

    const { data: agent, error } = await supabase
      .from('ai_agents')
      .insert({
        owner_id: user.id,
        name: data.name,
        description: normalizeOptional(data.description) ?? '',
        system_prompt: data.systemPrompt,
        model: data.model,
        temperature: data.temperature,
        is_public: data.isPublic,
      })
      .select('id')
      .single();

    if (error || !agent) {
      console.error('[ai/agents] create failed:', error?.message);
      throw new ApiError(400, 'Could not create the agent. Try again.');
    }

    return NextResponse.json({ ok: true, id: (agent as { id: string }).id }, { status: 201 });
  });
}
