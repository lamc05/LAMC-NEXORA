import { z } from 'zod';
import {
  DISCUSSION_CATEGORIES,
  PROJECT_MEMBER_ROLES,
  PROJECT_STATUSES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '@/lib/permissions';
import { AI_MODELS, DEFAULT_AI_MODEL } from '@/lib/ai/provider';

const uuid = z.string().uuid('Invalid identifier.');
const optionalUuid = z.union([uuid, z.literal(''), z.null()]).optional();

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    /^[a-z0-9_]{3,20}$/,
    'Username must be 3-20 characters: lowercase letters, numbers and underscores.',
  );

export const signupSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.').max(254),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(72, 'Password must be 72 characters or fewer.'),
  username: usernameSchema,
  displayName: z
    .string()
    .trim()
    .min(1, 'Add a display name.')
    .max(60, 'Display name must be 60 characters or fewer.'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

function optionalLine(max: number, label: string) {
  return z.string().trim().max(max, `${label} must be ${max} characters or fewer.`).optional();
}

function optionalUrl(label: string, max = 300) {
  return z
    .string()
    .trim()
    .max(max, `${label} is too long.`)
    .refine((value) => value === '' || /^https?:\/\/[^\s]+$/i.test(value), `${label} must start with http:// or https://.`)
    .optional();
}

const optionalDate = z
  .string()
  .trim()
  .regex(/^$|^\d{4}-\d{2}-\d{2}$/, 'Due date must look like YYYY-MM-DD.')
  .optional();

const tagField = z.string().max(300, 'Tags are too long.').optional();

export const profileSchema = z.object({
  username: usernameSchema,
  display_name: z
    .string()
    .trim()
    .min(1, 'Add a display name.')
    .max(60, 'Display name must be 60 characters or fewer.'),
  headline: optionalLine(120, 'Headline'),
  bio: optionalLine(600, 'Bio'),
  location: optionalLine(80, 'Location'),
  website: optionalUrl('Website', 200),
});

export const postSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Write something to post.')
    .max(4000, 'Posts must be 4000 characters or fewer.'),
  tags: tagField,
  communityId: optionalUuid,
});

export const commentSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Write a comment first.')
    .max(1500, 'Comments must be 1500 characters or fewer.'),
});

export const communitySchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Community name must be at least 3 characters.')
    .max(60, 'Community name must be 60 characters or fewer.'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^$|^[a-z0-9-]{3,40}$/, 'Slug must be 3-40 characters: lowercase letters, numbers and dashes.')
    .optional(),
  description: z.string().trim().max(500, 'Description must be 500 characters or fewer.').optional(),
});

const projectFields = {
  name: z
    .string()
    .trim()
    .min(2, 'Project name must be at least 2 characters.')
    .max(80, 'Project name must be 80 characters or fewer.'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^$|^[a-z0-9-]{2,80}$/, 'Slug must be 2-80 characters: lowercase letters, numbers and dashes.')
    .optional(),
  description: z.string().trim().max(4000, 'Description must be 4000 characters or fewer.').optional(),
  visibility: z.enum(['public', 'private']),
  status: z.enum(PROJECT_STATUSES),
  language: optionalLine(40, 'Language'),
  repoUrl: optionalUrl('Repository URL'),
  tags: tagField,
};

export const projectCreateSchema = z.object({
  ...projectFields,
  visibility: z.enum(['public', 'private']).default('public'),
  status: z.enum(PROJECT_STATUSES).default('active'),
});

export const projectUpdateSchema = z.object(projectFields).partial();

export const projectMemberSchema = z.object({
  username: usernameSchema,
  role: z.enum(PROJECT_MEMBER_ROLES).default('member'),
});

const taskFields = {
  title: z
    .string()
    .trim()
    .min(2, 'Task title must be at least 2 characters.')
    .max(160, 'Task title must be 160 characters or fewer.'),
  description: z.string().trim().max(2000, 'Description must be 2000 characters or fewer.').optional(),
  status: z.enum(TASK_STATUSES),
  priority: z.enum(TASK_PRIORITIES),
  dueDate: optionalDate,
  teamId: optionalUuid,
  projectId: optionalUuid,
};

export const taskCreateSchema = z.object({
  ...taskFields,
  status: z.enum(TASK_STATUSES).default('todo'),
  priority: z.enum(TASK_PRIORITIES).default('medium'),
});

export const taskUpdateSchema = z.object(taskFields).partial();

export const teamSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Team name must be at least 2 characters.')
    .max(60, 'Team name must be 60 characters or fewer.'),
  description: z.string().trim().max(500, 'Description must be 500 characters or fewer.').optional(),
});

export const teamUpdateSchema = teamSchema.partial();

export const teamMemberSchema = z.object({
  username: usernameSchema,
  role: z.enum(['admin', 'member']).default('member'),
});

export const discussionSchema = z.object({
  title: z
    .string()
    .trim()
    .min(4, 'Title must be at least 4 characters.')
    .max(160, 'Title must be 160 characters or fewer.'),
  body: z
    .string()
    .trim()
    .min(1, 'Write the details first.')
    .max(8000, 'Details must be 8000 characters or fewer.'),
  category: z.enum(DISCUSSION_CATEGORIES).default('discussion'),
  tags: tagField,
});

export const replySchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, 'Write a reply first.')
    .max(4000, 'Replies must be 4000 characters or fewer.'),
});

const showcaseFields = {
  title: z
    .string()
    .trim()
    .min(2, 'Title must be at least 2 characters.')
    .max(100, 'Title must be 100 characters or fewer.'),
  tagline: z
    .string()
    .trim()
    .min(2, 'Add a short tagline.')
    .max(160, 'Tagline must be 160 characters or fewer.'),
  description: z.string().trim().max(6000, 'Description must be 6000 characters or fewer.').optional(),
  coverUrl: optionalUrl('Cover URL', 500),
  demoUrl: optionalUrl('Demo URL'),
  repoUrl: optionalUrl('Repository URL'),
  tags: tagField,
  projectId: optionalUuid,
  status: z.enum(['draft', 'published']),
};

export const showcaseCreateSchema = z.object({
  ...showcaseFields,
  status: z.enum(['draft', 'published']).default('draft'),
});

export const showcaseUpdateSchema = z.object(showcaseFields).partial();

const agentFields = {
  name: z
    .string()
    .trim()
    .min(2, 'Agent name must be at least 2 characters.')
    .max(60, 'Agent name must be 60 characters or fewer.'),
  description: z.string().trim().max(400, 'Description must be 400 characters or fewer.').optional(),
  systemPrompt: z
    .string()
    .trim()
    .min(10, 'Give the agent instructions of at least 10 characters.')
    .max(8000, 'Instructions must be 8000 characters or fewer.'),
  model: z.enum(AI_MODELS),
  temperature: z.coerce
    .number()
    .min(0, 'Temperature must be between 0 and 2.')
    .max(2, 'Temperature must be between 0 and 2.'),
  isPublic: z.boolean(),
};

export const agentCreateSchema = z.object({
  ...agentFields,
  model: z.enum(AI_MODELS).default(DEFAULT_AI_MODEL),
  temperature: z.coerce.number().min(0).max(2).default(0.7),
  isPublic: z.boolean().default(true),
});

export const agentUpdateSchema = z.object(agentFields).partial();

export const chatSchema = z.object({
  conversationId: optionalUuid,
  agentId: optionalUuid,
  message: z
    .string()
    .trim()
    .min(1, 'Write a message first.')
    .max(8000, 'Messages must be 8000 characters or fewer.'),
});

export const notificationUpdateSchema = z.object({
  action: z.enum(['mark_all_read', 'mark_read']),
  id: uuid.optional(),
});

export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Invalid input.';
}

/** Convert empty form strings to null before saving to nullable columns. */
export function normalizeOptional(value: string | null | undefined): string | null {
  const trimmed = (value ?? '').trim();
  return trimmed === '' ? null : trimmed;
}

export function normalizeUuid(value: string | null | undefined): string | null {
  const trimmed = (value ?? '').trim();
  return trimmed === '' ? null : trimmed;
}
