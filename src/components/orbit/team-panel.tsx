'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Trash2, UserPlus, Users, X } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { Field, Input, Select, Textarea } from '@/components/ui/form';
import { apiRequest, errorMessage } from '@/lib/client-api';
import { canManageContent } from '@/lib/permissions';
import type { TeamMember, PublicProfile } from '@/types';

export function TeamCreateForm() {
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
      const result = await apiRequest<{ ok: boolean; id: string }>('/api/teams', {
        body: { name, description },
      });
      router.push(`/orbit/teams/${result.id}`);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="surface space-y-3.5 p-4 sm:p-5" noValidate>
      <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
        <Users className="h-4 w-4 text-indigo-300" aria-hidden />
        Create a team
      </h2>
      {error ? <Alert tone="error">{error}</Alert> : null}
      <Field label="Team name" htmlFor="team-name">
        <Input
          id="team-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          required
          placeholder="Product Squad"
        />
      </Field>
      <Field label="Description" htmlFor="team-description">
        <Textarea
          id="team-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={500}
          rows={2}
          className="min-h-[70px]"
          placeholder="What does this team work on?"
        />
      </Field>
      <Button type="submit" className="w-full" loading={loading} disabled={!name.trim()}>
        Create team
      </Button>
    </form>
  );
}

interface MemberItem extends TeamMember {
  profile: PublicProfile | null;
}

export function TeamMembersPanel({
  teamId,
  teamName,
  ownerId,
  members,
  currentUser,
}: {
  teamId: string;
  teamName: string;
  ownerId: string;
  members: MemberItem[];
  currentUser: { id: string; role: string };
}) {
  const router = useRouter();
  const actor = { id: currentUser.id, role: currentUser.role };
  const mayDelete = canManageContent(actor, ownerId);
  const myMembership = members.find((member) => member.user_id === currentUser.id);
  const teamAdmin = mayDelete || myMembership?.role === 'admin' || myMembership?.role === 'owner';

  const [username, setUsername] = useState('');
  const [role, setRole] = useState<'member' | 'admin'>('member');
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
      await apiRequest(`/api/teams/${teamId}`, {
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
    if (!window.confirm('Remove this member from the team?')) return;
    setBusy(`remove-${userId}`);
    setError(null);
    setNotice(null);
    try {
      await apiRequest(`/api/teams/${teamId}`, {
        body: { action: 'remove_member', userId },
      });
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function deleteTeam() {
    if (busy) return;
    if (!window.confirm(`Delete team "${teamName}"? Tasks stay in ORBIT but lose the team link.`)) return;
    setBusy('delete');
    setError(null);
    try {
      await apiRequest(`/api/teams/${teamId}`, { method: 'DELETE' });
      router.push('/orbit');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="surface p-5">
        <h2 className="text-sm font-semibold text-white">Team members</h2>
        {error ? <Alert tone="error" className="mt-3">{error}</Alert> : null}
        {notice ? <Alert tone="success" className="mt-3">{notice}</Alert> : null}

        <ul className="mt-4 space-y-3">
          {members.map((member) => {
            const isOwnerRow = member.user_id === ownerId;
            const canRemove = !isOwnerRow && (teamAdmin || member.user_id === currentUser.id);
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
                <Badge tone={member.role === 'owner' ? 'brand' : member.role === 'admin' ? 'cyan' : 'neutral'}>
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

        {teamAdmin ? (
          <form onSubmit={addMember} className="mt-5 space-y-2.5 border-t border-white/[0.06] pt-4" noValidate>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Add a member</p>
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
                onChange={(e) => setRole(e.target.value === 'admin' ? 'admin' : 'member')}
                aria-label="Member role"
                className="h-10 py-0 sm:w-32"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </Select>
              <Button type="submit" size="sm" className="h-10" loading={busy === 'add'} disabled={!username.trim()}>
                {busy !== 'add' ? <UserPlus className="h-4 w-4" aria-hidden /> : null}
                Add
              </Button>
            </div>
          </form>
        ) : null}
      </div>

      {mayDelete ? (
        <div className="surface border-rose-400/15 p-5">
          <h2 className="text-sm font-semibold text-white">Danger zone</h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            Deleting the team removes its members. Tasks stay in ORBIT but are no longer linked to a team.
          </p>
          <Button
            variant="danger"
            size="sm"
            className="mt-4"
            loading={busy === 'delete'}
            onClick={() => void deleteTeam()}
          >
            {busy !== 'delete' ? <Trash2 className="h-4 w-4" aria-hidden /> : null}
            Delete team
          </Button>
        </div>
      ) : null}
    </div>
  );
}
