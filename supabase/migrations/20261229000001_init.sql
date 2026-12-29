-- ============================================================================
-- LAMC NEXORA - initial database schema
-- One shared database for all six modules: NEXORA, AIVERSE, BUILDVERSE,
-- MINDS, SHOWCASE, ORBIT. Includes Row Level Security and storage buckets.
--
-- Apply with:   supabase db push
-- Or paste this file into the Supabase SQL Editor and run it once.
-- ============================================================================

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- Shared identity ------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null check (char_length(display_name) between 1 and 60),
  headline text check (char_length(headline) <= 120),
  bio text check (char_length(bio) <= 600),
  location text check (char_length(location) <= 80),
  website text check (char_length(website) <= 200),
  avatar_url text,
  role text not null default 'member' check (role in ('member', 'creator', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- NEXORA: creator social ecosystem -----------------------------------------
create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  following_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table public.communities (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  name text not null check (char_length(name) between 3 and 60),
  description text not null default '' check (char_length(description) <= 500),
  created_at timestamptz not null default now()
);

create table public.community_members (
  community_id uuid not null references public.communities (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'moderator', 'member')),
  joined_at timestamptz not null default now(),
  primary key (community_id, user_id)
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  community_id uuid references public.communities (id) on delete set null,
  body text not null check (char_length(body) between 1 and 4000),
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.post_likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1500),
  created_at timestamptz not null default now()
);

-- BUILDVERSE: developer workspace ------------------------------------------
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  slug text not null check (slug ~ '^[a-z0-9-]{2,80}$'),
  description text not null default '' check (char_length(description) <= 4000),
  visibility text not null default 'public' check (visibility in ('public', 'private')),
  status text not null default 'active' check (status in ('idea', 'active', 'paused', 'completed')),
  language text check (char_length(language) <= 40),
  repo_url text check (char_length(repo_url) <= 300),
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, slug)
);

create table public.project_members (
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'maintainer', 'member')),
  added_by uuid references public.profiles (id) on delete set null,
  joined_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

-- ORBIT: teams and tasks -----------------------------------------------------
create table public.teams (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  description text not null default '' check (char_length(description) <= 500),
  created_at timestamptz not null default now()
);

create table public.team_members (
  team_id uuid not null references public.teams (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  team_id uuid references public.teams (id) on delete set null,
  project_id uuid references public.projects (id) on delete set null,
  title text not null check (char_length(title) between 2 and 160),
  description text not null default '' check (char_length(description) <= 2000),
  status text not null default 'todo' check (status in ('todo', 'in_progress', 'done')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  due_date date,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- MINDS: ideas, discussions, knowledge sharing ------------------------------
create table public.discussions (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 4 and 160),
  body text not null check (char_length(body) between 1 and 8000),
  category text not null default 'discussion' check (category in ('idea', 'question', 'discussion', 'resource')),
  tags text[] not null default '{}',
  accepted_reply_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.discussion_replies (
  id uuid primary key default gen_random_uuid(),
  discussion_id uuid not null references public.discussions (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);

alter table public.discussions
  add constraint discussions_accepted_reply_fkey
  foreign key (accepted_reply_id) references public.discussion_replies (id) on delete set null;

create table public.discussion_votes (
  discussion_id uuid not null references public.discussions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (discussion_id, user_id)
);

-- SHOWCASE: portfolios and project publishing --------------------------------
create table public.showcase_items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  title text not null check (char_length(title) between 2 and 100),
  tagline text not null check (char_length(tagline) between 2 and 160),
  description text not null default '' check (char_length(description) <= 6000),
  cover_url text check (char_length(cover_url) <= 500),
  demo_url text check (char_length(demo_url) <= 300),
  repo_url text check (char_length(repo_url) <= 300),
  tags text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft', 'published')),
  featured boolean not null default false,
  views integer not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.showcase_likes (
  item_id uuid not null references public.showcase_items (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (item_id, user_id)
);

-- AIVERSE: AI agents and conversations ---------------------------------------
create table public.ai_agents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 60),
  description text not null default '' check (char_length(description) <= 400),
  system_prompt text not null check (char_length(system_prompt) between 10 and 8000),
  model text not null default 'gemini-2.5-flash'
    check (model in ('gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-pro')),
  temperature numeric(3, 2) not null default 0.70 check (temperature >= 0 and temperature <= 2),
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  agent_id uuid references public.ai_agents (id) on delete set null,
  title text not null default 'New chat' check (char_length(title) between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 30000),
  model text,
  created_at timestamptz not null default now()
);

-- Shared notifications -------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  type text not null check (type in ('like', 'comment', 'follow', 'reply', 'mention', 'project_invite', 'team_invite', 'system')),
  title text not null check (char_length(title) <= 160),
  body text check (char_length(body) <= 300),
  link text check (char_length(link) <= 300),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- Indexes --------------------------------------------------------------------
create index follows_following_idx on public.follows (following_id);
create index community_members_user_idx on public.community_members (user_id);
create index posts_created_idx on public.posts (created_at desc);
create index posts_author_idx on public.posts (author_id);
create index posts_community_idx on public.posts (community_id);
create index post_likes_user_idx on public.post_likes (user_id);
create index post_comments_post_idx on public.post_comments (post_id);
create index project_members_user_idx on public.project_members (user_id);
create index projects_owner_idx on public.projects (owner_id);
create index team_members_user_idx on public.team_members (user_id);
create index tasks_owner_idx on public.tasks (owner_id);
create index tasks_team_idx on public.tasks (team_id);
create index tasks_project_idx on public.tasks (project_id);
create index tasks_status_idx on public.tasks (status);
create index discussions_created_idx on public.discussions (created_at desc);
create index discussions_author_idx on public.discussions (author_id);
create index discussion_replies_discussion_idx on public.discussion_replies (discussion_id);
create index discussion_votes_user_idx on public.discussion_votes (user_id);
create index showcase_items_status_idx on public.showcase_items (status, published_at desc);
create index showcase_items_owner_idx on public.showcase_items (owner_id);
create index showcase_likes_user_idx on public.showcase_likes (user_id);
create index ai_agents_owner_idx on public.ai_agents (owner_id);
create index ai_conversations_user_idx on public.ai_conversations (user_id, updated_at desc);
create index ai_messages_conversation_idx on public.ai_messages (conversation_id, created_at);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;

-- ============================================================================
-- 2. HELPER FUNCTIONS (security definer avoids RLS recursion)
-- ============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.is_community_member(cid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.community_members
    where community_id = cid and user_id = auth.uid()
  );
$$;

create or replace function public.is_community_owner(cid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.communities
    where id = cid and owner_id = auth.uid()
  );
$$;

create or replace function public.is_project_member(pid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.project_members
    where project_id = pid and user_id = auth.uid()
  );
$$;

create or replace function public.is_project_owner(pid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.projects
    where id = pid and owner_id = auth.uid()
  );
$$;

create or replace function public.is_project_maintainer(pid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.project_members
    where project_id = pid and user_id = auth.uid() and role in ('owner', 'maintainer')
  );
$$;

create or replace function public.is_project_public(pid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.projects
    where id = pid and visibility = 'public'
  );
$$;

create or replace function public.can_view_project(pid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin()
    or public.is_project_member(pid)
    or public.is_project_public(pid);
$$;

create or replace function public.is_team_member(tid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.team_members
    where team_id = tid and user_id = auth.uid()
  );
$$;

create or replace function public.is_team_admin(tid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin()
    or exists (
      select 1 from public.team_members
      where team_id = tid and user_id = auth.uid() and role in ('owner', 'admin')
    )
    or exists (
      select 1 from public.teams
      where id = tid and owner_id = auth.uid()
    );
$$;

create or replace function public.is_conversation_owner(cid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.ai_conversations
    where id = cid and user_id = auth.uid()
  );
$$;

-- ============================================================================
-- 3. TRIGGERS
-- ============================================================================

-- Create a profile for each new auth user.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base text;
  uname text;
  dname text;
begin
  base := lower(coalesce(new.raw_user_meta_data ->> 'username', split_part(coalesce(new.email, 'user'), '@', 1)));
  base := regexp_replace(base, '[^a-z0-9_]', '', 'g');
  if char_length(base) < 3 then
    base := 'user';
  end if;
  base := left(base, 16);
  uname := base;
  if exists (select 1 from public.profiles where username = uname) then
    uname := base || '_' || substr(replace(new.id::text, '-', ''), 1, 5);
  end if;

  dname := nullif(trim(coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name', '')), '');
  if dname is null then
    dname := split_part(coalesce(new.email, 'member'), '@', 1);
  end if;

  insert into public.profiles (id, username, display_name, avatar_url)
  values (new.id, uname, left(dname, 60), new.raw_user_meta_data ->> 'avatar_url')
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Guard against privilege escalation: only admins (or the SQL editor /
-- service role, where auth.uid() is null) can change a profile role.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
    raise exception 'Only admins can change roles';
  end if;
  return new;
end;
$$;

create trigger profiles_guard_role
  before update on public.profiles
  for each row execute function public.guard_profile_role();

-- Guard featured flag on showcase items.
create or replace function public.guard_showcase_featured()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.featured is distinct from old.featured and auth.uid() is not null and not public.is_admin() then
    raise exception 'Only admins can feature showcase items';
  end if;
  return new;
end;
$$;

create trigger showcase_guard_featured
  before update on public.showcase_items
  for each row execute function public.guard_showcase_featured();

-- Auto-add owners as members.
create or replace function public.add_community_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.community_members (community_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict do nothing;
  return new;
end;
$$;

create trigger communities_add_owner
  after insert on public.communities
  for each row execute function public.add_community_owner();

create or replace function public.add_project_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.project_members (project_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict do nothing;
  return new;
end;
$$;

create trigger projects_add_owner
  after insert on public.projects
  for each row execute function public.add_project_owner();

create or replace function public.add_team_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.team_members (team_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict do nothing;
  return new;
end;
$$;

create trigger teams_add_owner
  after insert on public.teams
  for each row execute function public.add_team_owner();

-- updated_at triggers.
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger posts_set_updated_at before update on public.posts
  for each row execute function public.set_updated_at();
create trigger projects_set_updated_at before update on public.projects
  for each row execute function public.set_updated_at();
create trigger tasks_set_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();
create trigger discussions_set_updated_at before update on public.discussions
  for each row execute function public.set_updated_at();
create trigger showcase_items_set_updated_at before update on public.showcase_items
  for each row execute function public.set_updated_at();
create trigger ai_agents_set_updated_at before update on public.ai_agents
  for each row execute function public.set_updated_at();
create trigger ai_conversations_set_updated_at before update on public.ai_conversations
  for each row execute function public.set_updated_at();

-- Public view counter for SHOWCASE (security definer so visitors can count a
-- view without getting update rights on the row).
create or replace function public.increment_showcase_views(item_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.showcase_items
  set views = views + 1
  where id = item_id and status = 'published';
$$;

-- ============================================================================
-- 4. ROW LEVEL SECURITY
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.follows enable row level security;
alter table public.communities enable row level security;
alter table public.community_members enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_comments enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.tasks enable row level security;
alter table public.discussions enable row level security;
alter table public.discussion_replies enable row level security;
alter table public.discussion_votes enable row level security;
alter table public.showcase_items enable row level security;
alter table public.showcase_likes enable row level security;
alter table public.ai_agents enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;
alter table public.notifications enable row level security;

-- profiles ---------------------------------------------------------------------
create policy "Profiles are viewable by everyone"
  on public.profiles for select using (true);
create policy "Users insert their own profile"
  on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "Users update own profile, admins update any"
  on public.profiles for update to authenticated
  using (id = auth.uid() or public.is_admin())
  with check (id = auth.uid() or public.is_admin());

-- follows ----------------------------------------------------------------------
create policy "Follows are viewable by everyone"
  on public.follows for select using (true);
create policy "Users follow as themselves"
  on public.follows for insert to authenticated with check (follower_id = auth.uid());
create policy "Users remove own follows, admins remove any"
  on public.follows for delete to authenticated
  using (follower_id = auth.uid() or public.is_admin());

-- communities ------------------------------------------------------------------
create policy "Communities are viewable by everyone"
  on public.communities for select using (true);
create policy "Users create communities they own"
  on public.communities for insert to authenticated with check (owner_id = auth.uid());
create policy "Owners and admins update communities"
  on public.communities for update to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());
create policy "Owners and admins delete communities"
  on public.communities for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin());

create policy "Community members are viewable by everyone"
  on public.community_members for select using (true);
create policy "Users join communities as themselves"
  on public.community_members for insert to authenticated
  with check (user_id = auth.uid() and role = 'member');
create policy "Users leave communities, owners and admins remove members"
  on public.community_members for delete to authenticated
  using (user_id = auth.uid() or public.is_admin() or public.is_community_owner(community_id));

-- posts ------------------------------------------------------------------------
create policy "Posts are viewable by everyone"
  on public.posts for select using (true);
create policy "Users create posts as themselves"
  on public.posts for insert to authenticated
  with check (author_id = auth.uid() and (community_id is null or public.is_community_member(community_id)));
create policy "Authors and admins update posts"
  on public.posts for update to authenticated
  using (author_id = auth.uid() or public.is_admin())
  with check (author_id = auth.uid() or public.is_admin());
create policy "Authors and admins delete posts"
  on public.posts for delete to authenticated
  using (author_id = auth.uid() or public.is_admin());

-- post likes -------------------------------------------------------------------
create policy "Post likes are viewable by everyone"
  on public.post_likes for select using (true);
create policy "Users like posts as themselves"
  on public.post_likes for insert to authenticated with check (user_id = auth.uid());
create policy "Users remove own likes, admins remove any"
  on public.post_likes for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- post comments ----------------------------------------------------------------
create policy "Post comments are viewable by everyone"
  on public.post_comments for select using (true);
create policy "Users comment as themselves"
  on public.post_comments for insert to authenticated with check (author_id = auth.uid());
create policy "Comment authors, post authors and admins delete comments"
  on public.post_comments for delete to authenticated
  using (
    author_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.posts p where p.id = post_id and p.author_id = auth.uid())
  );

-- projects ---------------------------------------------------------------------
create policy "Public projects, member projects and admins can view projects"
  on public.projects for select to authenticated
  using (visibility = 'public' or public.is_project_member(id) or public.is_admin());
create policy "Users create projects they own"
  on public.projects for insert to authenticated with check (owner_id = auth.uid());
create policy "Owners and admins update projects"
  on public.projects for update to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());
create policy "Owners and admins delete projects"
  on public.projects for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin());

create policy "Project members are visible to members, public projects and admins"
  on public.project_members for select to authenticated
  using (public.is_project_member(project_id) or public.is_project_public(project_id) or public.is_admin());
create policy "Project owners and admins add members"
  on public.project_members for insert to authenticated
  with check (public.is_project_owner(project_id) or public.is_admin());
create policy "Project owners and admins change member roles"
  on public.project_members for update to authenticated
  using (public.is_project_owner(project_id) or public.is_admin())
  with check (public.is_project_owner(project_id) or public.is_admin());
create policy "Project owners and admins remove members, members leave"
  on public.project_members for delete to authenticated
  using (public.is_project_owner(project_id) or public.is_admin() or user_id = auth.uid());

-- teams ------------------------------------------------------------------------
create policy "Team members and admins view teams"
  on public.teams for select to authenticated
  using (public.is_team_member(id) or public.is_admin());
create policy "Users create teams they own"
  on public.teams for insert to authenticated with check (owner_id = auth.uid());
create policy "Team owners, team admins and admins update teams"
  on public.teams for update to authenticated
  using (owner_id = auth.uid() or public.is_team_admin(id))
  with check (owner_id = auth.uid() or public.is_team_admin(id));
create policy "Team owners and admins delete teams"
  on public.teams for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin());

create policy "Team members and admins view team members"
  on public.team_members for select to authenticated
  using (public.is_team_member(team_id) or public.is_admin());
create policy "Team admins add members"
  on public.team_members for insert to authenticated
  with check (public.is_team_admin(team_id));
create policy "Team admins change member roles"
  on public.team_members for update to authenticated
  using (public.is_team_admin(team_id))
  with check (public.is_team_admin(team_id));
create policy "Team admins remove members, members leave"
  on public.team_members for delete to authenticated
  using (public.is_team_admin(team_id) or user_id = auth.uid());

-- tasks ------------------------------------------------------------------------
create policy "Task owners, team members and admins view tasks"
  on public.tasks for select to authenticated
  using (owner_id = auth.uid() or (team_id is not null and public.is_team_member(team_id)) or public.is_admin());
create policy "Users create tasks they own"
  on public.tasks for insert to authenticated
  with check (
    owner_id = auth.uid()
    and (team_id is null or public.is_team_member(team_id))
    and (project_id is null or public.can_view_project(project_id))
  );
create policy "Task owners, team members and admins update tasks"
  on public.tasks for update to authenticated
  using (owner_id = auth.uid() or (team_id is not null and public.is_team_member(team_id)) or public.is_admin())
  with check (owner_id = auth.uid() or (team_id is not null and public.is_team_member(team_id)) or public.is_admin());
create policy "Task owners and admins delete tasks"
  on public.tasks for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin());

-- discussions ------------------------------------------------------------------
create policy "Discussions are viewable by everyone"
  on public.discussions for select using (true);
create policy "Users create discussions as themselves"
  on public.discussions for insert to authenticated with check (author_id = auth.uid());
create policy "Authors and admins update discussions"
  on public.discussions for update to authenticated
  using (author_id = auth.uid() or public.is_admin())
  with check (author_id = auth.uid() or public.is_admin());
create policy "Authors and admins delete discussions"
  on public.discussions for delete to authenticated
  using (author_id = auth.uid() or public.is_admin());

create policy "Replies are viewable by everyone"
  on public.discussion_replies for select using (true);
create policy "Users reply as themselves"
  on public.discussion_replies for insert to authenticated with check (author_id = auth.uid());
create policy "Reply authors, discussion authors and admins delete replies"
  on public.discussion_replies for delete to authenticated
  using (
    author_id = auth.uid()
    or public.is_admin()
    or exists (select 1 from public.discussions d where d.id = discussion_id and d.author_id = auth.uid())
  );

create policy "Discussion votes are viewable by everyone"
  on public.discussion_votes for select using (true);
create policy "Users vote as themselves"
  on public.discussion_votes for insert to authenticated with check (user_id = auth.uid());
create policy "Users remove own votes"
  on public.discussion_votes for delete to authenticated using (user_id = auth.uid());

-- showcase ---------------------------------------------------------------------
create policy "Published showcase items, own drafts and admins view items"
  on public.showcase_items for select to authenticated
  using (status = 'published' or owner_id = auth.uid() or public.is_admin());
create policy "Users create showcase items they own"
  on public.showcase_items for insert to authenticated
  with check (owner_id = auth.uid() and featured = false);
create policy "Owners and admins update showcase items"
  on public.showcase_items for update to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());
create policy "Owners and admins delete showcase items"
  on public.showcase_items for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin());

create policy "Showcase likes are viewable by everyone"
  on public.showcase_likes for select using (true);
create policy "Users like visible showcase items as themselves"
  on public.showcase_likes for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.showcase_items s
      where s.id = item_id and (s.status = 'published' or s.owner_id = auth.uid())
    )
  );
create policy "Users remove own showcase likes, admins remove any"
  on public.showcase_likes for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- AI agents and conversations ---------------------------------------------------
create policy "Public agents, own agents and admins view agents"
  on public.ai_agents for select to authenticated
  using (is_public or owner_id = auth.uid() or public.is_admin());
create policy "Users create agents they own"
  on public.ai_agents for insert to authenticated with check (owner_id = auth.uid());
create policy "Owners and admins update agents"
  on public.ai_agents for update to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());
create policy "Owners and admins delete agents"
  on public.ai_agents for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin());

create policy "Users view own conversations, admins view all"
  on public.ai_conversations for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy "Users create own conversations"
  on public.ai_conversations for insert to authenticated with check (user_id = auth.uid());
create policy "Users update own conversations, admins update all"
  on public.ai_conversations for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());
create policy "Users delete own conversations, admins delete all"
  on public.ai_conversations for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy "Conversation owners and admins view messages"
  on public.ai_messages for select to authenticated
  using (public.is_conversation_owner(conversation_id) or public.is_admin());
create policy "Conversation owners add messages"
  on public.ai_messages for insert to authenticated
  with check (public.is_conversation_owner(conversation_id));
create policy "Conversation owners and admins delete messages"
  on public.ai_messages for delete to authenticated
  using (public.is_conversation_owner(conversation_id) or public.is_admin());

-- notifications ------------------------------------------------------------------
-- Inserts are done server-side with the service-role key only.
create policy "Users view own notifications, admins view all"
  on public.notifications for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy "Users mark own notifications read"
  on public.notifications for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
create policy "Users delete own notifications, admins delete all"
  on public.notifications for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- ============================================================================
-- 5. GRANTS
-- ============================================================================
grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;
grant all on all tables in schema public to service_role;

grant execute on function public.is_admin() to authenticated, anon;
grant execute on function public.is_community_member(uuid) to authenticated, anon;
grant execute on function public.is_community_owner(uuid) to authenticated, anon;
grant execute on function public.is_project_member(uuid) to authenticated, anon;
grant execute on function public.is_project_owner(uuid) to authenticated, anon;
grant execute on function public.is_project_maintainer(uuid) to authenticated, anon;
grant execute on function public.is_project_public(uuid) to authenticated, anon;
grant execute on function public.can_view_project(uuid) to authenticated, anon;
grant execute on function public.is_team_member(uuid) to authenticated, anon;
grant execute on function public.is_team_admin(uuid) to authenticated, anon;
grant execute on function public.is_conversation_owner(uuid) to authenticated, anon;
grant execute on function public.increment_showcase_views(uuid) to authenticated;

revoke all on function public.handle_new_user() from public;
revoke all on function public.guard_profile_role() from public;
revoke all on function public.guard_showcase_featured() from public;
revoke all on function public.add_community_owner() from public;
revoke all on function public.add_project_owner() from public;
revoke all on function public.add_team_owner() from public;

-- ============================================================================
-- 6. STORAGE (avatars and showcase covers)
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('covers', 'covers', true, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

create policy "Avatars are publicly readable"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "Users upload their own avatar"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users update their own avatar"
  on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users delete their own avatar"
  on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Covers are publicly readable"
  on storage.objects for select
  using (bucket_id = 'covers');

create policy "Users upload their own covers"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'covers' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users update their own covers"
  on storage.objects for update to authenticated
  using (bucket_id = 'covers' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "Users delete their own covers"
  on storage.objects for delete to authenticated
  using (bucket_id = 'covers' and (storage.foldername(name))[1] = auth.uid()::text);
