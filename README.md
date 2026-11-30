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
   weekend" queries for Kenya's major towns. Point a scheduler at it (Vercel
   Cron is already wired up in `vercel.json`, every 30 minutes) so the cache
   is warm before anyone even visits - this is the "auto crawl + auto post"
   behaviour.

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
| `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` / `VITE_SUPABASE_*` | Already filled in for this project's Supabase instance |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase dashboard -> Project settings -> API -> `service_role` key (secret, server-only) |
| `FIRECRAWL_API_KEY` | [firecrawl.dev](https://www.firecrawl.dev) - free tier available |
| `GEMINI_API_KEY` | [aistudio.google.com/apikey](https://aistudio.google.com/apikey) - free, no card needed |
| `ADMIN_SESSION_SECRET` / `ADMIN_PASSWORD` | Make these up yourself - they gate `/admin` (event submission moderation) |
| `CRON_SECRET` | Make this up yourself - protects `/api/events-refresh` from being called by anyone else |

Run the Supabase migrations in `supabase/migrations/` against your project
(via `supabase db push`, or paste them into the SQL editor) so the
`event_radar_cache`, `events` and `site_settings` tables exist (the newest migration,
`20261105000000_site_settings.sql`, powers /admin -> Site controls).

## Deploying to Vercel

This project builds with Nitro's `vercel` preset out of the box - no extra
config needed beyond environment variables.

1. Push this repo to GitHub (or GitLab/Bitbucket) and import it in Vercel, or
   run `npx vercel` from this folder.
2. In the Vercel project's Settings -> Environment Variables, add every
   variable from `.env.example` (with real values).
3. Deploy. `vercel.json` already schedules `/api/events-refresh` to run every
   30 minutes via Vercel Cron (Hobby-plan accounts are limited to
   once-per-day cron schedules - upgrade to Pro, or trigger the route
   externally, e.g. with a free [cron-job.org](https://cron-job.org) ping, if
   you're on Hobby).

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
