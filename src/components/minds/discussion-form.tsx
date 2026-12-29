'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Lightbulb, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { Field, Input, Select, Textarea } from '@/components/ui/form';
import { apiRequest, errorMessage } from '@/lib/client-api';
import { DISCUSSION_CATEGORIES } from '@/lib/permissions';
import { labelize } from '@/lib/labels';

const categoryHints: Record<string, string> = {
  idea: 'Share an idea and get feedback.',
  question: 'Ask the community for help.',
  discussion: 'Start an open conversation.',
  resource: 'Share a guide, link or lesson.',
};

export function DiscussionForm() {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('discussion');
  const [body, setBody] = useState('');
  const [tags, setTags] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await apiRequest<{ ok: boolean; id: string }>('/api/discussions', {
        body: { title, body, category, tags },
      });
      router.push(`/minds/${result.id}`);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="surface space-y-5 p-5 sm:p-6" noValidate>
      {error ? <Alert tone="error">{error}</Alert> : null}

      <Field label="Title" htmlFor="discussion-title" hint="Be specific so people know what the topic is.">
        <Input
          id="discussion-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={160}
          required
          placeholder="How do you structure a Next.js project with Supabase?"
        />
      </Field>

      <Field label="Category" htmlFor="discussion-category" hint={categoryHints[category]}>
        <Select id="discussion-category" value={category} onChange={(e) => setCategory(e.target.value)}>
          {DISCUSSION_CATEGORIES.map((value) => (
            <option key={value} value={value}>
              {labelize(value)}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Details" htmlFor="discussion-body">
        <Textarea
          id="discussion-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={8000}
          required
          className="min-h-[180px]"
          placeholder="Add context, what you tried, and what kind of answer helps."
        />
      </Field>

      <Field label="Tags" htmlFor="discussion-tags" hint="Comma or space separated, up to 5 tags.">
        <Input
          id="discussion-tags"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          maxLength={300}
          placeholder="nextjs supabase auth"
        />
      </Field>

      <div className="flex flex-col-reverse justify-end gap-2 sm:flex-row">
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" loading={loading}>
          {!loading ? <Send className="h-4 w-4" aria-hidden /> : null}
          Publish discussion
        </Button>
      </div>
      <p className="flex items-center gap-2 text-xs text-slate-500">
        <Lightbulb className="h-3.5 w-3.5" aria-hidden />
        Everyone signed in can reply, upvote and learn from your post.
      </p>
    </form>
  );
}
