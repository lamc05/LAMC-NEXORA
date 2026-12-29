'use client';

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Upload, Trash2 } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { Field, Input, Textarea } from '@/components/ui/form';
import { apiRequest, errorMessage } from '@/lib/client-api';

interface ProfileFormValues {
  displayName: string;
  username: string;
  headline: string;
  bio: string;
  location: string;
  website: string;
  avatarUrl: string | null;
}

export function ProfileForm({ initial }: { initial: ProfileFormValues }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    displayName: initial.displayName,
    username: initial.username,
    headline: initial.headline,
    bio: initial.bio,
    location: initial.location,
    website: initial.website,
  });
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initial.avatarUrl);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSuccess(null);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      await apiRequest('/api/profile', {
        method: 'PATCH',
        body: {
          display_name: form.displayName,
          username: form.username.trim().toLowerCase(),
          headline: form.headline,
          bio: form.bio,
          location: form.location,
          website: form.website,
        },
      });
      setSuccess('Profile saved.');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError(null);
    setSuccess(null);

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Use a PNG, JPG or WebP image.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('The image is too large. Use an image under 2 MB.');
      return;
    }

    setUploading(true);
    try {
      const body = new FormData();
      body.append('avatar', file);
      const res = await fetch('/api/profile', { method: 'POST', body });
      const data = (await res.json().catch(() => null)) as { avatarUrl?: string; error?: string } | null;
      if (!res.ok || !data?.avatarUrl) {
        throw new Error(data?.error ?? 'Could not upload the image.');
      }
      setAvatarUrl(data.avatarUrl);
      setSuccess('Photo updated.');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  async function removeAvatar() {
    setError(null);
    setSuccess(null);
    setUploading(true);
    try {
      await apiRequest('/api/profile', { method: 'DELETE' });
      setAvatarUrl(null);
      setSuccess('Photo removed.');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setUploading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="surface space-y-5 p-5 sm:p-6" noValidate>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Avatar src={avatarUrl} name={form.displayName || 'Member'} size="xl" />
        <div className="min-w-0">
          <p className="text-sm font-medium text-white">Profile photo</p>
          <p className="mt-0.5 text-xs text-slate-500">PNG, JPG or WebP up to 2 MB. Stored in Supabase Storage.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => void onFileChange(e)}
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              loading={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {!uploading ? <Upload className="h-4 w-4" aria-hidden /> : null}
              Upload photo
            </Button>
            {avatarUrl ? (
              <Button type="button" variant="ghost" size="sm" disabled={uploading} onClick={() => void removeAvatar()}>
                <Trash2 className="h-4 w-4" aria-hidden />
                Remove
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {error ? <Alert tone="error">{error}</Alert> : null}
      {success ? <Alert tone="success">{success}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Display name" htmlFor="displayName">
          <Input
            id="displayName"
            value={form.displayName}
            onChange={(e) => update('displayName', e.target.value)}
            maxLength={60}
            required
          />
        </Field>
        <Field label="Username" htmlFor="username" hint="3-20 characters: a-z, 0-9, underscore.">
          <Input
            id="username"
            value={form.username}
            onChange={(e) => update('username', e.target.value.toLowerCase())}
            maxLength={20}
            required
          />
        </Field>
      </div>

      <Field label="Headline" htmlFor="headline" hint="One short line about what you do.">
        <Input
          id="headline"
          value={form.headline}
          onChange={(e) => update('headline', e.target.value)}
          maxLength={120}
          placeholder="Full-stack developer · AI builder"
        />
      </Field>

      <Field label="Bio" htmlFor="bio">
        <Textarea
          id="bio"
          value={form.bio}
          onChange={(e) => update('bio', e.target.value)}
          maxLength={600}
          placeholder="Tell the community what you build and what you care about."
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Location" htmlFor="location">
          <Input
            id="location"
            value={form.location}
            onChange={(e) => update('location', e.target.value)}
            maxLength={80}
            placeholder="City, Country"
          />
        </Field>
        <Field label="Website" htmlFor="website" hint="Full URL, starting with https://">
          <Input
            id="website"
            type="url"
            value={form.website}
            onChange={(e) => update('website', e.target.value)}
            maxLength={200}
            placeholder="https://example.com"
          />
        </Field>
      </div>

      <div className="flex justify-end">
        <Button type="submit" loading={saving}>
          {!saving ? <Save className="h-4 w-4" aria-hidden /> : null}
          Save changes
        </Button>
      </div>
    </form>
  );
}
