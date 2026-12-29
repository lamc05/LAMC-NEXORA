'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Rocket, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { Field, Input, Select, Textarea } from '@/components/ui/form';
import { apiRequest, errorMessage } from '@/lib/client-api';

export interface ShowcaseFormInitial {
  id?: string;
  title: string;
  tagline: string;
  description: string;
  coverUrl: string;
  demoUrl: string;
  repoUrl: string;
  tags: string;
  projectId: string;
  status: 'draft' | 'published';
}

export interface ProjectOption {
  id: string;
  name: string;
}

export function ShowcaseForm({
  mode,
  initial,
  projects,
  coverPreviewUrl,
}: {
  mode: 'create' | 'edit';
  initial?: Partial<ShowcaseFormInitial>;
  projects: ProjectOption[];
  coverPreviewUrl?: string | null;
}) {
  const router = useRouter();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [tagline, setTagline] = useState(initial?.tagline ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [coverUrl, setCoverUrl] = useState(initial?.coverUrl ?? '');
  const [demoUrl, setDemoUrl] = useState(initial?.demoUrl ?? '');
  const [repoUrl, setRepoUrl] = useState(initial?.repoUrl ?? '');
  const [tags, setTags] = useState(initial?.tags ?? '');
  const [projectId, setProjectId] = useState(initial?.projectId ?? '');
  const [status, setStatus] = useState<'draft' | 'published'>(initial?.status ?? 'draft');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const preview = coverUrl.trim() || coverPreviewUrl || '';

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const payload = {
      title,
      tagline,
      description,
      coverUrl,
      demoUrl,
      repoUrl,
      tags,
      projectId: projectId || null,
      status,
    };
    try {
      if (mode === 'create') {
        const result = await apiRequest<{ ok: boolean; id: string }>('/api/showcase', { body: payload });
        router.push(`/showcase/${result.id}`);
        router.refresh();
      } else if (initial?.id) {
        await apiRequest(`/api/showcase/${initial.id}`, { method: 'PATCH', body: payload });
        router.push(`/showcase/${initial.id}`);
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

      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={preview}
          alt="Cover preview"
          className="h-40 w-full rounded-xl border border-white/10 object-cover"
        />
      ) : (
        <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-white/10 bg-gradient-to-br from-rose-500/15 via-pink-500/10 to-purple-600/15 text-sm text-slate-400">
          Cover preview appears here
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" htmlFor="showcase-title">
          <Input
            id="showcase-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={100}
            required
            placeholder="NEXORA — Community OS"
          />
        </Field>
        <Field label="Tagline" htmlFor="showcase-tagline" hint="One line that sells the work.">
          <Input
            id="showcase-tagline"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            maxLength={160}
            required
            placeholder="One ecosystem for creators and developers"
          />
        </Field>
      </div>

      <Field label="Description" htmlFor="showcase-description" hint="The problem, what you built, the stack, and what you learned.">
        <Textarea
          id="showcase-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={6000}
          className="min-h-[160px]"
          placeholder="Tell the story behind this project..."
        />
      </Field>

      <Field label="Cover image URL" htmlFor="showcase-cover" hint="Paste a public image link (https://...). Optional.">
        <Input
          id="showcase-cover"
          type="url"
          value={coverUrl}
          onChange={(e) => setCoverUrl(e.target.value)}
          maxLength={500}
          placeholder="https://example.com/cover.png"
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Demo URL" htmlFor="showcase-demo" hint="Live app or video. Optional.">
          <Input
            id="showcase-demo"
            type="url"
            value={demoUrl}
            onChange={(e) => setDemoUrl(e.target.value)}
            maxLength={300}
            placeholder="https://myapp.example.com"
          />
        </Field>
        <Field label="Repository URL" htmlFor="showcase-repo" hint="Source code link. Optional.">
          <Input
            id="showcase-repo"
            type="url"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            maxLength={300}
            placeholder="https://github.com/you/repo"
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Linked BUILDVERSE project" htmlFor="showcase-project" hint="Optional. Links this item to your project.">
          <Select id="showcase-project" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">No linked project</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Visibility" htmlFor="showcase-status" hint="Drafts are visible only to you.">
          <Select
            id="showcase-status"
            value={status}
            onChange={(e) => setStatus(e.target.value === 'published' ? 'published' : 'draft')}
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </Select>
        </Field>
      </div>

      <Field label="Tags" htmlFor="showcase-tags" hint="Comma or space separated, up to 5 tags.">
        <Input
          id="showcase-tags"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          maxLength={300}
          placeholder="nextjs supabase design"
        />
      </Field>

      <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" loading={loading}>
          {!loading ? mode === 'create' ? <Rocket className="h-4 w-4" aria-hidden /> : <Save className="h-4 w-4" aria-hidden /> : null}
          {mode === 'create' ? (status === 'published' ? 'Publish to SHOWCASE' : 'Save draft') : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}
