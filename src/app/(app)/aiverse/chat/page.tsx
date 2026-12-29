import Link from 'next/link';
import type { Metadata } from 'next';
import { z } from 'zod';
import { BrainCircuit } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { isAiConfigured } from '@/lib/env';
import { PageHeader } from '@/components/ui/page-header';
import { ChatView, type ChatAgentOption } from '@/components/aiverse/chat-view';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'AIVERSE · Chat' };

export default async function NewChatPage({
  searchParams,
}: {
  searchParams: Promise<{ agent?: string }>;
}) {
  const { supabase } = await requireProfile();
  const params = await searchParams;

  const { data } = await supabase
    .from('ai_agents')
    .select('id, name, description')
    .order('created_at', { ascending: false })
    .limit(30);
  const agents = (data ?? []) as unknown as ChatAgentOption[];

  const wanted = typeof params.agent === 'string' && z.string().uuid().safeParse(params.agent).success ? params.agent : '';
  const selected = agents.find((agent) => agent.id === wanted) ?? null;

  return (
    <div className="animate-fade-up mx-auto max-w-3xl">
      <PageHeader
        eyebrow="AIVERSE"
        title="Chat"
        description="Ask the built-in assistant, or pick one of your agents for a focused conversation."
        icon={BrainCircuit}
        actions={
          <Link href="/aiverse" className="text-sm text-slate-400 transition hover:text-white">
            ← Back to AIVERSE
          </Link>
        }
      />
      <ChatView
        conversationId={null}
        initialMessages={[]}
        agent={selected}
        agents={agents}
        aiConfigured={isAiConfigured()}
      />
    </div>
  );
}
