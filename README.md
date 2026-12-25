# Zuru

An event listing site for Kenya. Public ticket listings are imported from
Mookh and TicketSasa, and organizers can submit events directly.

Built with TanStack Start, React, TypeScript, Tailwind CSS and Supabase.

## Free event publishing

The daily scheduled sync imports upcoming events from Mookh's public calendar
and TicketSasa's public events feed. It extracts event facts, deduplicates by
source ID and title/date, and links every listing back to its original source.
It does not copy source descriptions or images, and does not use Firecrawl,
Gemini, or paid crawler APIs. Signed-in organizers can also submit events at
`/submit`; valid submissions are published directly. Admins can review or
reject imported listings and submissions at `/admin`.

These sources do not cover every event in Kenya, and no free API provides a
complete nationwide calendar. The source adapters are intentionally limited to
public feeds/pages that were verified; add sources only when their public data
and reuse rules are suitable.

## Local development

You need Node.js 20+.

```sh
npm install
cp .env.example .env   # then fill in the values (see below)
npm run dev
```

### Environment variables

Copy `.env.example` to `.env` and fill in:

| Variable                                                        | Where to get it                                                                           |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` / `VITE_SUPABASE_*` | Supabase dashboard -> Project settings -> API                                             |
| `SUPABASE_SERVICE_ROLE_KEY`                                     | Supabase dashboard -> Project settings -> API -> `service_role` key (secret, server-only) |
| `FIRECRAWL_API_KEY`                                             | Optional; live web context for the AI assistant only                                      |
| `GEMINI_API_KEY`                                                | Optional; AI assistant only                                                               |
| `ADMIN_SESSION_SECRET` / `ADMIN_PASSWORD`                       | Make these up yourself - they gate `/admin` (event submission moderation)                 |
| `CRON_SECRET`                                                   | Make this up yourself - protects `/api/events-refresh` from being called by anyone else   |

### Authentication setup

Email/password sign-in, signup and password recovery use Supabase Auth. In
Supabase -> Authentication -> URL Configuration, set **Site URL** to the public
site URL and add `https://<your-domain>/**` plus `http://localhost:8080/**` to
**Redirect URLs** (adjust the local port if needed). These paths allow the
`/auth` email-confirmation and `/reset-password` recovery callbacks. Enable the
Email provider. Set `SUPABASE_URL`/`SUPABASE_PUBLISHABLE_KEY` and
`VITE_SUPABASE_URL`/`VITE_SUPABASE_PUBLISHABLE_KEY` from the Supabase API
settings in the deployment environment; the `VITE_` values use the public
publishable key, never the service-role key.
Set `VITE_SITE_URL` to the public production origin, such as
`https://zuru.example.com`, so confirmation and password-reset emails return to
the production site instead of a preview deployment.

New accounts save the submitted name in Supabase Auth user metadata. If email
confirmation is enabled, the person confirms their address before the first
sign-in; the confirmation link then returns them to Zuru. Disable confirmation
in Supabase Auth only if you want sign-up to create an immediately signed-in
session without verifying the email address.

Google sign-in is not currently offered in the auth form; it can be enabled
after email/password and recovery are verified.

If the site is protected by Vercel Deployment Protection, public visitors and
authentication email/OAuth redirects will be sent to Vercel's access-code page.
Disable that protection for the public production deployment or configure a
public production domain without the protection.

Run the Supabase migrations in `supabase/migrations/` against your project
(via `supabase db push`, or paste them into the SQL editor) so the
`event_submissions`, `events` and `site_settings` tables and policies exist.
`20261105000000_site_settings.sql` powers /admin -> Site controls, and
`20261207000000_authenticated_event_submissions.sql` restricts event submissions
to signed-in users. `20261225000000_free_submission_events.sql` enables the
free public-source sync and adds source-tracking columns to event submissions.

## Deploying to Vercel

This project builds with Nitro's `vercel` preset out of the box - no extra
config needed beyond environment variables.

1. Push this repo to GitHub (or GitLab/Bitbucket) and import it in Vercel, or
   run `npx vercel` from this folder.
2. In the Vercel project's Settings -> Environment Variables, add every
   variable from `.env.example` (with real values).
3. Deploy. `vercel.json` schedules `/api/events-refresh` once per day, which
   works with Vercel Hobby. Hobby cron jobs cannot run more than once daily;
   more frequent schedules fail deployment. If you choose another host or
   manage scheduling separately, a free service such as
   [cron-job.org](https://cron-job.org) can call
   `https://<your-domain>/api/events-refresh` with an
   `Authorization: Bearer <CRON_SECRET>` header.

### Free-tier deployment notes

- Vercel Hobby is restricted to personal, non-commercial use. If this site
  will be operated as a business or used commercially, choose a plan/host
  whose terms allow that use.
- Keep `CRON_SECRET` set in the host's environment variables. The refresh
  endpoint returns `503` if it is missing and rejects requests without the
  matching bearer token.
- Supabase Free projects can pause after a week of inactivity, have a 500 MB
  database limit, and do not include automatic backups. Check project status
  and database usage periodically; published event records live in Supabase.
- The event-source refresh makes one request per source each day. The optional
  AI assistant's live web context uses separate Firecrawl/Gemini quotas if
  those keys are configured.
- M-Pesa requires valid Safaricom credentials and a publicly reachable HTTPS
  `SITE_URL` for callbacks. Test payments in sandbox before switching
  `MPESA_ENV` to production.

## Scripts

```sh
npm run dev     # start the dev server
npm run build   # production build (outputs .vercel/output)
npm run preview # preview the production build locally
npm run lint    # eslint
npm run format  # prettier
```

## Admin portal (`/admin`)

Sign in with `ADMIN_PASSWORD`. Tabs:

- **Events** - add, edit, hide/show and delete events you manage by hand.
- **Site controls** - announcement banner, maintenance mode, WhatsApp number and contact
  email, public-source sync on/off, "Sync sources now" and source sync status.
- **M-Pesa payments** - payment log and totals.
- **Submissions** - review organizer submissions and approve / reject imported listings.
