'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { LogIn, LogOut, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { Field, Input, Textarea } from '@/components/ui/form';
import { apiRequest, errorMessage } from '@/lib/client-api';

export function JoinButton({
  communityId,
  initialJoined,
  size = 'sm',
}: {
  communityId: string;
  initialJoined: boolean;
  size?: 'sm' | 'md';
}) {
  const router = useRouter();
  const [joined, setJoined] = useState(initialJoined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setLoading(true);
    setError(null);
    try {
      const result = await apiRequest<{ joined: boolean }>(`/api/communities/${communityId}`, {
        body: { action: 'toggle_join' },
      });
      setJoined(result.joined);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button variant={joined ? 'secondary' : 'primary'} size={size} loading={loading} onClick={() => void toggle()}>
        {!loading ? joined ? <LogOut className="h-3.5 w-3.5" aria-hidden /> : <LogIn className="h-3.5 w-3.5" aria-hidden /> : null}
        {joined ? 'Leave' : 'Join'}
      </Button>
      {error ? <p className="max-w-[220px] text-right text-[11px] text-rose-300">{error}</p> : null}
    </div>
  );
}

export function CommunityCreateForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await apiRequest<{ ok: boolean; community: { slug: string } }>('/api/communities', {
        body: { name, description },
      });
      setName('');
      setDescription('');
      router.push(`/nexora/communities/${result.community.slug}`);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="surface space-y-4 p-4 sm:p-5" noValidate>
      <h2 className="text-sm font-semibold text-white">Create a community</h2>
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field label="Name" htmlFor="community-name" hint="The URL slug is created from the name.">
        <Input
          id="community-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          required
          placeholder="Next.js Builders"
        />
      </Field>
      <Field label="Description" htmlFor="community-description">
        <Textarea
          id="community-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={500}
          placeholder="Who is this community for, and what do members share?"
          className="min-h-[80px]"
        />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" loading={loading}>
          {!loading ? <Plus className="h-4 w-4" aria-hidden /> : null}
          Create community
        </Button>
      </div>
    </form>
  );
}
