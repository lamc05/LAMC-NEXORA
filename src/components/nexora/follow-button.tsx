'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus, UserRoundCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { apiRequest, errorMessage } from '@/lib/client-api';

export function FollowButton({
  username,
  initialFollowing,
}: {
  username: string;
  initialFollowing: boolean;
}) {
  const router = useRouter();
  const [following, setFollowing] = useState(initialFollowing);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggle() {
    setLoading(true);
    setError(null);
    try {
      const result = await apiRequest<{ following: boolean }>('/api/follows', {
        body: { username },
      });
      setFollowing(result.following);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <Button variant={following ? 'secondary' : 'primary'} loading={loading} onClick={() => void toggle()}>
        {!loading ? (
          following ? (
            <UserRoundCheck className="h-4 w-4" aria-hidden />
          ) : (
            <UserPlus className="h-4 w-4" aria-hidden />
          )
        ) : null}
        {following ? 'Following' : 'Follow'}
      </Button>
      {error ? <p className="text-xs text-rose-300">{error}</p> : null}
    </div>
  );
}
