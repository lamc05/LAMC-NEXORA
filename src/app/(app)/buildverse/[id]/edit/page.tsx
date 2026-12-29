import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { Pencil } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { PageHeader } from '@/components/ui/page-header';
import { ProjectForm } from '@/components/buildverse/project-form';
import { canManageContent } from '@/lib/permissions';
import type { Project } from '@/types';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'BUILDVERSE · Edit project' };

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const { supabase, user, profile } = await requireProfile();
  const { data } = await supabase.from('projects').select('*').eq('id', id).maybeSingle();
  if (!data) notFound();
  const project = data as Project;

  if (!canManageContent({ id: user.id, role: profile.role }, project.owner_id)) {
    notFound();
  }

  return (
    <div className="animate-fade-up mx-auto max-w-2xl">
      <PageHeader
        eyebrow="BUILDVERSE"
        title="Edit project"
        description={`Update the details for ${project.name}.`}
        icon={Pencil}
        actions={
          <Link href={`/buildverse/${project.id}`} className="text-sm text-slate-400 transition hover:text-white">
            ← Back to project
          </Link>
        }
      />
      <ProjectForm
        mode="edit"
        initial={{
          id: project.id,
          name: project.name,
          slug: project.slug,
          description: project.description,
          visibility: project.visibility,
          status: project.status,
          language: project.language ?? '',
          repoUrl: project.repo_url ?? '',
          tags: (project.tags ?? []).join(' '),
        }}
      />
    </div>
  );
}
