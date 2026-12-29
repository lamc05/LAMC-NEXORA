'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { Select, Textarea } from '@/components/ui/form';
import { apiRequest, errorMessage } from '@/lib/client-api';

export interface CommunityOption {
  id: string;
  name: string;
}

export function PostComposer({
  communities = [],
  fixedCommunityId = null,
  placeholder = 'Share an update, an idea or your progress...',
}: {
  communities?: CommunityOption[];
  fixedCommunityId?: string | null;
  placeholder?: string;
}) {
  const router = useRouter();
  const [body, setBody] = useState('');
  const [tags, setTags] = useState('');
  const [communityId, setCommunityId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!body.trim()) {
      setError('Write something to post.');
      return;
    }
    setLoading(true);
    try {
      await apiRequest('/api/posts', {
        body: {
          body,
          tags,
          communityId: fixedCommunityId ?? (communityId || null),
        },
      });
      setBody('');
      setTags('');
      setCommunityId('');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="surface space-y-3 p-4 sm:p-5" noValidate>
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        maxLength={4000}
        rows={3}
        placeholder={placeholder}
        aria-label="Post text"
        className="min-h-[96px]"
      />
      {error ? <Alert tone="error">{error}</Alert> : null}
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <input
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          maxLength={300}
          placeholder="#tags (comma or space separated)"
          aria-label="Tags"
          className="input-base h-10 flex-1 text-xs"
        />
        {!fixedCommunityId && communities.length > 0 ? (
          <Select
            value={communityId}
            onChange={(e) => setCommunityId(e.target.value)}
            aria-label="Post to community"
            className="h-10 py-0 text-xs sm:w-48"
          >
            <option value="">No community</option>
            {communities.map((community) => (
              <option key={community.id} value={community.id}>
                {community.name}
              </option>
            ))}
          </Select>
        ) : null}
        <Button type="submit" loading={loading} disabled={!body.trim()} className="sm:w-auto">
          {!loading ? <Send className="h-4 w-4" aria-hidden /> : null}
          Post
        </Button>
      </div>
      <p className="text-[11px] text-slate-500">{body.length}/4000 characters</p>
    </form>
  );
}
