# LAMC NEXORA - Architecture

## 1. Overview

LAMC NEXORA is a single Next.js 15 application (App Router) that hosts six modules.
Every module uses the same authentication, profile, navigation shell, database, notification system and permissions model.

```
Browser
  |  (cookies: Supabase session)
  v
Next.js middleware (src/middleware.ts)  -> refreshes session, guards private routes
  |
  +-- Server Components (pages)  -> read data through the user-scoped Supabase client (RLS applies)
  |
  +-- API Route Handlers (src/app/api/**) -> validate with Zod, check permissions, write to Supabase
  |        |                                   |
  |        |                                   +-- user-scoped client (anon key + user cookie, RLS)
  |        |                                   +-- admin client (service role, server only) -> notifications
  |        |
  |        +-- AI routes -> src/lib/ai -> provider interface -> GeminiProvider -> Google Gemini REST API
  |
  +-- Supabase: Auth, PostgreSQL (RLS), Storage (avatars, covers)
```

## 2. Module map

| Module | Route prefix | Tables | API routes |
| --- | --- | --- | --- |
| NEXORA | `/nexora` | `posts`, `post_likes`, `post_comments`, `follows`, `communities`, `community_members` | `/api/posts`, `/api/posts/[id]`, `/api/comments/[id]`, `/api/follows`, `/api/communities`, `/api/communities/[id]` |
| AIVERSE | `/aiverse` | `ai_agents`, `ai_conversations`, `ai_messages` | `/api/ai/agents`, `/api/ai/agents/[id]`, `/api/ai/chat`, `/api/ai/conversations/[id]` |
| BUILDVERSE | `/buildverse` | `projects`, `project_members` | `/api/projects`, `/api/projects/[id]` |
| MINDS | `/minds` | `discussions`, `discussion_replies`, `discussion_votes` | `/api/discussions`, `/api/discussions/[id]`, `/api/discussions/[id]/replies`, `/api/replies/[id]` |
| SHOWCASE | `/showcase` | `showcase_items`, `showcase_likes` | `/api/showcase`, `/api/showcase/[id]` |
| ORBIT | `/orbit` | `teams`, `team_members`, `tasks` | `/api/tasks`, `/api/tasks/[id]`, `/api/teams`, `/api/teams/[id]` |
| Shared | `/dashboard`, `/u/[username]`, `/settings`, `/notifications`, `/search` | `profiles`, `follows`, `notifications` | `/api/auth/*`, `/api/profile`, `/api/notifications`, `/api/follows`, `/api/health` |

## 3. Data model

The full schema, triggers, indexes, policies and storage setup live in `supabase/migrations/20261229000001_init.sql`.

- **Identity**: `profiles` (1:1 with `auth.users`, created by the `handle_new_user` trigger; the app also creates it as a fallback).
- **Social**: `follows`, `communities`, `community_members`, `posts`, `post_likes`, `post_comments`.
- **Projects**: `projects`, `project_members` (owner / maintainer / member).
- **Teams & tasks**: `teams`, `team_members` (owner / admin / member), `tasks` (optional links to a team and a project).
- **Knowledge**: `discussions` (category, tags, accepted reply), `discussion_replies`, `discussion_votes`.
- **Showcase**: `showcase_items` (draft / published, featured, views), `showcase_likes`.
- **AI**: `ai_agents`, `ai_conversations`, `ai_messages`.
- **Notifications**: `notifications` (one row per recipient; read state per row).

Owners are added to `community_members`, `project_members` and `team_members` automatically by `after insert` triggers.

## 4. Security model

- **RLS everywhere**: every public table has Row Level Security enabled.
- **No RLS recursion**: membership checks run in `security definer` helper functions (`is_admin`, `is_project_member`, `is_team_member`, `is_conversation_owner`, ...).
- **Defense in depth**: API routes also load the actor role and call helpers from `src/lib/permissions.ts` before they write.
- **Role guard**: a trigger blocks non-admin role changes on `profiles`; another blocks non-admin changes to `showcase_items.featured`.
- **Notifications**: authenticated users have no insert policy; only the service-role client (`src/lib/notifications.ts`) creates them.
- **AI key**: read only in `src/lib/ai/index.ts` (server). The browser calls `/api/ai/chat`. The key is sent to Google in the `x-goog-api-key` header.
- **View counter**: `increment_showcase_views(uuid)` is a security-definer function so visitors can count a view without update rights.
- **Input validation**: all API input passes Zod schemas in `src/lib/validation.ts`.
- **External links**: rendered through `safeExternalUrl()` which only allows `http(s)`.

## 5. AI provider abstraction

```
src/lib/ai/provider.ts   interface AiProvider, AiMessage, AiGenerateOptions, AiResult,
                         AiNotConfiguredError, AiProviderError, model allow-list, default prompt
src/lib/ai/gemini.ts     GeminiProvider (REST via fetch), buildGeminiRequest, parseGeminiResponse
src/lib/ai/index.ts      getAiProvider() - server-only factory; throws AiNotConfiguredError without a key
```

To add another provider, implement `AiProvider` and return it from `getAiProvider()`.
Chat requests fail with a clear message (HTTP 503) before any database write when the key is missing.
On a provider error the pending user message is removed so a retry does not duplicate it.

## 6. Rendering and state

- Pages are Server Components with `export const dynamic = 'force-dynamic'`; they read directly from Supabase.
- Interactive pieces are small Client Components (`post-card`, `post-composer`, `task-board`, `chat-view`, forms) that call API routes with `apiRequest` and then call `router.refresh()`.
- Loading, error, empty and success states: `src/app/error.tsx`, `src/app/(app)/error.tsx`, `EmptyState`, `Alert`, button loading states, `Spinner`.
- Missing configuration: `src/components/layout/setup-required.tsx` is shown by the app layout and auth pages when Supabase env vars are missing. The landing page and `/api/health` still work.

## 7. Design system

- Dark premium theme defined in `src/app/globals.css` and `tailwind.config.ts` (ink background scale, brand violet/indigo, cyan accent, glass surfaces).
- Mobile-first: single column by default, `sm`/`lg` breakpoints, desktop sidebar, mobile slide-over menu and bottom navigation, 44px touch targets.
- Modest motion: `fade-up`, `fade-in`, float, pulse, hover transitions; all animations are disabled under `prefers-reduced-motion`.
- Icons: `lucide-react`.

## 8. Directory layout

```
src/app/            routes, pages, API handlers, global styles
src/components/     ui primitives + per-module components + layout
src/lib/            env, auth, api helpers, permissions, validation, notifications, utils, labels, modules
src/lib/supabase/   server client, admin client, middleware session helper
src/lib/ai/         provider interface + Gemini implementation
src/types/          shared TypeScript interfaces for rows and joined results
supabase/           migrations
```

## 9. Known limits / next steps

- No realtime subscriptions; pages update with `router.refresh()` after an action.
- SHOWCASE covers are URL based; avatars upload to Supabase Storage (`covers` bucket policies exist for future upload support).
- Password reset, email change and OAuth are not implemented.
- E2E tests against a live Supabase project are not included.
