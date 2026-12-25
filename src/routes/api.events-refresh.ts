// Daily scheduler endpoint for the free public event feeds. Protect it with
// CRON_SECRET so only the configured scheduler and admins can trigger imports.
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/events-refresh")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const cronSecret = process.env["CRON_SECRET"];
        if (!cronSecret) {
          return new Response("Cron endpoint is not configured.", { status: 503 });
        }
        const url = new URL(request.url);
        const provided =
          request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
          url.searchParams.get("secret");
        if (provided !== cronSecret) {
          return new Response("Unauthorized", { status: 401 });
        }
        const { readSiteSettings } = await import("@/lib/site-settings.server");
        if (!(await readSiteSettings({ fresh: true })).live_crawl_enabled) {
          return new Response(
            JSON.stringify({ ok: true, skipped: "event source sync is switched off" }),
            {
              status: 200,
              headers: { "content-type": "application/json" },
            },
          );
        }
        const { refreshExternalEvents } = await import("@/lib/external-events.server");
        const results = await refreshExternalEvents();
        const ok = results.every((result) => !result.error);
        return new Response(JSON.stringify({ ok, results }), {
          status: ok ? 200 : 502,
          headers: { "content-type": "application/json" },
        });
      },
    },
  },
});
