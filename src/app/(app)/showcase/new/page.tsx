import Link from 'next/link';
import type { Metadata } from 'next';
import { z } from 'zod';
import { Rocket } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { PageHeader } from '@/components/ui/page-header';
import { ShowcaseForm } from '@/components/showcase/showcase-form';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'SHOWCASE · New item' };

export default async function NewShowcasePage({
  searchParams,
}: {
  searchParams: Promise<{ project?: string }>;
}) {
  const { supabase, user } = await requireProfile();
  const params = await searchParams;

  const { data } = await supabase
    .from('projects')
    .select('id, name')
    .eq('owner_id', user.id)
    .order('updated_at', { ascending: false })
    .limit(50);
  const projects = (data ?? []) as unknown as { id: string; name: string }[];

  const wanted = typeof params.project === 'string' && z.string().uuid().safeParse(params.project).success ? params.project : '';
  const projectId = projects.some((project) => project.id === wanted) ? wanted : '';

  return (
    <div className="animate-fade-up mx-auto max-w-2xl">
      <PageHeader
        eyebrow="SHOWCASE"
        title="Publish your work"
        description="Create a portfolio entry. Save it as a draft, or publish it so the whole community can discover it."
        icon={Rocket}
        actions={
          <Link href="/showcase" className="text-sm text-slate-400 transition hover:text-white">
            ← Back to SHOWCASE
          </Link>
        }
      />
      <ShowcaseForm mode="create" projects={projects} initial={{ projectId }} />
    </div>
  );
}
