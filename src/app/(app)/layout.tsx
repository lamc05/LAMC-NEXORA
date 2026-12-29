import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/env';
import { getSessionProfile } from '@/lib/auth';
import { AppShell } from '@/components/layout/app-shell';
import { SetupRequired } from '@/components/layout/setup-required';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: ReactNode }) {
  if (!isSupabaseConfigured()) {
    return <SetupRequired />;
  }

  const session = await getSessionProfile();
  if (!session) redirect('/login');

  const { supabase, user, profile } = session;

  const { count } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .is('read_at', null);

  return (
    <AppShell
      profile={{
        id: profile.id,
        username: profile.username,
        display_name: profile.display_name,
        avatar_url: profile.avatar_url,
        role: profile.role,
      }}
      unread={count ?? 0}
    >
      {children}
    </AppShell>
  );
}
