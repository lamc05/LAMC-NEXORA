import type {
  DiscussionCategory,
  ProjectMemberRole,
  ProjectStatus,
  TaskPriority,
  TaskStatus,
  UserRole,
} from '@/lib/permissions';

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  headline: string | null;
  bio: string | null;
  location: string | null;
  website: string | null;
  avatar_url: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export type PublicProfile = Pick<
  Profile,
  'id' | 'username' | 'display_name' | 'avatar_url' | 'role'
>;

export interface Community {
  id: string;
  owner_id: string;
  slug: string;
  name: string;
  description: string;
  created_at: string;
}

export interface Post {
  id: string;
  author_id: string;
  community_id: string | null;
  body: string;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface PostComment {
  id: string;
  post_id: string;
  author_id: string;
  body: string;
  created_at: string;
}

export interface PostWithRelations extends Post {
  author: PublicProfile | null;
  community: Pick<Community, 'id' | 'name' | 'slug'> | null;
  post_likes: { user_id: string }[];
  post_comments: (PostComment & { author: PublicProfile | null })[];
}

export interface CommunityWithMeta extends Community {
  owner: PublicProfile | null;
  community_members: { user_id: string; role: string }[];
}

export interface Project {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  description: string;
  visibility: 'public' | 'private';
  status: ProjectStatus;
  language: string | null;
  repo_url: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface ProjectMember {
  project_id: string;
  user_id: string;
  role: 'owner' | ProjectMemberRole;
  added_by: string | null;
  joined_at: string;
}

export interface Task {
  id: string;
  owner_id: string;
  team_id: string | null;
  project_id: string | null;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectWithRelations extends Project {
  owner: PublicProfile | null;
  project_members: (ProjectMember & { profile: PublicProfile | null })[];
  tasks?: Pick<Task, 'id' | 'status' | 'title' | 'priority' | 'due_date' | 'owner_id' | 'team_id'>[];
}

export interface Team {
  id: string;
  owner_id: string;
  name: string;
  description: string;
  created_at: string;
}

export interface TeamMember {
  team_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'member';
  joined_at: string;
}

export interface TeamWithRelations extends Team {
  owner?: PublicProfile | null;
  team_members: (TeamMember & { profile: PublicProfile | null })[];
}

export interface TaskWithRelations extends Task {
  team: Pick<Team, 'id' | 'name'> | null;
  project: Pick<Project, 'id' | 'name' | 'slug'> | null;
}

export interface Discussion {
  id: string;
  author_id: string;
  title: string;
  body: string;
  category: DiscussionCategory;
  tags: string[];
  accepted_reply_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface DiscussionReply {
  id: string;
  discussion_id: string;
  author_id: string;
  body: string;
  created_at: string;
}

export interface DiscussionWithRelations extends Discussion {
  author: PublicProfile | null;
  discussion_replies: (DiscussionReply & { author: PublicProfile | null })[];
  discussion_votes: { user_id: string }[];
}

export interface ShowcaseItem {
  id: string;
  owner_id: string;
  project_id: string | null;
  title: string;
  tagline: string;
  description: string;
  cover_url: string | null;
  demo_url: string | null;
  repo_url: string | null;
  tags: string[];
  status: 'draft' | 'published';
  featured: boolean;
  views: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ShowcaseWithRelations extends ShowcaseItem {
  owner: PublicProfile | null;
  project: Pick<Project, 'id' | 'name' | 'slug'> | null;
  showcase_likes: { user_id: string }[];
}

export interface AiAgent {
  id: string;
  owner_id: string;
  name: string;
  description: string;
  system_prompt: string;
  model: string;
  temperature: number;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface AiConversation {
  id: string;
  user_id: string;
  agent_id: string | null;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface AiMessage {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant';
  content: string;
  model: string | null;
  created_at: string;
}

export interface ConversationWithMeta extends AiConversation {
  agent: Pick<AiAgent, 'id' | 'name'> | null;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  actor_id: string | null;
  type: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: string | null;
  created_at: string;
  actor: PublicProfile | null;
}

export type NotificationType =
  | 'like'
  | 'comment'
  | 'follow'
  | 'reply'
  | 'mention'
  | 'project_invite'
  | 'team_invite'
  | 'system';
