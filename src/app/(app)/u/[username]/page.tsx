import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Calendar, ExternalLink, FolderGit2, Heart, MapPin, MessageCircle, Pencil, Rocket, UserPlus } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { buttonClassName } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { FollowButton } from '@/components/nexora/follow-button';
import { ROLE_LABELS, isUserRole } from '@/lib/permissions';
import { formatDate, formatRelative, safeExternalUrl, truncate } from '@/lib/utils';
import type { Profile } from '@/types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  return { title: `@${(await params).username}` };
}

interface ProfilePost {
  id: string;
  body: string;
  tags: string[];
  created_at: string;
  post_likes: { user_id: string }[];
  post_comments: { id: string }[];
}
interface ProfileProject {
  id: string;
  name: string;
  status: string;
  description: string;
  language: string | null;
}
interface ProfileShowcase {
  id: string;
  title: string;
  tagline: string;
}

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const { supabase, user, profile: me } = await requireProfile();
  const wanted = username.toLowerCase();

  const { data: profileData } = await supabase
    .from('profiles')
    .select('*')
    .eq('username', wanted)
    .maybeSingle();
  if (!profileData) notFound();
  const profile = profileData as Profile;

  const isMe = profile.id === user.id;
  const [followersRes, followingRes, followStateRes, postsRes, projectsRes, showcaseRes] = await Promise.all([
    supabase.from('follows').select('follower_id', { count: 'exact', head: true }).eq('following_id', profile.id),
    supabase.from('follows').select('following_id', { count: 'exact', head: true }).eq('follower_id', profile.id),
    supabase.from('follows').select('follower_id').eq('follower_id', user.id).eq('following_id', profile.id).maybeSingle(),
    supabase
      .from('posts')
      .select('id, body, tags, created_at, post_likes(user_id), post_comments(id)')
      .eq('author_id', profile.id)
      .order('created_at', { ascending: false })
      .limit(10),
    supabase
      .from('projects')
      .select('id, name, status, description, language')
      .eq('owner_id', profile.id)
      .order('updated_at', { ascending: false })
      .limit(6),
    supabase
      .from('showcase_items')
      .select('id, title, tagline')
      .eq('owner_id', profile.id)
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .limit(6),
  ]);

  const posts = (postsRes.data ?? []) as unknown as ProfilePost[];
  const projects = (projectsRes.data ?? []) as unknown as ProfileProject[];
  const showcase = (showcaseRes.data ?? []) as unknown as ProfileShowcase[];
  const role = isUserRole(profile.role) ? profile.role : 'member';
  const website = safeExternalUrl(profile.website);

  return (
    <div className="animate-fade-up">
      <section className="surface relative overflow-hidden p-5 sm:p-7">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-r from-brand-500/25 via-fuchsia-500/15 to-cyan-500/15 blur-2xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start">
          <Avatar src={profile.avatar_url} name={profile.display_name} size="xl" className="ring-4 ring-ink-900" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-white">{profile.display_name}</h1>
              <Badge tone={role === 'admin' ? 'danger' : role === 'creator' ? 'cyan' : 'brand'}>
                {ROLE_LABELS[role]}
              </Badge>
            </div>
            <p className="mt-0.5 text-sm text-slate-400">@{profile.username}</p>
            {profile.headline ? <p className="mt-3 text-sm text-slate-200">{profile.headline}</p> : null}
            {profile.bio ? (
              <p className="mt-2 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-slate-400">{profile.bio}</p>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
              {profile.location ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" aria-hidden />
                  {profile.location}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" aria-hidden />
                Joined {formatDate(profile.created_at)}
              </span>
              {website ? (
                <a
                  href={website}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="link inline-flex items-center gap-1.5"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  {website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                </a>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 flex-col gap-2 sm:items-end">
            {isMe ? (
              <Link href="/settings" className={buttonClassName({ variant: 'secondary' })}>
                <Pencil className="h-4 w-4" aria-hidden />
                Edit profile
              </Link>
            ) : (
              <FollowButton username={profile.username} initialFollowing={Boolean(followStateRes.data)} />
            )}
            <div className="flex items-center gap-4 text-xs text-slate-400">
              <span>
                <strong className="text-white">{followersRes.count ?? 0}</strong> followers
              </span>
              <span>
                <strong className="text-white">{followingRes.count ?? 0}</strong> following
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <section className="surface p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Posts</h2>
            <Link href="/nexora" className="text-xs text-slate-400 transition hover:text-white">
              Open feed
            </Link>
          </div>
          {posts.length === 0 ? (
            <EmptyState
              icon={MessageCircle}
              title="No posts yet"
              description={isMe ? 'Share your first update in NEXORA.' : `${profile.display_name} has not posted yet.`}
              action={
                isMe ? (
                  <Link href="/nexora" className={buttonClassName({ size: 'sm' })}>
                    Share an update
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <ul className="space-y-4">
              {posts.map((post) => (
                <li key={post.id} id={`post-${post.id}`} className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-200">{post.body}</p>
                  {post.tags.length > 0 ? (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {post.tags.map((tag) => (
                        <span key={tag} className="chip">#{tag}</span>
                      ))}
                    </div>
                  ) : null}
                  <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="h-3.5 w-3.5" aria-hidden />
                      {post.post_likes?.length ?? 0}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageCircle className="h-3.5 w-3.5" aria-hidden />
                      {post.post_comments?.length ?? 0}
                    </span>
                    <span>{formatRelative(post.created_at)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-4">
          <section className="surface p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
                <FolderGit2 className="h-4 w-4 text-emerald-300" aria-hidden />
                Projects
              </h2>
              {isMe ? (
                <Link href="/buildverse/new" className="text-xs text-slate-400 transition hover:text-white">
                  New
                </Link>
              ) : null}
            </div>
            {projects.length === 0 ? (
              <p className="text-sm text-slate-500">No visible projects yet.</p>
            ) : (
              <ul className="space-y-3">
                {projects.map((project) => (
                  <li key={project.id}>
                    <Link href={`/buildverse/${project.id}`} className="group block">
                      <p className="flex items-center gap-2 text-sm font-medium text-slate-200 transition group-hover:text-white">
                        {project.name}
                        {project.language ? <span className="chip">{project.language}</span> : null}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">{truncate(project.description || 'No description yet.', 90)}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="surface p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
              <Rocket className="h-4 w-4 text-rose-300" aria-hidden />
              SHOWCASE
            </h2>
            {showcase.length === 0 ? (
              <p className="text-sm text-slate-500">Nothing published yet.</p>
            ) : (
              <ul className="space-y-3">
                {showcase.map((item) => (
                  <li key={item.id}>
                    <Link href={`/showcase/${item.id}`} className="group block">
                      <p className="text-sm font-medium text-slate-200 transition group-hover:text-white">{item.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{truncate(item.tagline, 90)}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {!isMe ? (
            <p className="flex items-center gap-2 px-1 text-xs text-slate-500">
              <UserPlus className="h-3.5 w-3.5" aria-hidden />
              Signed in as {me.display_name}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
