import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { Pencil } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { PageHeader } from '@/components/ui/page-header';
import { ShowcaseForm } from '@/components/showcase/showcase-form';
import { canManageContent } from '@/lib/permissions';
import type { ShowcaseItem } from '@/types';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'SHOWCASE · Edit item' };

export default async function EditShowcasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const { supabase, user, profile } = await requireProfile();
  const { data } = await supabase.from('showcase_items').select('*').eq('id', id).maybeSingle();
  if (!data) notFound();
  const item = data as ShowcaseItem;

  if (!canManageContent({ id: user.id, role: profile.role }, item.owner_id)) notFound();

  const { data: projectsData } = await supabase
    .from('projects')
    .select('id, name')
    .eq('owner_id', item.owner_id)
    .order('updated_at', { ascending: false })
    .limit(50);
  const projects = (projectsData ?? []) as unknown as { id: string; name: string }[];

  return (
    <div className="animate-fade-up mx-auto max-w-2xl">
      <PageHeader
        eyebrow="SHOWCASE"
        title="Edit showcase item"
        description={`Update the details for "${item.title}".`}
        icon={Pencil}
        actions={
          <Link href={`/showcase/${item.id}`} className="text-sm text-slate-400 transition hover:text-white">
            ← Back to item
          </Link>
        }
      />
      <ShowcaseForm
        mode="edit"
        projects={projects}
        coverPreviewUrl={item.cover_url}
        initial={{
          id: item.id,
          title: item.title,
          tagline: item.tagline,
          description: item.description,
          coverUrl: item.cover_url ?? '',
          demoUrl: item.demo_url ?? '',
          repoUrl: item.repo_url ?? '',
          tags: (item.tags ?? []).join(' '),
          projectId: item.project_id ?? '',
          status: item.status,
        }}
      />
    </div>
  );
}
