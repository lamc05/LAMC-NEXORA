import Link from 'next/link';
import type { Metadata } from 'next';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  FolderGit2,
  ListTodo,
  MessagesSquare,
  Plus,
  Rocket,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { MODULES } from '@/lib/modules';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { formatRelative, truncate } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Dashboard' };

interface MiniTask {
  id: string;
  title: string;
  status: string;
  due_date: string | null;
}
interface MiniPost {
  id: string;
  body: string;
  created_at: string;
  author: { username: string; display_name: string; avatar_url: string | null } | null;
}
interface MiniDiscussion {
  id: string;
  title: string;
  category: string;
  created_at: string;
  author: { username: string; display_name: string; avatar_url: string | null } | null;
}
interface MiniShowcase {
  id: string;
  title: string;
  tagline: string;
  created_at: string;
}

function StatCard({
  href,
  label,
  value,
  hint,
  icon: Icon,
}: {
  href: string;
  label: string;
  value: number | string;
  hint: string;
  icon: LucideIcon;
}) {
  return (
    <Link href={href} className="surface surface-hover group p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{label}</p>
        <Icon className="h-4 w-4 text-slate-500 transition group-hover:text-brand-200" aria-hidden />
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">{value}</p>
      <p className="mt-1 truncate text-xs text-slate-500">{hint}</p>
    </Link>
  );
}

export default async function DashboardPage() {
  const { supabase, user, profile } = await requireProfile();

  const [
    projectsRes,
    tasksRes,
    myPostsRes,
    followersRes,
    myDiscussionsRes,
    myShowcaseRes,
    recentPostsRes,
    recentDiscussionsRes,
    recentShowcaseRes,
    unreadRes,
  ] = await Promise.all([
    supabase
      .from('projects')
      .select('id, name, slug, status, visibility, updated_at')
      .eq('owner_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(50),
    supabase
      .from('tasks')
      .select('id, title, status, due_date')
      .order('created_at', { ascending: false })
      .limit(200),
    supabase.from('posts').select('id', { count: 'exact', head: true }).eq('author_id', user.id),
    supabase.from('follows').select('follower_id', { count: 'exact', head: true }).eq('following_id', user.id),
    supabase.from('discussions').select('id', { count: 'exact', head: true }).eq('author_id', user.id),
    supabase
      .from('showcase_items')
      .select('id', { count: 'exact', head: true })
      .eq('owner_id', user.id)
      .eq('status', 'published'),
    supabase
      .from('posts')
      .select('id, body, created_at, author:profiles!posts_author_id_fkey(username, display_name, avatar_url)')
      .order('created_at', { ascending: false })
      .limit(3),
    supabase
      .from('discussions')
      .select('id, title, category, created_at, author:profiles!discussions_author_id_fkey(username, display_name, avatar_url)')
      .order('created_at', { ascending: false })
      .limit(3),
    supabase
      .from('showcase_items')
      .select('id, title, tagline, created_at')
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .limit(3),
    supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .is('read_at', null),
  ]);

  const projects = (projectsRes.data ?? []) as unknown as { id: string; name: string; status: string; visibility: string }[];
  const tasks = (tasksRes.data ?? []) as unknown as MiniTask[];
  const tasksByStatus = new Map<string, string>();
  tasks.forEach((t) => tasksByStatus.set(t.id, t.status));
  const openTasks = tasks.filter((t) => t.status !== 'done');
  const today = new Date().toISOString().slice(0, 10);
  const overdue = openTasks.filter((t) => t.due_date && t.due_date < today);
  const doneTasks = tasks.filter((t) => t.status === 'done').length;

  const recentPosts = (recentPostsRes.data ?? []) as unknown as MiniPost[];
  const recentDiscussions = (recentDiscussionsRes.data ?? []) as unknown as MiniDiscussion[];
  const recentShowcase = (recentShowcaseRes.data ?? []) as unknown as MiniShowcase[];

  const firstName = profile.display_name.split(/\s+/)[0] || profile.display_name;

  return (
    <div className="animate-fade-up">
      <section className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-300">Dashboard</p>
          <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-[28px]">
            Welcome back, {firstName}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Your work across all six modules, in one place. Pick up where you left off.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/nexora"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-4 text-sm text-slate-100 transition hover:border-white/20 hover:bg-white/[0.1]"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Share an update
          </Link>
          <Link
            href="/buildverse/new"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-brand-500 to-indigo-500 px-4 text-sm font-medium text-white shadow-lg shadow-indigo-500/20 transition hover:from-brand-400 hover:to-indigo-400"
          >
            Start a project
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" aria-label="Your overview">
        <StatCard
          href="/orbit"
          label="Open tasks"
          value={openTasks.length}
          hint={overdue.length > 0 ? `${overdue.length} overdue · ${doneTasks} done` : `${doneTasks} done`}
          icon={ListTodo}
        />
        <StatCard
          href="/buildverse"
          label="Projects"
          value={projects.length}
          hint={projects.length > 0 ? `${projects.filter((p) => p.status === 'active').length} active` : 'Start your first project'}
          icon={FolderGit2}
        />
        <StatCard
          href={`/u/${profile.username}`}
          label="Followers"
          value={followersRes.count ?? 0}
          hint={`${myPostsRes.count ?? 0} posts · ${myDiscussionsRes.count ?? 0} discussions`}
          icon={Users}
        />
        <StatCard
          href="/notifications"
          label="Unread"
          value={unreadRes.count ?? 0}
          hint={`${myShowcaseRes.count ?? 0} published in SHOWCASE`}
          icon={Bell}
        />
      </section>

      <section className="mt-10" aria-labelledby="modules-heading">
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 id="modules-heading" className="text-lg font-semibold tracking-tight text-white">
              Your modules
            </h2>
            <p className="text-sm text-slate-500">One account. One profile. Six connected spaces.</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {MODULES.map((module) => {
            const Icon = module.icon;
            return (
              <Link key={module.key} href={module.href} className="surface surface-hover group flex flex-col p-5">
                <div className="flex items-start justify-between">
                  <span
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${module.gradient} text-white shadow-lg transition duration-300 group-hover:scale-105`}
                  >
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <ArrowRight className="h-4 w-4 text-slate-600 transition group-hover:translate-x-0.5 group-hover:text-white" aria-hidden />
                </div>
                <h3 className="mt-4 text-base font-semibold tracking-wide text-white">{module.name}</h3>
                <p className="mt-0.5 text-xs font-medium uppercase tracking-wider text-slate-500">{module.tagline}</p>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-400">{module.description}</p>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mt-10 grid gap-4 lg:grid-cols-3" aria-label="Recent activity">
        <div className="surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <MessagesSquare className="h-4 w-4 text-fuchsia-300" aria-hidden />
              Latest in NEXORA
            </h2>
            <Link href="/nexora" className="text-xs text-slate-400 transition hover:text-white">
              View feed
            </Link>
          </div>
          {recentPosts.length === 0 ? (
            <p className="text-sm text-slate-500">No posts yet. Be the first to share an update.</p>
          ) : (
            <ul className="space-y-4">
              {recentPosts.map((post) => (
                <li key={post.id} className="flex gap-3">
                  <Avatar src={post.author?.avatar_url} name={post.author?.display_name ?? 'Member'} size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-xs text-slate-400">
                      <span className="font-medium text-slate-200">{post.author?.display_name ?? 'Member'}</span>{' '}
                      · {formatRelative(post.created_at)}
                    </p>
                    <p className="mt-0.5 text-sm leading-snug text-slate-300">{truncate(post.body, 120)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <Rocket className="h-4 w-4 text-amber-300" aria-hidden />
              Ideas in MINDS
            </h2>
            <Link href="/minds" className="text-xs text-slate-400 transition hover:text-white">
              View all
            </Link>
          </div>
          {recentDiscussions.length === 0 ? (
            <p className="text-sm text-slate-500">No discussions yet. Start the first one.</p>
          ) : (
            <ul className="space-y-4">
              {recentDiscussions.map((item) => (
                <li key={item.id}>
                  <Link href={`/minds/${item.id}`} className="group block">
                    <p className="text-sm font-medium leading-snug text-slate-200 transition group-hover:text-white">
                      {truncate(item.title, 70)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      <Badge tone="neutral" className="mr-1.5 align-middle">{item.category}</Badge>
                      {item.author?.display_name ?? 'Member'} · {formatRelative(item.created_at)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
              <CheckCircle2 className="h-4 w-4 text-emerald-300" aria-hidden />
              New in SHOWCASE
            </h2>
            <Link href="/showcase" className="text-xs text-slate-400 transition hover:text-white">
              Explore
            </Link>
          </div>
          {recentShowcase.length === 0 ? (
            <p className="text-sm text-slate-500">Nothing published yet. Publish a project to get discovered.</p>
          ) : (
            <ul className="space-y-4">
              {recentShowcase.map((item) => (
                <li key={item.id}>
                  <Link href={`/showcase/${item.id}`} className="group block">
                    <p className="text-sm font-medium leading-snug text-slate-200 transition group-hover:text-white">
                      {truncate(item.title, 60)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{truncate(item.tagline, 80)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
