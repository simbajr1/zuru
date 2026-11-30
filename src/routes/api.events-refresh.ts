// Plain HTTP endpoint (not a client-callable server fn) meant to be hit by a
// scheduler - e.g. the Vercel Cron job defined in vercel.json. It re-crawls a
// fixed set of "what's on" queries for Kenya's biggest towns and writes fresh
// results straight into the shared Supabase cache, so real visitors almost
// always get an instant, already-warm cache hit instead of waiting on a live
// crawl. Protect it with CRON_SECRET so randoms on the internet can't burn
// through your Firecrawl/Gemini quota.
import { createFileRoute } from "@tanstack/react-router";

import { TOWN_QUERIES } from "@/lib/crawl-queries";

export const Route = createFileRoute("/api/events-refresh")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const cronSecret = process.env["CRON_SECRET"];
        if (!cronSecret) {
          return new Response("Cron endpoint is not configured.", { status: 503 });
        }
        const url = new URL(request.url);
        const provided = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? url.searchParams.get("secret");
        if (provided !== cronSecret) {
          return new Response("Unauthorized", { status: 401 });
        }
        const { readSiteSettings } = await import("@/lib/site-settings.server");
        if (!(await readSiteSettings({ fresh: true })).live_crawl_enabled) {
          return new Response(JSON.stringify({ ok: true, skipped: "live crawl is switched off" }), {
            status: 200,
            headers: { "content-type": "application/json" },
          });
        }
        const { refreshQueries } = await import("@/lib/ai-events.server");
        const results = await refreshQueries(TOWN_QUERIES);
        return new Response(JSON.stringify({ ok: true, results }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      },
    },
  },
});
