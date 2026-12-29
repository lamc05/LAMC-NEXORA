import { NextResponse } from 'next/server';
import { ApiError, getAuthed, handle, readJson } from '@/lib/api';
import { getAiProvider } from '@/lib/ai';
import { DEFAULT_AI_MODEL, DEFAULT_ASSISTANT_PROMPT, type AiMessage } from '@/lib/ai/provider';
import { chatSchema, firstIssue, normalizeUuid } from '@/lib/validation';

interface AgentRow {
  id: string;
  owner_id: string;
  name: string;
  system_prompt: string;
  model: string;
  temperature: number;
  is_public: boolean;
}

interface ConversationRow {
  id: string;
  user_id: string;
  agent_id: string | null;
}

/**
 * Run one chat turn. The Gemini key stays on the server: the browser only
 * talks to this route. Messages are stored in Supabase for real persistence.
 */
export async function POST(req: Request) {
  return handle(async () => {
    const { supabase, user } = await getAuthed();

    const raw = await readJson(req);
    const parsed = chatSchema.safeParse(raw);
    if (!parsed.success) throw new ApiError(400, firstIssue(parsed.error));

    // Fail before writing anything when the AI provider is not configured.
    const provider = getAiProvider();

    const requestedConversationId = normalizeUuid(parsed.data.conversationId);
    let agentId = normalizeUuid(parsed.data.agentId);
    let conversationId: string;
    let created = false;

    if (requestedConversationId) {
      const { data } = await supabase
        .from('ai_conversations')
        .select('id, user_id, agent_id')
        .eq('id', requestedConversationId)
        .maybeSingle();
      const conversation = data as ConversationRow | null;
      if (!conversation || conversation.user_id !== user.id) {
        throw new ApiError(404, 'That conversation does not exist.');
      }
      conversationId = conversation.id;
      agentId = conversation.agent_id;
    } else {
      const title = parsed.data.message.replace(/\s+/g, ' ').trim().slice(0, 80) || 'New chat';
      const { data, error } = await supabase
        .from('ai_conversations')
        .insert({ user_id: user.id, agent_id: agentId, title })
        .select('id')
        .single();
      if (error || !data) throw new ApiError(400, 'Could not start the conversation. Try again.');
      conversationId = (data as { id: string }).id;
      created = true;
    }

    let agent: AgentRow | null = null;
    if (agentId) {
      const { data } = await supabase
        .from('ai_agents')
        .select('id, owner_id, name, system_prompt, model, temperature, is_public')
        .eq('id', agentId)
        .maybeSingle();
      const row = data as AgentRow | null;
      if (row && (row.is_public || row.owner_id === user.id)) {
        agent = row;
      } else if (created) {
        await supabase.from('ai_conversations').delete().eq('id', conversationId);
        throw new ApiError(404, 'That agent does not exist or is private.');
      }
    }

    // Save the user message first so it is never lost on a provider error.
    const { data: userMessageData, error: userMessageError } = await supabase
      .from('ai_messages')
      .insert({ conversation_id: conversationId, role: 'user', content: parsed.data.message })
      .select('id')
      .single();
    if (userMessageError || !userMessageData) {
      if (created) await supabase.from('ai_conversations').delete().eq('id', conversationId);
      throw new ApiError(400, 'Could not save your message. Try again.');
    }
    const userMessageId = (userMessageData as { id: string }).id;

    // Load recent history (oldest first) including the new message.
    const { data: historyData } = await supabase
      .from('ai_messages')
      .select('role, content')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })
      .limit(40);
    const history: AiMessage[] = ((historyData ?? []) as { role: string; content: string }[])
      .filter((row) => row.role === 'user' || row.role === 'assistant')
      .map((row) => ({ role: row.role === 'assistant' ? 'assistant' : 'user', content: row.content }));

    let result;
    try {
      result = await provider.generate(history, {
        system: agent?.system_prompt ?? DEFAULT_ASSISTANT_PROMPT,
        model: agent?.model ?? DEFAULT_AI_MODEL,
        temperature: agent ? Number(agent.temperature) : 0.7,
      });
    } catch (error) {
      // Remove the pending user message so a retry does not duplicate it.
      await supabase.from('ai_messages').delete().eq('id', userMessageId);
      throw error;
    }

    const { data: assistantData, error: assistantError } = await supabase
      .from('ai_messages')
      .insert({
        conversation_id: conversationId,
        role: 'assistant',
        content: result.text,
        model: result.model,
      })
      .select('id, role, content, model, created_at')
      .single();
    if (assistantError || !assistantData) {
      throw new ApiError(500, 'The reply arrived but could not be saved. Try again.');
    }

    await supabase
      .from('ai_conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', conversationId);

    return NextResponse.json({
      ok: true,
      conversationId,
      created,
      message: assistantData,
    });
  });
}
