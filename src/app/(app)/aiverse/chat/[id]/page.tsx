import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { BrainCircuit } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { isAiConfigured } from '@/lib/env';
import { PageHeader } from '@/components/ui/page-header';
import { ChatView, type ChatAgentOption, type ChatMessage } from '@/components/aiverse/chat-view';
import type { AiConversation } from '@/types';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'AIVERSE · Chat' };

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const { supabase, user } = await requireProfile();

  const { data: conversationData } = await supabase
    .from('ai_conversations')
    .select('id, user_id, agent_id, title')
    .eq('id', id)
    .maybeSingle();
  const conversation = conversationData as Pick<AiConversation, 'id' | 'user_id' | 'agent_id' | 'title'> | null;
  if (!conversation || conversation.user_id !== user.id) notFound();

  const [messagesRes, agentRes, agentsRes] = await Promise.all([
    supabase
      .from('ai_messages')
      .select('id, role, content, model')
      .eq('conversation_id', id)
      .order('created_at', { ascending: true })
      .limit(200),
    conversation.agent_id
      ? supabase.from('ai_agents').select('id, name, description').eq('id', conversation.agent_id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from('ai_agents').select('id, name, description').order('created_at', { ascending: false }).limit(30),
  ]);

  const messages = (messagesRes.data ?? []) as unknown as ChatMessage[];
  const agent = (agentRes.data as ChatAgentOption | null) ?? null;
  const agents = (agentsRes.data ?? []) as unknown as ChatAgentOption[];

  return (
    <div className="animate-fade-up mx-auto max-w-3xl">
      <PageHeader
        eyebrow="AIVERSE"
        title={conversation.title}
        description="This conversation is saved to your account."
        icon={BrainCircuit}
        actions={
          <Link href="/aiverse" className="text-sm text-slate-400 transition hover:text-white">
            ← Back to AIVERSE
          </Link>
        }
      />
      <ChatView
        conversationId={conversation.id}
        initialMessages={messages}
        agent={agent}
        agents={agents}
        aiConfigured={isAiConfigured()}
      />
    </div>
  );
}
