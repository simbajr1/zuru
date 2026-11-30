import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Search, Sparkles, MapPin, Calendar, ExternalLink, Loader2 } from "lucide-react";
import { discoverEvents, type DiscoveredEvent } from "@/lib/ai-events.functions";

export const Route = createFileRoute("/discover")({
  head: () => ({
    meta: [
      { title: "Discover Live Events | Zuru" },
      {
        name: "description",
        content:
          "AI-powered live discovery of Kenyan events happening this weekend and beyond, pulled fresh from the web.",
      },
      { property: "og:title", content: "Discover Live Events | Zuru" },
      {
        property: "og:description",
        content: "Search the web live for upcoming events across Kenya.",
      },
    ],
  }),
  component: DiscoverPage,
});

const PRESETS = [
  "Events this Saturday in Nairobi",
  "Concerts this weekend in Kenya",
  "Food festivals in Nairobi this month",
  "Business conferences in Kenya",
  "Free events this weekend",
];

function DiscoverPage() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [events, setEvents] = useState<DiscoveredEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  async function runSearch(q: string) {
    if (!q.trim()) return;
    setLoading(true);
    setError(null);
    setSearched(true);
    try {
      const res = await discoverEvents({ data: { query: q.trim() } });
      setEvents(res.events);
      if (res.error) setError(res.error);
    } catch (e) {
      setError((e as Error).message);
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 md:px-8 md:py-14">
      <div className="mb-8 flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Discover Live Events</h1>
          <p className="text-sm text-muted-foreground">
            AI-powered search of the live web for events happening across Kenya.
          </p>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          runSearch(query);
        }}
        className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-sm md:flex-row"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. events this Saturday in Nairobi"
            className="h-11 w-full rounded-lg border border-border bg-background pl-10 pr-3 text-sm outline-none focus:border-primary"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {loading ? "Searching..." : "Discover"}
        </button>
      </form>

      <div className="mt-4 flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => {
              setQuery(p);
              runSearch(p);
            }}
            className="rounded-full border border-border bg-background px-3 py-1.5 text-xs text-foreground/80 hover:border-primary hover:text-primary"
          >
            {p}
          </button>
        ))}
      </div>

      {error && (
        <div className="mt-6 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {loading && (
        <div className="mt-8 space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg border border-border bg-muted/40" />
          ))}
        </div>
      )}

      {!loading && searched && events.length === 0 && !error && (
        <div className="mt-10 rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          No events found for that query. Try another search.
        </div>
      )}

      {!loading && events.length > 0 && (
        <div className="mt-8 space-y-4">
          <p className="text-sm text-muted-foreground">
            Found <span className="font-semibold text-foreground">{events.length}</span> live event
            {events.length === 1 ? "" : "s"}.
          </p>
          {events.map((ev, i) => (
            <article
              key={i}
              className="rounded-xl border border-border bg-card p-5 shadow-sm transition hover:border-primary/40"
            >
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium capitalize text-primary">
                  {ev.category}
                </span>
                <span className="text-xs font-medium text-muted-foreground">{ev.priceLabel}</span>
              </div>
              <h3 className="text-lg font-semibold">{ev.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{ev.description}</p>
              <div className="mt-3 flex flex-wrap gap-4 text-sm text-foreground/80">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-primary" /> {ev.date}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-primary" /> {ev.location}
                </span>
              </div>
              {ev.sourceUrl && (
                <a
                  href={ev.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                >
                  View source <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </article>
          ))}
        </div>
      )}

      {!searched && !loading && (
        <div className="mt-10 rounded-xl border border-dashed border-border p-10 text-center">
          <Sparkles className="mx-auto mb-3 h-8 w-8 text-primary" />
          <h2 className="text-lg font-semibold">Ask the web anything</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">
            Try one of the suggestions above or type your own query, and we'll find the
            freshest event listings for you.
          </p>
        </div>
      )}
    </div>
  );
}
