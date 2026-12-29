'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Trash2, UserPlus, X } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { Select } from '@/components/ui/form';
import { apiRequest, errorMessage } from '@/lib/client-api';
import { canManageContent, canManageMembers } from '@/lib/permissions';
import type { ProjectMember, PublicProfile } from '@/types';

interface MemberItem extends ProjectMember {
  profile: PublicProfile | null;
}

export function ProjectMembersPanel({
  projectId,
  projectName,
  ownerId,
  members,
  currentUser,
}: {
  projectId: string;
  projectName: string;
  ownerId: string;
  members: MemberItem[];
  currentUser: { id: string; role: string };
}) {
  const router = useRouter();
  const actor = { id: currentUser.id, role: currentUser.role };
  const mayManage = canManageMembers(actor, ownerId);
  const mayDelete = canManageContent(actor, ownerId);

  const [username, setUsername] = useState('');
  const [role, setRole] = useState<'member' | 'maintainer'>('member');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function addMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!username.trim() || busy) return;
    setBusy('add');
    setError(null);
    setNotice(null);
    try {
      await apiRequest(`/api/projects/${projectId}`, {
        body: { action: 'add_member', username: username.trim().toLowerCase(), role },
      });
      setUsername('');
      setNotice('Member saved.');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function removeMember(userId: string) {
    if (busy) return;
    if (!window.confirm('Remove this member from the project?')) return;
    setBusy(`remove-${userId}`);
    setError(null);
    setNotice(null);
    try {
      await apiRequest(`/api/projects/${projectId}`, {
        body: { action: 'remove_member', userId },
      });
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function deleteProject() {
    if (busy) return;
    if (!window.confirm(`Delete "${projectName}"? This cannot be undone.`)) return;
    setBusy('delete');
    setError(null);
    try {
      await apiRequest(`/api/projects/${projectId}`, { method: 'DELETE' });
      router.push('/buildverse');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="surface p-5">
        <h2 className="text-sm font-semibold text-white">Collaborators</h2>
        {error ? <Alert tone="error" className="mt-3">{error}</Alert> : null}
        {notice ? <Alert tone="success" className="mt-3">{notice}</Alert> : null}

        <ul className="mt-4 space-y-3">
          {members.map((member) => {
            const isOwnerRow = member.user_id === ownerId;
            const canRemove = !isOwnerRow && (mayManage || member.user_id === currentUser.id);
            return (
              <li key={member.user_id} className="flex items-center gap-3">
                <Avatar src={member.profile?.avatar_url} name={member.profile?.display_name ?? 'Member'} size="sm" />
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/u/${member.profile?.username ?? ''}`}
                    className="block truncate text-sm font-medium text-slate-200 hover:underline"
                  >
                    {member.profile?.display_name ?? 'Member'}
                  </Link>
                  <p className="truncate text-xs text-slate-500">@{member.profile?.username ?? 'member'}</p>
                </div>
                <Badge tone={member.role === 'owner' ? 'brand' : member.role === 'maintainer' ? 'cyan' : 'neutral'}>
                  {member.role}
                </Badge>
                {canRemove ? (
                  <button
                    type="button"
                    onClick={() => void removeMember(member.user_id)}
                    disabled={busy === `remove-${member.user_id}`}
                    className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
                    aria-label={`Remove ${member.profile?.display_name ?? 'member'}`}
                  >
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>

        {mayManage ? (
          <form onSubmit={addMember} className="mt-5 space-y-2.5 border-t border-white/[0.06] pt-4" noValidate>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Add a collaborator</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                placeholder="username"
                aria-label="Username to add"
                maxLength={20}
                className="input-base h-10 flex-1"
              />
              <Select
                value={role}
                onChange={(e) => setRole(e.target.value === 'maintainer' ? 'maintainer' : 'member')}
                aria-label="Member role"
                className="h-10 py-0 sm:w-36"
              >
                <option value="member">Member</option>
                <option value="maintainer">Maintainer</option>
              </Select>
              <Button type="submit" size="sm" className="h-10" loading={busy === 'add'} disabled={!username.trim()}>
                {busy !== 'add' ? <UserPlus className="h-4 w-4" aria-hidden /> : null}
                Add
              </Button>
            </div>
            <p className="text-[11px] text-slate-500">The person must already have a NEXORA account.</p>
          </form>
        ) : null}
      </div>

      {mayDelete ? (
        <div className="surface border-rose-400/15 p-5">
          <h2 className="text-sm font-semibold text-white">Danger zone</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Deleting a project also removes its member list. Tasks and showcase items stay, but lose the link to
            this project.
          </p>
          <Button
            variant="danger"
            size="sm"
            className="mt-4"
            loading={busy === 'delete'}
            onClick={() => void deleteProject()}
          >
            {busy !== 'delete' ? <Trash2 className="h-4 w-4" aria-hidden /> : null}
            Delete project
          </Button>
        </div>
      ) : null}
    </div>
  );
}
