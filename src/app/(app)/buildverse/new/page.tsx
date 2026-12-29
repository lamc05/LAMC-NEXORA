import Link from 'next/link';
import type { Metadata } from 'next';
import { Code2 } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { PageHeader } from '@/components/ui/page-header';
import { ProjectForm } from '@/components/buildverse/project-form';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'BUILDVERSE · New project' };

export default async function NewProjectPage() {
  await requireProfile();

  return (
    <div className="animate-fade-up mx-auto max-w-2xl">
      <PageHeader
        eyebrow="BUILDVERSE"
        title="Start a new project"
        description="Projects are your developer workspace. You can invite collaborators, link tasks and publish to SHOWCASE."
        icon={Code2}
        actions={
          <Link href="/buildverse" className="text-sm text-slate-400 transition hover:text-white">
            ← Back to projects
          </Link>
        }
      />
      <ProjectForm mode="create" />
    </div>
  );
}
