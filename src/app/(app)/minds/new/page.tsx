import Link from 'next/link';
import type { Metadata } from 'next';
import { Lightbulb } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { PageHeader } from '@/components/ui/page-header';
import { DiscussionForm } from '@/components/minds/discussion-form';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'MINDS · New discussion' };

export default async function NewDiscussionPage() {
  await requireProfile();

  return (
    <div className="animate-fade-up mx-auto max-w-2xl">
      <PageHeader
        eyebrow="MINDS"
        title="Start a discussion"
        description="Share an idea, ask a question, or post a resource the community can learn from."
        icon={Lightbulb}
        actions={
          <Link href="/minds" className="text-sm text-slate-400 transition hover:text-white">
            ← Back to MINDS
          </Link>
        }
      />
      <DiscussionForm />
    </div>
  );
}
