import { createFileRoute } from "@tanstack/react-router";
import { Loader2, RefreshCw, Sparkles } from "lucide-react";
import { EventCard } from "@/components/event-card";
import { useLiveEvents, toLiveEvent, type LiveEvent } from "@/lib/live-events";
import { listApprovedEvents } from "@/lib/submissions.functions";

export const Route = createFileRoute("/weekend")({
  loader: async (): Promise<{ approved: LiveEvent[] }> => {
    try {
      const { events } = await listApprovedEvents();
      return { approved: events.map(toLiveEvent) };
    } catch {
      return { approved: [] };
    }
  },
  head: () => ({
    meta: [
      { title: "This Weekend in Kenya | Parties & Events | Zuru" },
      {
        name: "description",
        content:
          "Parties, beach parties, club nights, concerts and events happening across Kenya this weekend.",
      },
      { property: "og:title", content: "This Weekend in Kenya | Parties & Events" },
      {
        property: "og:description",
        content: "Beach parties, club nights, concerts and more happening in Kenya this weekend.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: WeekendPage,
});

function WeekendPage() {
  const { approved } = Route.useLoaderData();
  const { events, loading, refreshing, error, refresh } = useLiveEvents(
    "parties, beach parties, pool parties, club nights, concerts and events happening this weekend in Kenya",
    { seed: approved },
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 md:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <Sparkles className="h-3.5 w-3.5" /> Updated daily
          </div>
          <h1 className="mt-3 text-4xl font-bold tracking-tight md:text-5xl">This Weekend</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Parties, beach parties, club nights and everything else from Friday through Sunday.
          </p>
        </div>
        <button
          onClick={refresh}
          disabled={loading || refreshing}
          className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-accent disabled:opacity-60"
        >
          {loading || refreshing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4 text-primary" />
          )}
          Refresh
        </button>
      </div>

      {error && (
        <div className="mt-6 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="mt-8 flex flex-col gap-4">
        {loading
          ? [1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-xl border border-border bg-muted/40"
              />
            ))
          : events.map((e) => <EventCard key={e.id} event={e} />)}
        {!loading && events.length === 0 && (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            No upcoming events are listed yet. Sources sync daily, and organizers can submit events
            directly.
          </p>
        )}
      </div>
    </div>
  );
}
