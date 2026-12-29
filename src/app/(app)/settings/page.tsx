import Link from 'next/link';
import type { Metadata } from 'next';
import { Settings } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { PageHeader } from '@/components/ui/page-header';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ROLE_LABELS, isUserRole } from '@/lib/permissions';
import { formatDate } from '@/lib/utils';
import { ProfileForm } from './profile-form';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Settings' };

export default async function SettingsPage() {
  const { profile, user } = await requireProfile();
  const role = isUserRole(profile.role) ? profile.role : 'member';

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="Settings"
        description="This profile is shared by every module: NEXORA, AIVERSE, BUILDVERSE, MINDS, SHOWCASE and ORBIT."
        icon={Settings}
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <ProfileForm
          initial={{
            displayName: profile.display_name,
            username: profile.username,
            headline: profile.headline ?? '',
            bio: profile.bio ?? '',
            location: profile.location ?? '',
            website: profile.website ?? '',
            avatarUrl: profile.avatar_url,
          }}
        />

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-white">Account</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">Email</dt>
                <dd className="mt-0.5 break-all text-slate-200">{user.email ?? '-'}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">Role</dt>
                <dd className="mt-1">
                  <Badge tone={role === 'admin' ? 'danger' : role === 'creator' ? 'cyan' : 'brand'}>
                    {ROLE_LABELS[role]}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">Member since</dt>
                <dd className="mt-0.5 text-slate-200">{formatDate(profile.created_at)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">User ID</dt>
                <dd className="mt-0.5 break-all font-mono text-[11px] text-slate-400">{user.id}</dd>
              </div>
            </dl>
          </Card>

          <Card className="p-5">
            <h2 className="text-sm font-semibold text-white">Permissions</h2>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-400">
              <li>You own everything you create and can edit or delete it.</li>
              <li>Admins can moderate any content and feature SHOWCASE items.</li>
              <li>Private projects and teams are visible only to their members.</li>
            </ul>
            <Link href={`/u/${profile.username}`} className="link mt-4 inline-block text-sm">
              View my public profile →
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
