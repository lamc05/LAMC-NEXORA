'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Bot, Save, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { Field, Input, Select, Textarea } from '@/components/ui/form';
import { apiRequest, errorMessage } from '@/lib/client-api';
import { AI_MODELS, DEFAULT_AI_MODEL } from '@/lib/ai/provider';

export interface AgentFormInitial {
  id?: string;
  name: string;
  description: string;
  systemPrompt: string;
  model: string;
  temperature: number;
  isPublic: boolean;
}

const PROMPT_TEMPLATE = `You are a helpful specialist agent. Your job is to help the user with:
- ...

Rules:
- Be clear and practical.
- Say plainly when you are not sure.
- Keep answers focused on the user's goal.`;

export function AgentForm({
  mode,
  initial,
}: {
  mode: 'create' | 'edit';
  initial?: Partial<AgentFormInitial>;
}) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [systemPrompt, setSystemPrompt] = useState(initial?.systemPrompt ?? '');
  const [model, setModel] = useState(initial?.model ?? DEFAULT_AI_MODEL);
  const [temperature, setTemperature] = useState(String(initial?.temperature ?? 0.7));
  const [isPublic, setIsPublic] = useState(initial?.isPublic ?? true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const payload = {
      name,
      description,
      systemPrompt,
      model,
      temperature: Number(temperature),
      isPublic,
    };
    try {
      if (mode === 'create') {
        await apiRequest('/api/ai/agents', { body: payload });
      } else if (initial?.id) {
        await apiRequest(`/api/ai/agents/${initial.id}`, { method: 'PATCH', body: payload });
      }
      router.push('/aiverse');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="surface space-y-5 p-5 sm:p-6" noValidate>
      {error ? <Alert tone="error">{error}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Agent name" htmlFor="agent-name">
          <Input
            id="agent-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            required
            placeholder="Code Review Coach"
          />
        </Field>
        <Field label="Description" htmlFor="agent-description" hint="Shown on the agent card.">
          <Input
            id="agent-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={400}
            placeholder="Reviews pull requests and suggests improvements"
          />
        </Field>
      </div>

      <Field
        label="Instructions (system prompt)"
        htmlFor="agent-prompt"
        hint="Tell the agent who it is, what it should do and how it should answer. The prompt stays on the server."
      >
        <Textarea
          id="agent-prompt"
          value={systemPrompt}
          onChange={(e) => setSystemPrompt(e.target.value)}
          maxLength={8000}
          rows={9}
          required
          className="min-h-[200px] font-mono text-xs leading-relaxed"
          placeholder={PROMPT_TEMPLATE}
        />
      </Field>
      {systemPrompt.length < 10 ? (
        <button
          type="button"
          className="link text-xs"
          onClick={() => setSystemPrompt(PROMPT_TEMPLATE)}
        >
          Use the starter template
        </button>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Model" htmlFor="agent-model" hint="Gemini models served through the server.">
          <Select id="agent-model" value={model} onChange={(e) => setModel(e.target.value)}>
            {AI_MODELS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Temperature" htmlFor="agent-temperature" hint="0 = focused and factual. 2 = more creative.">
          <Input
            id="agent-temperature"
            type="number"
            step="0.1"
            min="0"
            max="2"
            value={temperature}
            onChange={(e) => setTemperature(e.target.value)}
            required
          />
        </Field>
      </div>

      <label className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3.5 text-sm text-slate-300">
        <input
          type="checkbox"
          checked={isPublic}
          onChange={(e) => setIsPublic(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-violet-500"
        />
        <span>
          <span className="block font-medium text-white">Public agent</span>
          <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
            Public agents appear in AIVERSE for everyone. Private agents are visible only to you.
          </span>
        </span>
      </label>

      <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" loading={loading}>
          {!loading ? mode === 'create' ? <Bot className="h-4 w-4" aria-hidden /> : <Save className="h-4 w-4" aria-hidden /> : null}
          {mode === 'create' ? 'Create agent' : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}

export function DeleteAgentButton({ agentId }: { agentId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    if (loading) return;
    if (!window.confirm('Delete this agent? Existing conversations keep their history but use the default assistant.')) return;
    setLoading(true);
    setError(null);
    try {
      await apiRequest(`/api/ai/agents/${agentId}`, { method: 'DELETE' });
      router.push('/aiverse');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Button variant="danger" loading={loading} onClick={() => void remove()}>
        {!loading ? <Trash2 className="h-4 w-4" aria-hidden /> : null}
        Delete agent
      </Button>
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}
    </div>
  );
}
