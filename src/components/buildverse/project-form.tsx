'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { FolderGit2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { Field, Input, Select, Textarea } from '@/components/ui/form';
import { apiRequest, errorMessage } from '@/lib/client-api';
import { PROJECT_STATUSES } from '@/lib/permissions';
import { labelize } from '@/lib/labels';

export interface ProjectFormInitial {
  id?: string;
  name: string;
  slug: string;
  description: string;
  visibility: 'public' | 'private';
  status: string;
  language: string;
  repoUrl: string;
  tags: string;
}

export function ProjectForm({
  mode,
  initial,
}: {
  mode: 'create' | 'edit';
  initial?: Partial<ProjectFormInitial>;
}) {
  const router = useRouter();
  const [name, setName] = useState(initial?.name ?? '');
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [visibility, setVisibility] = useState<'public' | 'private'>(initial?.visibility ?? 'public');
  const [status, setStatus] = useState(initial?.status ?? 'active');
  const [language, setLanguage] = useState(initial?.language ?? '');
  const [repoUrl, setRepoUrl] = useState(initial?.repoUrl ?? '');
  const [tags, setTags] = useState(initial?.tags ?? '');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const payload = {
      name,
      slug: slug.trim().toLowerCase(),
      description,
      visibility,
      status,
      language,
      repoUrl,
      tags,
    };
    try {
      if (mode === 'create') {
        const result = await apiRequest<{ ok: boolean; id: string }>('/api/projects', { body: payload });
        router.push(`/buildverse/${result.id}`);
        router.refresh();
      } else if (initial?.id) {
        await apiRequest(`/api/projects/${initial.id}`, { method: 'PATCH', body: payload });
        router.push(`/buildverse/${initial.id}`);
        router.refresh();
      }
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="surface space-y-5 p-5 sm:p-6" noValidate>
      {error ? <Alert tone="error">{error}</Alert> : null}

      <Field label="Project name" htmlFor="project-name">
        <Input
          id="project-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          required
          placeholder="NEXORA Mobile App"
        />
      </Field>

      <Field label="Slug" htmlFor="project-slug" hint="Optional URL name (a-z, 0-9, dashes). Leave empty to generate it from the name.">
        <Input
          id="project-slug"
          value={slug}
          onChange={(e) => setSlug(e.target.value.toLowerCase())}
          maxLength={80}
          placeholder="nexora-mobile-app"
        />
      </Field>

      <Field label="Description" htmlFor="project-description" hint="What are you building? Goals, stack, current status.">
        <Textarea
          id="project-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={4000}
          placeholder="A community platform for creators and developers..."
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Status" htmlFor="project-status">
          <Select id="project-status" value={status} onChange={(e) => setStatus(e.target.value)}>
            {PROJECT_STATUSES.map((value) => (
              <option key={value} value={value}>
                {labelize(value)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Visibility" htmlFor="project-visibility" hint="Private projects are visible to members only.">
          <Select
            id="project-visibility"
            value={visibility}
            onChange={(e) => setVisibility(e.target.value === 'private' ? 'private' : 'public')}
          >
            <option value="public">Public</option>
            <option value="private">Private</option>
          </Select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Main language" htmlFor="project-language">
          <Input
            id="project-language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            maxLength={40}
            placeholder="TypeScript"
          />
        </Field>
        <Field label="Repository URL" htmlFor="project-repo" hint="Optional, starts with https://">
          <Input
            id="project-repo"
            type="url"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            maxLength={300}
            placeholder="https://github.com/you/repo"
          />
        </Field>
      </div>

      <Field label="Tags" htmlFor="project-tags" hint="Comma or space separated, up to 5 tags.">
        <Input
          id="project-tags"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          maxLength={300}
          placeholder="nextjs supabase ai"
        />
      </Field>

      <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" loading={loading}>
          {!loading ? mode === 'create' ? <FolderGit2 className="h-4 w-4" aria-hidden /> : <Save className="h-4 w-4" aria-hidden /> : null}
          {mode === 'create' ? 'Create project' : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}
