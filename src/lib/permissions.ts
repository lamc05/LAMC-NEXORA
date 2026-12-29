// Shared permissions model. Database RLS is the source of truth; these helpers
// give the server an explicit check before a query runs.

export type UserRole = 'member' | 'creator' | 'admin';

export const ROLE_LABELS: Record<UserRole, string> = {
  member: 'Member',
  creator: 'Creator',
  admin: 'Admin',
};

export interface Actor {
  id: string;
  role?: string | null;
}

export function isUserRole(value: string | null | undefined): value is UserRole {
  return value === 'member' || value === 'creator' || value === 'admin';
}

export function isAdmin(actor: Actor | null | undefined): boolean {
  return Boolean(actor && actor.role === 'admin');
}

/** Owners can always manage their content. Admins can moderate all content. */
export function canManageContent(
  actor: Actor | null | undefined,
  ownerId: string | null | undefined,
): boolean {
  if (!actor) return false;
  if (!ownerId) return false;
  return actor.id === ownerId || isAdmin(actor);
}

/** Admins, the owner, or the member themselves can remove a membership. */
export function canRemoveMember(
  actor: Actor | null | undefined,
  ownerId: string | null | undefined,
  memberId: string,
): boolean {
  if (!actor) return false;
  if (isAdmin(actor)) return true;
  if (actor.id === memberId) return true;
  return Boolean(ownerId && actor.id === ownerId);
}

/** Only owners and admins can add members or change roles. */
export function canManageMembers(
  actor: Actor | null | undefined,
  ownerId: string | null | undefined,
): boolean {
  if (!actor) return false;
  return isAdmin(actor) || (Boolean(ownerId) && actor.id === ownerId);
}

export function canViewProject(
  actorId: string | null | undefined,
  project: { visibility: string; owner_id: string },
  memberIds: string[] = [],
): boolean {
  if (project.visibility === 'public') return true;
  if (!actorId) return false;
  return project.owner_id === actorId || memberIds.includes(actorId);
}

export function canFeatureShowcase(actor: Actor | null | undefined): boolean {
  return isAdmin(actor);
}

export const PROJECT_MEMBER_ROLES = ['maintainer', 'member'] as const;
export type ProjectMemberRole = (typeof PROJECT_MEMBER_ROLES)[number];

export const PROJECT_STATUSES = ['idea', 'active', 'paused', 'completed'] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const TASK_STATUSES = ['todo', 'in_progress', 'done'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const DISCUSSION_CATEGORIES = ['idea', 'question', 'discussion', 'resource'] as const;
export type DiscussionCategory = (typeof DISCUSSION_CATEGORIES)[number];
