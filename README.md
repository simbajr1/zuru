# Zuru

A live radar for events happening across Kenya — crawls the web (including
Instagram, Facebook, TikTok and ticketing sites) for real, upcoming events and
shows them by town and category.

Built with TanStack Start, React, TypeScript, Tailwind CSS and Supabase.

## How live event discovery works

1. `src/lib/ai-events.server.ts` searches the web directly via the
   [Firecrawl](https://www.firecrawl.dev) API.
2. The raw search results are sent to Google Gemini (free tier, no card
   required) to
   extract clean, structured event data (title, date, venue, price, category).
3. Results are cached in a Supabase table (`event_radar_cache`) so repeat
   visits are instant and the cache survives across serverless cold starts.
   A page load first serves whatever is cached (even if slightly stale) and
   quietly refreshes it in the background if it's more than 30 minutes old
   (stale-while-revalidate).
4. `GET /api/events-refresh` re-crawls a fixed list of "what's on this
   weekend" queries for Kenya's major towns. Vercel Cron is configured in
   `vercel.json` to run daily at 03:00 UTC, warming the cache before visitors
   arrive.

   Each full refresh runs 12 Firecrawl searches (two search lanes for each of
   six town queries), plus six Gemini requests. Firecrawl's free plan allows
   500 searches per month, so running this every 30 minutes would exceed that
   allowance by a wide margin. Visitor searches also use these API quotas.

## Local development

You need Node.js 20+.

```sh
npm install
cp .env.example .env   # then fill in the values (see below)
npm run dev
```

### Environment variables

Copy `.env.example` to `.env` and fill in:

| Variable | Where to get it |
| --- | --- |
| `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` / `VITE_SUPABASE_*` | Supabase dashboard -> Project settings -> API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase dashboard -> Project settings -> API -> `service_role` key (secret, server-only) |
| `FIRECRAWL_API_KEY` | [firecrawl.dev](https://www.firecrawl.dev) - free tier available |
| `GEMINI_API_KEY` | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) - free, no card needed |
| `ADMIN_SESSION_SECRET` / `ADMIN_PASSWORD` | Make these up yourself - they gate `/admin` (event submission moderation) |
| `CRON_SECRET` | Make this up yourself - protects `/api/events-refresh` from being called by anyone else |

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

Google sign-in is not currently offered in the auth form; it can be enabled
after email/password and recovery are verified.

If the site is protected by Vercel Deployment Protection, public visitors and
authentication email/OAuth redirects will be sent to Vercel's access-code page.
Disable that protection for the public production deployment or configure a
public production domain without the protection.

Run the Supabase migrations in `supabase/migrations/` against your project
(via `supabase db push`, or paste them into the SQL editor) so the
`event_radar_cache`, `events` and `site_settings` tables and policies exist.
`20261105000000_site_settings.sql` powers /admin -> Site controls, and
`20261207000000_authenticated_event_submissions.sql` restricts event submissions
to signed-in users.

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
   `Authorization: Bearer <CRON_SECRET>` header. Avoid a 30-minute interval
   on Firecrawl's free plan: it would make about 17,280 searches/month before
   visitor traffic.

### Free-tier deployment notes

- Vercel Hobby is restricted to personal, non-commercial use. If this site
  will be operated as a business or used commercially, choose a plan/host
  whose terms allow that use.
- Keep `CRON_SECRET` set in the host's environment variables. The refresh
  endpoint returns `503` if it is missing and rejects requests without the
  matching bearer token.
- Supabase Free projects can pause after a week of inactivity, have a 500 MB
  database limit, and do not include automatic backups. Check project status
  and database usage periodically; event records and the persistent crawl
  cache live there, not on the hosting provider's temporary filesystem.
- Firecrawl and Gemini have separate API quotas and rate limits. A hosting
  plan being free does not make these API calls unlimited; monitor usage and
  tune crawl frequency before increasing it.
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
  email, live-crawl on/off, "Crawl now" and "Clear saved results".
- **M-Pesa payments** - payment log and totals.
- **Submissions** - approve / reject / delete events people submit.
