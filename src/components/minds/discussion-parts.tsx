'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowUp, CheckCircle2, Send, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { apiRequest, errorMessage } from '@/lib/client-api';
import { cn } from '@/lib/utils';

export function VoteButton({
  discussionId,
  initialVoted,
  initialCount,
}: {
  discussionId: string;
  initialVoted: boolean;
  initialCount: number;
}) {
  const [voted, setVoted] = useState(initialVoted);
  const [count, setCount] = useState(initialCount);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const result = await apiRequest<{ voted: boolean }>(`/api/discussions/${discussionId}`, {
        body: { action: 'toggle_vote' },
      });
      setVoted(result.voted);
      setCount((value) => Math.max(0, value + (result.voted ? 1 : -1)));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-1">
      <button
        type="button"
        onClick={() => void toggle()}
        disabled={loading}
        aria-pressed={voted}
        aria-label={voted ? 'Remove upvote' : 'Upvote'}
        className={cn(
          'inline-flex h-11 w-11 items-center justify-center rounded-xl border transition active:scale-95 disabled:opacity-60',
          voted
            ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
            : 'border-white/10 bg-white/[0.04] text-slate-400 hover:border-white/25 hover:text-white',
        )}
      >
        <ArrowUp className="h-5 w-5" aria-hidden />
      </button>
      <span className="text-xs font-semibold text-slate-300">{count}</span>
      {error ? <span className="max-w-[80px] text-center text-[10px] text-rose-300">{error}</span> : null}
    </div>
  );
}

export function ReplyForm({ discussionId }: { discussionId: string }) {
  const router = useRouter();
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!body.trim()) return;
    setError(null);
    setLoading(true);
    try {
      await apiRequest(`/api/discussions/${discussionId}/replies`, { body: { body } });
      setBody('');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3" noValidate>
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={4000}
        rows={3}
        placeholder="Write a helpful reply..."
        aria-label="Your reply"
        className="input-base min-h-[96px] resize-y leading-relaxed"
      />
      {error ? <p className="text-xs text-rose-300" role="alert">{error}</p> : null}
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] text-slate-500">{body.length}/4000</span>
        <Button type="submit" size="sm" loading={loading} disabled={!body.trim()}>
          {!loading ? <Send className="h-4 w-4" aria-hidden /> : null}
          Post reply
        </Button>
      </div>
    </form>
  );
}

export function AcceptButton({
  discussionId,
  replyId,
  accepted,
  canAccept,
}: {
  discussionId: string;
  replyId: string;
  accepted: boolean;
  canAccept: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!accepted && !canAccept) return null;

  async function toggle() {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      await apiRequest(`/api/discussions/${discussionId}`, {
        method: 'PATCH',
        body: { action: 'accept_reply', replyId: accepted ? null : replyId },
      });
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={() => void toggle()}
        disabled={loading}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition disabled:opacity-60',
          accepted
            ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
            : 'border-white/10 text-slate-400 hover:border-emerald-400/35 hover:text-emerald-200',
        )}
      >
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
        {accepted ? 'Accepted answer' : canAccept ? 'Mark as answer' : ''}
      </button>
      {error ? <span className="text-[10px] text-rose-300">{error}</span> : null}
    </span>
  );
}

export function DeleteReplyButton({ replyId }: { replyId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function remove() {
    if (loading) return;
    if (!window.confirm('Delete this reply?')) return;
    setLoading(true);
    try {
      await apiRequest(`/api/replies/${replyId}`, { method: 'DELETE' });
      router.refresh();
    } catch (err) {
      window.alert(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void remove()}
      disabled={loading}
      className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
      aria-label="Delete reply"
    >
      <Trash2 className="h-3.5 w-3.5" aria-hidden />
    </button>
  );
}

export function DeleteDiscussionButton({ discussionId }: { discussionId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    if (loading) return;
    if (!window.confirm('Delete this discussion and all its replies? This cannot be undone.')) return;
    setLoading(true);
    setError(null);
    try {
      await apiRequest(`/api/discussions/${discussionId}`, { method: 'DELETE' });
      router.push('/minds');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <Button variant="ghost" size="sm" loading={loading} onClick={() => void remove()}>
        {!loading ? <Trash2 className="h-4 w-4" aria-hidden /> : null}
        Delete
      </Button>
      {error ? <span className="text-[11px] text-rose-300">{error}</span> : null}
    </span>
  );
}
