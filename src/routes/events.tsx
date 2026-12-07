import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  ChevronDown,
  Loader2,
  Sparkles,
  RefreshCw,
  Info,
  MapPin,
  Calendar,
  ExternalLink,
} from "lucide-react";
import { CATEGORIES, type CategorySlug } from "@/lib/events-data";
import { EventCard } from "@/components/event-card";
import { useLiveEvents, DEFAULT_QUERY, toLiveEvent, indexEvents } from "@/lib/live-events";
import { useAutoLocation, cityQuery } from "@/lib/geo";
import { listApprovedEvents } from "@/lib/submissions.functions";
import { discoverEvents, type DiscoveredEvent } from "@/lib/ai-events.functions";

export const Route = createFileRoute("/events")({
  validateSearch: (search: Record<string, unknown>): { q?: string; category?: CategorySlug } => {
    const out: { q?: string; category?: CategorySlug } = {};
    if (typeof search.q === "string" && search.q.trim()) out.q = search.q.trim();
    if (typeof search.category === "string" && CATEGORIES.some((c) => c.slug === search.category)) {
      out.category = search.category as CategorySlug;
    }
    return out;
  },

  head: () => ({
    meta: [
      { title: "All Events & Parties in Kenya | Zuru" },
      {
        name: "description",
        content:
          "Parties, beach parties, club nights, concerts and events across Kenya, updated live.",
      },
      { property: "og:title", content: "All Events & Parties in Kenya | Zuru" },
      {
        property: "og:description",
        content: "Beach parties, club nights, concerts and events across Kenya, updated live.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EventsPage,
});


type SortKey = "date-asc" | "date-desc" | "price-asc" | "price-desc";
const PAGE_SIZE = 5;

function priceValue(label: string) {
  const n = parseInt((label ?? "").replace(/[^\d]/g, ""), 10);
  return Number.isFinite(n) ? n : 0;
}
function priceBucket(label: string): "free" | "low" | "mid" | "high" {
  if (/free/i.test(label ?? "")) return "free";
  const v = priceValue(label);
  if (v <= 500) return "low";
  if (v <= 1000) return "mid";
  return "high";
}
function parseEventDate(s: string): number {
  const t = Date.parse(s);
  return Number.isFinite(t) ? t : 0;
}

function EventsPage() {
  const { q, category } = Route.useSearch();
  const { events, loading, refreshing, error, search, refresh } = useLiveEvents(
    q ?? DEFAULT_QUERY,
  );

  // Community events approved by our team, shown alongside the live results.
  const fetchApproved = useServerFn(listApprovedEvents);
  const { data: approved } = useQuery({
    queryKey: ["approved-events"],
    queryFn: async () => (await fetchApproved()).events.map(toLiveEvent),
    staleTime: 60_000,
  });
  useEffect(() => {
    if (approved?.length) indexEvents(approved);
  }, [approved]);

  const allEvents = useMemo(() => {
    const seen = new Set<string>();
    return [...(approved ?? []), ...events].filter((e) => {
      if (seen.has(e.id)) return false;
      seen.add(e.id);
      return true;
    });
  }, [approved, events]);


  const [crawlQuery, setCrawlQuery] = useState(q ?? "");
  const [keyword, setKeyword] = useState("");
  const [venue, setVenue] = useState("");
  const [cats, setCats] = useState<Set<CategorySlug>>(() => (category ? new Set([category]) : new Set()));
  const [prices, setPrices] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<SortKey>("date-asc");
  const [sortOpen, setSortOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [discoveryQuery, setDiscoveryQuery] = useState("");
  const [discoveredEvents, setDiscoveredEvents] = useState<DiscoveredEvent[]>([]);
  const [discoveryLoading, setDiscoveryLoading] = useState(false);
  const [discoveryError, setDiscoveryError] = useState<string | null>(null);
  const [discoverySearched, setDiscoverySearched] = useState(false);

  const discoveryPresets = [
    "Events this Saturday in Nairobi",
    "Concerts this weekend in Kenya",
    "Food festivals in Nairobi this month",
    "Business conferences in Kenya",
    "Free events this weekend",
  ];

  async function runDiscovery(query: string) {
    const trimmedQuery = query.trim();
    if (!trimmedQuery) return;
    setDiscoveryLoading(true);
    setDiscoveryError(null);
    setDiscoverySearched(true);
    try {
      const result = await discoverEvents({ data: { query: trimmedQuery } });
      setDiscoveredEvents(result.events);
      if (result.error) setDiscoveryError(result.error);
    } catch (error) {
      setDiscoveryError(
        error instanceof Error ? error.message : "Event discovery is temporarily unavailable.",
      );
      setDiscoveredEvents([]);
    } finally {
      setDiscoveryLoading(false);
    }
  }

  // Filters react instantly - reset to the first page whenever they change.
  useEffect(() => {
    setPage(1);
  }, [keyword, venue, cats, prices, sort]);

  useEffect(() => {
    if (category) setCats(new Set([category]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  useEffect(() => {
    if (q) {
      setCrawlQuery(q);
      search(q);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  // Follow the visitor's town (auto-detected or chosen in the header).
  const { city } = useAutoLocation();
  useEffect(() => {
    if (!q && city) search(cityQuery(city));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, q]);


  const toggle = <T,>(set: Set<T>, v: T, next: (s: Set<T>) => void) => {
    const n = new Set(set);
    if (n.has(v)) n.delete(v);
    else n.add(v);
    next(n);
  };

  const filtered = useMemo(() => {
    const k = keyword.trim().toLowerCase();
    const v = venue.trim().toLowerCase();
    let out = allEvents.filter((e) => {
      if (k) {
        const hay = `${e.title} ${e.description} ${e.location} ${e.categoryLabel}`.toLowerCase();
        if (!hay.includes(k)) return false;
      }
      if (cats.size && !cats.has(e.categorySlug)) return false;
      if (v && !(e.location ?? "").toLowerCase().includes(v)) return false;
      if (prices.size && !prices.has(priceBucket(e.priceLabel))) return false;
      return true;
    });
    out = [...out].sort((a, b) => {
      if (sort === "date-asc") return parseEventDate(a.date) - parseEventDate(b.date);
      if (sort === "date-desc") return parseEventDate(b.date) - parseEventDate(a.date);
      if (sort === "price-asc") return priceValue(a.priceLabel) - priceValue(b.priceLabel);
      return priceValue(b.priceLabel) - priceValue(a.priceLabel);
    });
    return out;
  }, [allEvents, keyword, cats, venue, prices, sort]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const resetFilters = () => {
    setKeyword("");
    setVenue("");
    setCats(new Set());
    setPrices(new Set());
    setPage(1);
  };

  const priceOptions = [
    { key: "free", label: "Free" },
    { key: "low", label: "KSh 1 – 500" },
    { key: "mid", label: "KSh 501 – 1,000" },
    { key: "high", label: "KSh 1,001+" },
  ];
  const sortLabels: Record<SortKey, string> = {
    "date-asc": "Date: Soonest",
    "date-desc": "Date: Latest",
    "price-asc": "Price: Low to High",
    "price-desc": "Price: High to Low",
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-8 md:py-10">
      <nav className="text-xs text-muted-foreground">
        <Link to="/" className="hover:text-foreground">Home</Link>
        <span className="mx-2">›</span>
        <span className="text-foreground">Events</span>
      </nav>

      <div className="mt-4 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <Sparkles className="h-3.5 w-3.5" /> Updated live
          </div>
          <h1 className="mt-3 text-4xl font-bold tracking-tight md:text-5xl">All Events</h1>
          <p className="mt-2 max-w-lg text-sm text-muted-foreground">
            Parties, beach parties, club nights, concerts and everything else happening across
            Kenya, plus events sent in by organisers.
          </p>
          {refreshing && (
            <p className="mt-2 text-xs text-muted-foreground">Checking for new events…</p>
          )}
        </div>

        <div className="flex flex-wrap gap-3 lg:mt-1">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              search(crawlQuery.trim() || DEFAULT_QUERY);
            }}
            className="relative"
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={crawlQuery}
              onChange={(e) => setCrawlQuery(e.target.value)}
              placeholder="Search events (e.g. beach party Diani, Dala Seven Kisumu)"
              className="w-full rounded-lg border border-border bg-background py-2.5 pl-10 pr-3 text-sm outline-none focus:border-primary lg:w-80"
            />
          </form>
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
          <div className="relative">
            <button
              type="button"
              onClick={() => setSortOpen((v) => !v)}
              className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-accent"
            >
              {sortLabels[sort]} <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </button>
            {sortOpen && (
              <div className="absolute right-0 z-20 mt-1 w-52 rounded-md border border-border bg-popover p-1 shadow-md">
                {(Object.keys(sortLabels) as SortKey[]).map((k) => (
                  <button
                    key={k}
                    onClick={() => { setSort(k); setSortOpen(false); }}
                    className={`block w-full rounded px-3 py-2 text-left text-sm hover:bg-accent ${sort === k ? "text-primary font-semibold" : ""}`}
                  >
                    {sortLabels[k]}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <section className="mt-8 rounded-2xl border border-border bg-card p-5 md:p-6">
        <div className="mb-4 flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold">Discover more events on the web</h2>
            <p className="text-sm text-muted-foreground">
              Search for events beyond the listings below, using your own query.
            </p>
          </div>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            runDiscovery(discoveryQuery);
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={discoveryQuery}
              onChange={(event) => setDiscoveryQuery(event.target.value)}
              placeholder="e.g. events this Saturday in Nairobi"
              className="h-11 w-full rounded-lg border border-border bg-background pl-10 pr-3 text-sm outline-none focus:border-primary"
            />
          </div>
          <button
            type="submit"
            disabled={discoveryLoading}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground disabled:opacity-60"
          >
            {discoveryLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {discoveryLoading ? "Searching..." : "Discover"}
          </button>
        </form>
        <div className="mt-3 flex flex-wrap gap-2">
          {discoveryPresets.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => {
                setDiscoveryQuery(preset);
                runDiscovery(preset);
              }}
              className="rounded-full border border-border bg-background px-3 py-1.5 text-xs text-foreground/80 hover:border-primary hover:text-primary"
            >
              {preset}
            </button>
          ))}
        </div>
        {discoveryError && (
          <div className="mt-5 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
            {discoveryError}
          </div>
        )}
        {discoveryLoading && (
          <div className="mt-6 space-y-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-24 animate-pulse rounded-lg border border-border bg-muted/40"
              />
            ))}
          </div>
        )}
        {!discoveryLoading && discoverySearched && discoveredEvents.length === 0 && !discoveryError && (
          <div className="mt-6 rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            No events found for that query. Try another search.
          </div>
        )}
        {!discoveryLoading && discoveredEvents.length > 0 && (
          <div className="mt-6 space-y-4">
            <p className="text-sm text-muted-foreground">
              Found <span className="font-semibold text-foreground">{discoveredEvents.length}</span>{" "}
              live event{discoveredEvents.length === 1 ? "" : "s"}.
            </p>
            {discoveredEvents.map((event, index) => (
              <article
                key={`${event.title}-${index}`}
                className="rounded-xl border border-border bg-background p-5 transition hover:border-primary/40"
              >
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium capitalize text-primary">
                    {event.category}
                  </span>
                  <span className="text-xs font-medium text-muted-foreground">
                    {event.priceLabel}
                  </span>
                </div>
                <h3 className="text-lg font-semibold">{event.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{event.description}</p>
                <div className="mt-3 flex flex-wrap gap-4 text-sm text-foreground/80">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-primary" /> {event.date}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-primary" /> {event.location}
                  </span>
                </div>
                {event.sourceUrl && (
                  <a
                    href={event.sourceUrl}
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
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold">Filters</h2>
            <button onClick={resetFilters} className="text-xs font-semibold text-primary hover:underline">Reset</button>
          </div>

          <FilterBlock label="Keyword">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Filter results..."
                className="w-full rounded-md border border-border bg-background py-2 pl-9 pr-3 text-sm outline-none focus:border-primary"
              />
            </div>
          </FilterBlock>

          <FilterBlock label="Categories">
            <ul className="space-y-2">
              {CATEGORIES.map((c) => (
                <li key={c.slug}>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={cats.has(c.slug)}
                      onChange={() => toggle(cats, c.slug, setCats)}
                      className="h-4 w-4 accent-[color:var(--primary)]"
                    />
                    {c.label}
                  </label>
                </li>
              ))}
            </ul>
          </FilterBlock>

          <FilterBlock label="Venue / Location">
            <input
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Any location"
              className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </FilterBlock>

          <FilterBlock label="Price">
            <ul className="space-y-2 text-sm">
              {priceOptions.map((p) => (
                <li key={p.key}>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={prices.has(p.key)}
                      onChange={() => toggle(prices, p.key, setPrices)}
                      className="h-4 w-4 accent-[color:var(--primary)]"
                    />
                    {p.label}
                  </label>
                </li>
              ))}
            </ul>
          </FilterBlock>

          <p className="mt-4 text-xs text-muted-foreground">
            Filters apply instantly as you type or tick.
          </p>
        </aside>

        <section>
          {error && (
            <div className="mb-4 flex items-start gap-3 rounded-lg border border-border bg-muted/40 p-4 text-sm text-foreground">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-28 animate-pulse rounded-xl border border-border bg-muted/40" />
              ))}
            </div>
          ) : (
            <>
              <p className="mb-4 text-xs text-muted-foreground">
                {filtered.length === 0
                  ? "No live events match your filters yet. Try refreshing or a different topic."
                  : `Showing ${(currentPage - 1) * PAGE_SIZE + 1} – ${Math.min(currentPage * PAGE_SIZE, filtered.length)} of ${filtered.length} live events`}
              </p>

              <div className="flex flex-col gap-4">
                {pageItems.map((ev) => (
                  <EventCard key={ev.id} event={ev} />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="rounded-md border border-border px-3 py-2 text-sm disabled:opacity-40"
                  >
                    Previous
                  </button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                    <button
                      key={n}
                      onClick={() => setPage(n)}
                      className={`h-9 w-9 rounded-md border text-sm ${
                        n === currentPage
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border hover:bg-accent"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                  <button
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="rounded-md border border-border px-3 py-2 text-sm disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function FilterBlock({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">{label}</h3>
      {children}
    </div>
  );
}
