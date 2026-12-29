import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { Bot } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { PageHeader } from '@/components/ui/page-header';
import { AgentForm, DeleteAgentButton } from '@/components/aiverse/agent-form';
import { canManageContent } from '@/lib/permissions';
import type { AiAgent } from '@/types';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'AIVERSE · Edit agent' };

export default async function EditAgentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const { supabase, user, profile } = await requireProfile();
  const { data } = await supabase.from('ai_agents').select('*').eq('id', id).maybeSingle();
  if (!data) notFound();
  const agent = data as AiAgent;

  if (!canManageContent({ id: user.id, role: profile.role }, agent.owner_id)) notFound();

  return (
    <div className="animate-fade-up mx-auto max-w-2xl">
      <PageHeader
        eyebrow="AIVERSE"
        title="Edit agent"
        description={`Update the instructions and settings for ${agent.name}.`}
        icon={Bot}
        actions={
          <Link href="/aiverse" className="text-sm text-slate-400 transition hover:text-white">
            ← Back to AIVERSE
          </Link>
        }
      />
      <AgentForm
        mode="edit"
        initial={{
          id: agent.id,
          name: agent.name,
          description: agent.description,
          systemPrompt: agent.system_prompt,
          model: agent.model,
          temperature: Number(agent.temperature),
          isPublic: agent.is_public,
        }}
      />
      <div className="surface mt-4 border-rose-400/15 p-5">
        <h2 className="text-sm font-semibold text-white">Danger zone</h2>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
          Deleting the agent keeps existing conversations, but they use the default assistant from then on.
        </p>
        <div className="mt-4">
          <DeleteAgentButton agentId={agent.id} />
        </div>
      </div>
    </div>
  );
}
