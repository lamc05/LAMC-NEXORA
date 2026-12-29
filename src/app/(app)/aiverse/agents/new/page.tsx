import Link from 'next/link';
import type { Metadata } from 'next';
import { Bot } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { PageHeader } from '@/components/ui/page-header';
import { AgentForm } from '@/components/aiverse/agent-form';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'AIVERSE · New agent' };

export default async function NewAgentPage() {
  await requireProfile();

  return (
    <div className="animate-fade-up mx-auto max-w-2xl">
      <PageHeader
        eyebrow="AIVERSE"
        title="Create an AI agent"
        description="Give the agent a clear role and rules. You can chat with it right away and share it with the community."
        icon={Bot}
        actions={
          <Link href="/aiverse" className="text-sm text-slate-400 transition hover:text-white">
            ← Back to AIVERSE
          </Link>
        }
      />
      <AgentForm mode="create" />
    </div>
  );
}
