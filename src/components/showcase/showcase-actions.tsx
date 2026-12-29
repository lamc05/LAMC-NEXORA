'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Heart, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { apiRequest, errorMessage } from '@/lib/client-api';
import { cn } from '@/lib/utils';

export function ShowcaseLikeButton({
  itemId,
  initialLiked,
  initialCount,
}: {
  itemId: string;
  initialLiked: boolean;
  initialCount: number;
}) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(initialCount);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const result = await apiRequest<{ liked: boolean }>(`/api/showcase/${itemId}`, {
        body: { action: 'toggle_like' },
      });
      setLiked(result.liked);
      setCount((value) => Math.max(0, value + (result.liked ? 1 : -1)));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Button
        variant={liked ? 'secondary' : 'primary'}
        loading={loading}
        onClick={() => void toggle()}
        aria-pressed={liked}
      >
        {!loading ? <Heart className={cn('h-4 w-4', liked ? 'fill-rose-400 text-rose-400' : '')} aria-hidden /> : null}
        {liked ? 'Liked' : 'Like'} · {count}
      </Button>
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}
    </div>
  );
}

export function ShowcasePublishToggle({
  itemId,
  status,
}: {
  itemId: string;
  status: 'draft' | 'published';
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const next = status === 'published' ? 'draft' : 'published';

  async function toggle() {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      await apiRequest(`/api/showcase/${itemId}`, { method: 'PATCH', body: { status: next } });
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Button variant="secondary" size="sm" loading={loading} onClick={() => void toggle()}>
        {!loading ? next === 'published' ? <Eye className="h-4 w-4" aria-hidden /> : <EyeOff className="h-4 w-4" aria-hidden /> : null}
        {next === 'published' ? 'Publish' : 'Unpublish'}
      </Button>
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}
    </div>
  );
}

export function ShowcaseDeleteButton({ itemId }: { itemId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    if (loading) return;
    if (!window.confirm('Delete this showcase item? This cannot be undone.')) return;
    setLoading(true);
    setError(null);
    try {
      await apiRequest(`/api/showcase/${itemId}`, { method: 'DELETE' });
      router.push('/showcase');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1">
      <Button variant="ghost" size="sm" loading={loading} onClick={() => void remove()}>
        {!loading ? <Trash2 className="h-4 w-4" aria-hidden /> : null}
        Delete
      </Button>
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}
    </div>
  );
}
