import Link from 'next/link';
import type { Metadata } from 'next';
import { Bot, BrainCircuit, MessageSquare, Pencil, Plus, Sparkles } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { isAiConfigured } from '@/lib/env';
import { PageHeader } from '@/components/ui/page-header';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { buttonClassName } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { EmptyState } from '@/components/ui/empty-state';
import { DeleteConversationButton } from '@/components/aiverse/conversation-actions';
import { formatRelative } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'AIVERSE · AI tools and agents' };

interface AgentRow {
  id: string;
  owner_id: string;
  name: string;
  description: string;
  model: string;
  is_public: boolean;
  owner: { username: string; display_name: string; avatar_url: string | null } | null;
}

interface ConversationRow {
  id: string;
  title: string;
  updated_at: string;
  agent: { id: string; name: string } | null;
}

export default async function AiversePage() {
  const { supabase, user, profile } = await requireProfile();
  const aiConfigured = isAiConfigured();

  const [agentsRes, conversationsRes] = await Promise.all([
    supabase
      .from('ai_agents')
      .select(
        'id, owner_id, name, description, model, is_public, owner:profiles!ai_agents_owner_id_fkey(username, display_name, avatar_url)',
      )
      .order('created_at', { ascending: false })
      .limit(30),
    supabase
      .from('ai_conversations')
      .select('id, title, updated_at, agent:ai_agents!ai_conversations_agent_id_fkey(id, name)')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(8),
  ]);

  const agents = (agentsRes.data ?? []) as unknown as AgentRow[];
  const conversations = (conversationsRes.data ?? []) as unknown as ConversationRow[];
  const isAdmin = profile.role === 'admin';

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Module 02"
        title="AIVERSE"
        description="AI tools and agents. Chat with the built-in assistant or create your own specialist agents powered by Gemini."
        icon={BrainCircuit}
        actions={
          <Link href="/aiverse/agents/new" className={buttonClassName()}>
            <Plus className="h-4 w-4" aria-hidden />
            New agent
          </Link>
        }
      />

      {!aiConfigured ? (
        <Alert tone="warning" className="mb-6">
          <span className="font-medium">AI is not configured on this server yet.</span> Add{' '}
          <code className="rounded bg-white/10 px-1 py-0.5 text-xs">GEMINI_API_KEY</code> to{' '}
          <code className="rounded bg-white/10 px-1 py-0.5 text-xs">.env.local</code> (or your hosting
          environment) and restart the app. You can still create agents now; chat starts working as soon as the
          key is in place.
        </Alert>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-6">
          <Card className="relative overflow-hidden p-5 sm:p-6">
            <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-cyan-500/20 blur-3xl" />
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-cyan-300">Built-in assistant</p>
                <h2 className="mt-1.5 flex items-center gap-2 text-lg font-semibold text-white">
                  <Sparkles className="h-5 w-5 text-cyan-300" aria-hidden />
                  NEXORA Assistant
                </h2>
                <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-slate-400">
                  A general helper for questions about code, projects, writing and anything else. Every
                  conversation is saved to your account.
                </p>
              </div>
              <Link href="/aiverse/chat" className={buttonClassName({ className: 'shrink-0' })}>
                <MessageSquare className="h-4 w-4" aria-hidden />
                Open chat
              </Link>
            </div>
          </Card>

          <section aria-labelledby="agents-heading">
            <div className="mb-3 flex items-end justify-between">
              <div>
                <h2 id="agents-heading" className="text-lg font-semibold tracking-tight text-white">
                  Agents
                </h2>
                <p className="text-sm text-slate-500">Public agents from the community and your private ones.</p>
              </div>
            </div>

            {agents.length === 0 ? (
              <EmptyState
                icon={Bot}
                title="No agents yet"
                description="Create an agent with its own instructions, model and temperature. Share it publicly or keep it private."
                action={
                  <Link href="/aiverse/agents/new" className={buttonClassName({ size: 'sm' })}>
                    <Plus className="h-4 w-4" aria-hidden />
                    New agent
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {agents.map((agent) => {
                  const canEdit = agent.owner_id === user.id || isAdmin;
                  return (
                    <article key={agent.id} className="surface surface-hover flex flex-col p-4 sm:p-5">
                      <div className="flex items-start gap-3">
                        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-sky-500 to-blue-600 text-white">
                          <Bot className="h-4 w-4" aria-hidden />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-sm font-semibold text-white">{agent.name}</h3>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="chip border-cyan-400/20 bg-cyan-500/10 text-cyan-200">{agent.model}</span>
                            {!agent.is_public ? <Badge tone="warning">Private</Badge> : null}
                          </div>
                        </div>
                      </div>

                      <p className="mt-3 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-400">
                        {agent.description || 'No description yet.'}
                      </p>

                      {agent.owner ? (
                        <Link
                          href={`/u/${agent.owner.username}`}
                          className="mt-3 inline-flex items-center gap-2 text-xs text-slate-500 transition hover:text-slate-300"
                        >
                          <Avatar src={agent.owner.avatar_url} name={agent.owner.display_name} size="xs" />
                          by {agent.owner.display_name}
                        </Link>
                      ) : null}

                      <div className="mt-4 flex items-center gap-2 border-t border-white/[0.06] pt-3">
                        <Link href={`/aiverse/chat?agent=${agent.id}`} className={buttonClassName({ size: 'sm' })}>
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden />
                          Chat
                        </Link>
                        {canEdit ? (
                          <Link
                            href={`/aiverse/agents/${agent.id}/edit`}
                            className={buttonClassName({ variant: 'secondary', size: 'sm' })}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden />
                            Edit
                          </Link>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-4">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <MessageSquare className="h-4 w-4 text-cyan-300" aria-hidden />
              Recent chats
            </h2>
            {conversations.length === 0 ? (
              <p className="mt-3 text-sm leading-relaxed text-slate-500">
                No conversations yet. Open the assistant to start your first chat.
              </p>
            ) : (
              <ul className="mt-3 space-y-1">
                {conversations.map((conversation) => (
                  <li key={conversation.id} className="flex items-center gap-1">
                    <Link
                      href={`/aiverse/chat/${conversation.id}`}
                      className="min-w-0 flex-1 rounded-lg px-2 py-2 transition hover:bg-white/[0.05]"
                    >
                      <p className="truncate text-sm text-slate-200">{conversation.title}</p>
                      <p className="truncate text-[11px] text-slate-500">
                        {conversation.agent?.name ?? 'NEXORA Assistant'} · {formatRelative(conversation.updated_at)}
                      </p>
                    </Link>
                    <DeleteConversationButton conversationId={conversation.id} />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-white">How it works</h2>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-400">
              <li>Your API key stays on the server. The browser never sees it.</li>
              <li>Agents are saved with their instructions, model and temperature.</li>
              <li>Public agents can be used by anyone. Private agents stay with you.</li>
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  );
}
