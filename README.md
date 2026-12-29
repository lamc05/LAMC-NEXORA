# LAMC-NEXORA

**LAMC NEXORA** is one collaborative, AI-powered development and creator ecosystem.
Six modules, one app, one account, one profile, one database, one notification system and one permissions model.

Built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase** (Auth, PostgreSQL with Row Level Security, Storage) and **Google Gemini** through a secure server-side provider abstraction.

## The six modules

| Module | Purpose | Main features |
| --- | --- | --- |
| **NEXORA** | Creator social ecosystem | Feed, posts with tags, likes, comments, follows, public profiles, communities (create, join, leave, community feed) |
| **AIVERSE** | AI tools and agents | Built-in assistant, custom AI agents (instructions, model, temperature, public/private), saved conversations |
| **BUILDVERSE** | Developer workspace | Projects (public/private), repository links, tags, collaborators with roles, linked tasks, publish to SHOWCASE |
| **MINDS** | Ideas and knowledge | Discussions with categories and tags, upvotes, replies, accepted answers |
| **SHOWCASE** | Portfolios and discovery | Published project gallery, drafts, cover, demo/repo links, likes, view counts, featured flag (admin) |
| **ORBIT** | Teams, tasks, productivity | Teams with member roles, task board (to do / in progress / done), priorities, due dates, team + project links |

## One shared platform

- **One authentication**: Supabase Auth (email + password) with server-side sessions and route protection in `src/middleware.ts`.
- **One profile**: `profiles` table, shared by every module. Avatar uploads go to Supabase Storage (`avatars` bucket).
- **One navigation**: desktop sidebar, mobile slide-over menu and mobile bottom bar (`src/components/layout/app-shell.tsx`).
- **One database**: a single PostgreSQL schema with Row Level Security on every table (`supabase/migrations/20261229000001_init.sql`).
- **One notifications system**: created server-side (service role) on likes, comments, follows, replies, community joins and invitations; users read and mark their own.
- **One permissions model**: ownership + `member` / `creator` / `admin` roles. RLS is the source of truth; API routes also check `src/lib/permissions.ts`.

## Quick start

Requirements: Node.js 20.9 or newer, a Supabase project, a Gemini API key (for AIVERSE chat).

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

1. Create a Supabase project at https://supabase.com.
2. Open **SQL Editor** and run the contents of `supabase/migrations/20261229000001_init.sql`.
   (Or with the Supabase CLI: `npx supabase link --project-ref <ref>` then `npx supabase db push`.)
3. Copy the project values into `.env.local` (see the table below).
4. In Supabase **Authentication -> URL Configuration**, set the Site URL to `http://localhost:3000`
   and add `http://localhost:3000/auth/callback` to the Redirect URLs.
5. Create a Gemini API key at https://aistudio.google.com/apikey and add it to `.env.local`.
6. Restart `npm run dev` and open http://localhost:3000/signup.

Full step-by-step instructions: [SETUP_CHECKLIST.md](SETUP_CHECKLIST.md).

## Environment variables

| Variable | Required | Secret | Used for |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | No | Supabase project URL (Auth, database, storage) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | No | Supabase anon (publishable) key. Used only on the server here |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | **Yes** | Server-only. Creates notifications for other users. Never sent to the browser |
| `GEMINI_API_KEY` | For AI | **Yes** | Server-only. AIVERSE chat and agents |
| `NEXT_PUBLIC_SITE_URL` | No | No | Public URL of the deployed app for email confirmation links |

If Supabase values are missing, the app shows a clear **Setup required** screen with the exact variable names.
It never shows fake or demo data. If `GEMINI_API_KEY` is missing, AIVERSE shows a clear warning and the chat input is disabled.
`GET /api/health` returns which services are configured (booleans only).

**Never commit `.env` or `.env.local`.** Only `.env.example` is tracked.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run start` | Start the production server |
| `npm run lint` | ESLint (flat config, `next/core-web-vitals` + TypeScript rules) |
| `npm run typecheck` | TypeScript check (`tsc --noEmit`) |
| `npm test` | Unit tests with Vitest (permissions, validation, utils, Gemini provider) |
| `npm run check` | Run lint, typecheck, tests and build in order |

## Project structure

```
src/
  app/
    (auth)/            login, signup
    (app)/             protected shell: dashboard, nexora, aiverse, buildverse,
                       minds, showcase, orbit, notifications, search, settings, u/[username]
    api/               secure route handlers (auth, profile, posts, projects, discussions,
                       showcase, tasks, teams, ai, notifications, follows, health)
    auth/              callback and signout route handlers
  components/
    ui/                reusable primitives (Button, Card, Field, Avatar, Badge, EmptyState, Alert...)
    layout/            app shell and setup screen
    nexora/ aiverse/ buildverse/ minds/ showcase/ orbit/
  lib/
    supabase/          server, admin and middleware Supabase clients
    ai/                provider interface, Gemini implementation, server factory
    auth.ts permissions.ts validation.ts notifications.ts env.ts utils.ts ...
  types/               shared TypeScript types
  middleware.ts        session refresh + route guard
supabase/migrations/   SQL schema, RLS policies, triggers, storage buckets
```

More detail: [ARCHITECTURE.md](ARCHITECTURE.md).

## Permissions and roles

- Every signed-in user has the `member` role by default. Every user owns what they create.
- `admin` can moderate any post, comment, discussion, reply, project, showcase item, agent and task, and can feature SHOWCASE items.
- Private projects and teams are visible only to their members (enforced by RLS helper functions).
- Users cannot change their own role. Promote an admin in the Supabase SQL Editor:

```sql
update public.profiles set role = 'admin' where username = 'your_username';
```

## Security notes

- All mutations go through server-side API routes that require a session and validate input with Zod.
- Row Level Security is enabled on every table. Inserts for `notifications` are not allowed for normal users; only the server-side service-role key creates them.
- The service-role key and the Gemini key are read only on the server and are never imported into client components.
- The Gemini key is sent in the `x-goog-api-key` header, never in the URL.
- Rendered external links only allow `http://` and `https://`.
- Secrets are not stored in the repository; `.gitignore` excludes `.env*` except `.env.example`.

## Current status

- Built: schema + RLS migration, all six modules with real database persistence, auth, profiles with avatar upload, notifications, search, dashboard, setup screen, health endpoint and tests.
- Checked in this repository: `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` (results are reported in the pull request that adds this code).
- Not checked by the builder: live end-to-end flows against a real Supabase project and real Gemini calls, because no credentials were available in the build environment. Follow [SETUP_CHECKLIST.md](SETUP_CHECKLIST.md) to run them.

See [ROADMAP.md](ROADMAP.md) for what is done and what comes next.
