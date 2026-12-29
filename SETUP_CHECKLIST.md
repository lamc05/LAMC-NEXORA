# LAMC NEXORA - Setup Checklist

Follow these steps once to connect the app to Supabase and Gemini.
Nothing works with fake data: the app shows a setup screen until the Supabase values are set.

## 1. Create the Supabase project

1. Go to https://supabase.com and sign in.
2. Create a new project. Pick a region close to your users and save the database password in a safe place.
3. Wait until the project status is **Active**.

## 2. Apply the database migration

Option A - SQL Editor (easiest):

1. In the Supabase dashboard open **SQL Editor -> New query**.
2. Paste the full content of `supabase/migrations/20261229000001_init.sql`.
3. Click **Run**. It creates all tables, RLS policies, triggers, helper functions and the `avatars` / `covers` storage buckets.

Option B - Supabase CLI:

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

The script is written to run once on a fresh project. If you re-run it manually, earlier parts will report "already exists" errors.

## 3. Configure Authentication URLs

In the Supabase dashboard open **Authentication -> URL Configuration**:

- **Site URL**: `http://localhost:3000` for local work (later: your production URL).
- **Redirect URLs**: add `http://localhost:3000/auth/callback`.
  Add `<your-production-url>/auth/callback` when you deploy.

In **Authentication -> Providers -> Email** make sure Email is enabled.
Email confirmation is on by default. For local testing you can turn **Confirm email** off so signup signs you in immediately. With it on, the app tells the user to check their email and the link returns to `/auth/callback`.

## 4. Collect the Supabase values

In the dashboard open **Project Settings -> API** (or **Project Settings -> API Keys**):

| Dashboard value | Put it in `.env.local` as |
| --- | --- |
| Project URL | `NEXT_PUBLIC_SUPABASE_URL` |
| `anon` / publishable key | `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| `service_role` secret key | `SUPABASE_SERVICE_ROLE_KEY` (server only - never share) |

## 5. Create the Gemini API key

1. Go to https://aistudio.google.com/apikey.
2. Create an API key for a Google Cloud project.
3. Put it in `.env.local` as `GEMINI_API_KEY` (server only).

The app uses the REST endpoint `https://generativelanguage.googleapis.com/v1beta/models/<model>:generateContent`.
Allowed models: `gemini-2.5-flash` (default), `gemini-2.5-flash-lite`, `gemini-2.5-pro`.

## 6. Create `.env.local`

```bash
cp .env.example .env.local
```

Fill in:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon or publishable key>
SUPABASE_SERVICE_ROLE_KEY=<service_role secret>
GEMINI_API_KEY=<gemini key>
# Optional: public URL of the deployed app (used in email links)
NEXT_PUBLIC_SITE_URL=
```

Do not commit `.env.local`. The repository `.gitignore` already excludes it.

## 7. Run the app

```bash
npm install
npm run dev
```

Open http://localhost:3000:

- http://localhost:3000/api/health returns `{"ok":true,"services":{"supabase":true,"serviceRole":true,"ai":true}}`.
- http://localhost:3000/signup creates the first account.
- The dashboard loads with real (empty) counts.

## 8. Smoke test each module

1. **NEXORA**: share a post, like it, comment, create a community, join it with a second account.
2. **BUILDVERSE**: create a project, add the second account as a collaborator by username.
3. **MINDS**: start a discussion, reply from the second account, mark the reply as the answer.
4. **SHOWCASE**: publish a showcase item from the project, like it from the second account, check the view count increases.
5. **ORBIT**: create a team, add a member, add tasks, move a task to "Done".
6. **AIVERSE**: open the chat, send a message, create an agent, chat with it.
7. **Notifications**: the second account likes a post and follows you - the bell shows unread items.
8. **Search**: search for the other user's name or project.

With a second account you can also confirm that private projects are not visible to non-members.

## 9. Promote an admin (optional)

Run this in the SQL Editor:

```sql
update public.profiles set role = 'admin' where username = 'your_username';
```

Admins can moderate any content and feature SHOWCASE items. Users cannot promote themselves from the app.

## 10. Run the quality checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Or all four at once: `npm run check`.

## 11. Deploy (optional)

On Vercel (or another Node host):

1. Import the GitHub repository and set the production branch.
2. Add the same environment variables in the host's project settings
   (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, optional `NEXT_PUBLIC_SITE_URL`).
3. Build command `npm run build`, Node.js 20.9 or newer.
4. After the first deploy, add `https://<your-domain>/auth/callback` to Supabase Redirect URLs and set the Site URL.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| "Setup required" screen | One of the Supabase env values is missing. Check `.env.local` and restart the dev server. |
| "Could not load your profile" or missing tables | The SQL migration was not applied to this project. Run step 2. |
| Signup says "Check your email" but no session | Email confirmation is enabled. Confirm the email, then sign in. |
| Signup works but email link fails | Add `http://localhost:3000/auth/callback` (and the production URL) to Redirect URLs. |
| Avatar upload fails | Confirm the migration ran (buckets `avatars` and `covers` exist) and the file is under 2 MB (PNG/JPG/WebP). |
| AIVERSE says "AI is not configured" | Add `GEMINI_API_KEY` and restart. |
| Notifications do not appear | `SUPABASE_SERVICE_ROLE_KEY` is missing or wrong. Check the server log for `[notifications]`. |
| No emails are sent | Supabase built-in email has strict limits; configure custom SMTP in Supabase Auth settings for production. |
