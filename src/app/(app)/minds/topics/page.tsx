import Link from 'next/link';
import type { Metadata } from 'next';
import { Hash, Lightbulb, MessageSquare, Plus } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { PageHeader } from '@/components/ui/page-header';
import { Badge } from '@/components/ui/badge';
import { buttonClassName } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { DISCUSSION_CATEGORY_TONES, labelize } from '@/lib/labels';
import { DISCUSSION_CATEGORIES } from '@/lib/permissions';
import { pluralize } from '@/lib/utils';
import { getCategoryCounts, getTopTags } from '@/lib/minds/queries';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'MINDS · Topics' };

const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  idea: 'New concepts, product thoughts and experiments worth exploring.',
  question: 'Ask the community for help, feedback or a second opinion.',
  discussion: 'Open conversations, opinions and knowledge exchange.',
  resource: 'Guides, links, templates and learning material worth sharing.',
};

export default async function MindsTopicsPage() {
  const { supabase } = await requireProfile();
  const [categories, tags] = await Promise.all([getCategoryCounts(supabase), getTopTags(supabase, 16)]);
  const total = categories.reduce((sum, entry) => sum + entry.count, 0);

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="MINDS"
        title="Topic categories"
        description="Every discussion belongs to one of four categories. Pick a lane, or follow a tag across categories."
        icon={Hash}
        actions={
          <Link href="/minds/new" className={buttonClassName()}>
            <Plus className="h-4 w-4" aria-hidden />
            Start a discussion
          </Link>
        }
      />

      {total === 0 ? (
        <EmptyState
          icon={Lightbulb}
          title="No discussions in any category yet"
          description="Publish the first idea and the category counters will fill in."
          action={
            <Link href="/minds/new" className={buttonClassName({ size: 'sm' })}>
              <Plus className="h-4 w-4" aria-hidden />
              Start a discussion
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-3 sm:grid-cols-2">
            {DISCUSSION_CATEGORIES.map((category) => {
              const count = categories.find((entry) => entry.category === category)?.count ?? 0;
              return (
                <Link
                  key={category}
                  href={`/minds?category=${category}`}
                  className="surface surface-hover group block p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <Badge tone={DISCUSSION_CATEGORY_TONES[category] ?? 'neutral'}>{labelize(category)}</Badge>
                    <span className="text-xs text-slate-500">{pluralize(count, 'discussion')}</span>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-400">
                    {CATEGORY_DESCRIPTIONS[category]}
                  </p>
                  <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-brand-300 transition group-hover:text-brand-200">
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden />
                    Browse {labelize(category).toLowerCase()} discussions →
                  </p>
                </Link>
              );
            })}
          </div>

          <section className="surface p-5">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Hash className="h-4 w-4 text-brand-300" aria-hidden />
              Trending tags
            </h2>
            {tags.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">No tags yet. Add up to 5 tags when you publish.</p>
            ) : (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {tags.map(({ tag, count }) => (
                  <Link
                    key={tag}
                    href={`/minds?tag=${encodeURIComponent(tag)}`}
                    className="chip transition hover:border-white/25 hover:text-white"
                  >
                    #{tag}
                    <span className="text-slate-500">{count}</span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
