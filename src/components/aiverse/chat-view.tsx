'use client';

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, Bot, Send, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { apiRequest, errorMessage } from '@/lib/client-api';
import { cn } from '@/lib/utils';
import { DeleteConversationButton } from '@/components/aiverse/conversation-actions';

export interface ChatAgentOption {
  id: string;
  name: string;
  description: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  model?: string | null;
}

const SUGGESTIONS = [
  'Give me 3 ideas for my next coding project.',
  'Explain Row Level Security in simple words.',
  'Help me write a short launch post for my portfolio.',
];

export function ChatView({
  conversationId: initialConversationId,
  initialMessages,
  agent,
  agents,
  aiConfigured,
}: {
  conversationId: string | null;
  initialMessages: ChatMessage[];
  agent: ChatAgentOption | null;
  agents: ChatAgentOption[];
  aiConfigured: boolean;
}) {
  const router = useRouter();
  const [conversationId, setConversationId] = useState<string | null>(initialConversationId);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const agentName = agent?.name ?? 'NEXORA Assistant';

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, sending]);

  async function sendMessage(text: string) {
    const clean = text.trim();
    if (!clean || sending) return;
    if (!aiConfigured) {
      setError('AI is not configured. Add GEMINI_API_KEY to .env.local on the server, then restart the app.');
      return;
    }

    setSending(true);
    setError(null);
    const tempId = `local-${Date.now()}`;
    setMessages((prev) => [...prev, { id: tempId, role: 'user', content: clean }]);
    setInput('');

    try {
      const result = await apiRequest<{ conversationId: string; message: ChatMessage; created: boolean }>('/api/ai/chat', {
        body: { conversationId, agentId: agent?.id ?? null, message: clean },
      });

      if (!conversationId || result.created) {
        // New conversation: reload the page so the URL and history are real.
        setConversationId(result.conversationId);
        router.replace(`/aiverse/chat/${result.conversationId}`);
        router.refresh();
        return;
      }

      setMessages((prev) => [...prev, result.message]);
    } catch (err) {
      setError(errorMessage(err));
      setMessages((prev) => prev.filter((message) => message.id !== tempId));
      setInput(clean);
    } finally {
      setSending(false);
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void sendMessage(input);
    }
  }

  return (
    <div className="surface flex min-h-[70vh] flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-sky-500 to-blue-600 text-white">
            <Bot className="h-4 w-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-semibold text-white">{agentName}</h1>
            <p className="truncate text-xs text-slate-500">
              {agent?.description || 'Built-in helper for the LAMC NEXORA platform'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/aiverse" className="text-xs text-slate-400 transition hover:text-white">
            All agents
          </Link>
          {conversationId ? (
            <DeleteConversationButton conversationId={conversationId} redirectTo="/aiverse" />
          ) : null}
        </div>
      </div>

      {!conversationId ? (
        <div className="border-b border-white/[0.06] px-4 py-3 sm:px-5">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">Choose an agent</p>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/aiverse/chat"
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs font-medium transition',
                !agent
                  ? 'border-cyan-400/40 bg-cyan-500/15 text-white'
                  : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white',
              )}
            >
              NEXORA Assistant
            </Link>
            {agents.map((option) => (
              <Link
                key={option.id}
                href={`/aiverse/chat?agent=${option.id}`}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs font-medium transition',
                  agent?.id === option.id
                    ? 'border-cyan-400/40 bg-cyan-500/15 text-white'
                    : 'border-white/10 bg-white/[0.03] text-slate-400 hover:border-white/25 hover:text-white',
                )}
              >
                {option.name}
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
        {messages.length === 0 ? (
          <div className="mx-auto flex max-w-md flex-col items-center py-8 text-center">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400/25 via-sky-500/20 to-blue-600/25 text-cyan-200">
              <Sparkles className="h-6 w-6" aria-hidden />
            </span>
            <h2 className="mt-4 text-lg font-semibold text-white">How can {agentName} help?</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
              Your conversation is saved to your account. Try one of these to start:
            </p>
            <div className="mt-5 flex flex-col gap-2">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    setInput(suggestion);
                    inputRef.current?.focus();
                  }}
                  className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2 text-left text-sm text-slate-300 transition hover:border-cyan-400/30 hover:text-white"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={cn('flex gap-3', message.role === 'user' ? 'justify-end' : 'justify-start')}
            >
              {message.role === 'assistant' ? (
                <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-sky-500 to-blue-600 text-white">
                  <Bot className="h-4 w-4" aria-hidden />
                </span>
              ) : null}
              <div
                className={cn(
                  'max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed sm:max-w-[75%]',
                  message.role === 'user'
                    ? 'rounded-br-md bg-gradient-to-br from-brand-600 to-indigo-600 text-white shadow-lg shadow-indigo-500/15'
                    : 'rounded-bl-md border border-white/[0.07] bg-white/[0.04] text-slate-200',
                )}
              >
                {message.content}
                {message.role === 'assistant' && message.model ? (
                  <p className="mt-1.5 text-[10px] text-slate-500">via {message.model}</p>
                ) : null}
              </div>
            </div>
          ))
        )}

        {sending ? (
          <div className="flex gap-3">
            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 via-sky-500 to-blue-600 text-white">
              <Bot className="h-4 w-4" aria-hidden />
            </span>
            <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-white/[0.07] bg-white/[0.04] px-4 py-3.5">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-300 [animation-delay:-0.3s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-300 [animation-delay:-0.15s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-cyan-300" />
              <span className="sr-only">The assistant is thinking</span>
            </div>
          </div>
        ) : null}
        <div ref={endRef} />
      </div>

      <div className="border-t border-white/[0.06] px-4 py-4 sm:px-5">
        {!aiConfigured ? (
          <Alert tone="warning" className="mb-3">
            <span className="font-medium">AI is not configured yet.</span> Ask the owner to add{' '}
            <code className="rounded bg-white/10 px-1 py-0.5 text-xs">GEMINI_API_KEY</code> to the server
            environment and restart the app. You can read old conversations, but new replies need the key.
          </Alert>
        ) : null}
        {error ? (
          <Alert tone="error" className="mb-3">
            <span className="inline-flex items-start gap-1.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {error}
            </span>
          </Alert>
        ) : null}

        <form onSubmit={onSubmit} className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            disabled={!aiConfigured || sending}
            rows={2}
            maxLength={8000}
            placeholder={aiConfigured ? `Message ${agentName}...` : 'AI is not configured'}
            aria-label="Message"
            className="input-base min-h-[52px] flex-1 resize-none leading-relaxed"
          />
          <Button
            type="submit"
            size="md"
            loading={sending}
            disabled={!aiConfigured || !input.trim()}
            className="h-[52px] shrink-0 px-4"
            aria-label="Send message"
          >
            {!sending ? <Send className="h-4 w-4" aria-hidden /> : null}
          </Button>
        </form>
        <p className="mt-2 text-[11px] text-slate-500">Enter sends · Shift + Enter adds a new line</p>
      </div>
    </div>
  );
}
