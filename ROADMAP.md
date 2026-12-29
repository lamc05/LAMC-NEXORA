# LAMC NEXORA - Roadmap

Status legend: `[x]` built in this repository, `[ ]` not built yet.

## Phase A - Foundation (done)

- [x] Next.js 15 + TypeScript + Tailwind CSS project setup
- [x] Supabase Auth: signup, login, logout, email callback, session refresh in middleware
- [x] Route protection and clear setup screen when env vars are missing
- [x] Shared database schema with RLS, triggers, helper functions and indexes
- [x] Shared profile with avatar upload to Supabase Storage
- [x] Global navigation: desktop sidebar, mobile menu, mobile bottom bar
- [x] Main dashboard with real counts and recent activity
- [x] Module navigation for all six modules
- [x] Settings page and public profile page with follow button

## Phase B - Core modules (done)

- [x] BUILDVERSE: project list/search, create, edit, delete, collaborators with roles, linked tasks
- [x] NEXORA: feed, create post, likes, comments, delete, follow/unfollow, communities
- [x] MINDS: discussions, category filter, upvotes, replies, accepted answers, delete
- [x] SHOWCASE: drafts, publish/unpublish, gallery, detail, likes, view counter, featured flag (admin)
- [x] ORBIT: teams with roles, team pages, task board, status changes, priorities, due dates, team/project filters

## Phase C - AI and platform features (done)

- [x] AIVERSE: built-in assistant chat
- [x] AIVERSE: custom agents (create, edit, delete, public/private, model, temperature)
- [x] Secure server-side Gemini integration with provider abstraction
- [x] Conversation history saved in the database
- [x] Notifications: created on social actions and invitations; list, badge, mark read / mark all read
- [x] Global search across people, posts, projects, discussions and showcase items
- [x] Unit tests for permissions, validation, utils and the Gemini provider
- [x] Setup docs, architecture docs, checklist

## Phase D - Next (not built)

- [ ] Password reset and email change flows
- [ ] OAuth providers (GitHub, Google) through Supabase Auth
- [ ] Realtime updates for notifications and chat
- [ ] File attachments in NEXORA posts and direct cover uploads to Supabase Storage (`covers` bucket policies already exist)
- [ ] Project-level task assignment (assignees) and comments on tasks
- [ ] Admin moderation dashboard (roles and featured flags work today; promotion is done in SQL)
- [ ] Streaming AI responses
- [ ] End-to-end tests and CI workflow (lint, typecheck, test, build)
- [ ] Notification preferences and email digests
- [ ] Pagination / infinite scroll for long feeds

## Verification status

- Automated checks in this repository: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.
- Live checks against Supabase and Gemini: **not run** - credentials were not available in the build environment. See SETUP_CHECKLIST.md.
