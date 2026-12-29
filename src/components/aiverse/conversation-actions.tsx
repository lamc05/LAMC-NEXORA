'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { apiRequest, errorMessage } from '@/lib/client-api';

export function DeleteConversationButton({
  conversationId,
  redirectTo,
}: {
  conversationId: string;
  /** When set, navigate there after deleting (used on the chat page). */
  redirectTo?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function remove() {
    if (loading) return;
    if (!window.confirm('Delete this conversation and its messages?')) return;
    setLoading(true);
    try {
      await apiRequest(`/api/ai/conversations/${conversationId}`, { method: 'DELETE' });
      if (redirectTo) router.push(redirectTo);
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
      aria-label="Delete conversation"
    >
      <Trash2 className="h-3.5 w-3.5" aria-hidden />
    </button>
  );
}
