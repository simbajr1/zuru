import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, Megaphone, ArrowRight } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useLiveEvents, toLiveEvent, type LiveEvent } from "@/lib/live-events";
import { listApprovedEvents } from "@/lib/submissions.functions";
import { AutoCarousel } from "@/components/auto-carousel";
import { EventPosterCard } from "@/components/event-poster-card";

export const Route = createFileRoute("/")({
  // Runs on the server during SSR (and again on client navigation): loads the
  // published event listings so the homepage has real events to paint on the
  // first render instead of waiting for a client-side request.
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
      { title: "Zuru | Discover events happening in Kenya" },
      {
        name: "description",
        content:
          "Find concerts, workshops, festivals, sports and more happening near you in Kenya.",
      },
      { property: "og:title", content: "Zuru | Discover events happening in Kenya" },
      {
        property: "og:description",
        content: "Discover, filter and share events happening near you across Kenya.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const navigate = useNavigate();
  const { approved } = Route.useLoaderData();
  const [heroQuery, setHeroQuery] = useState("");

  const { events, loading } = useLiveEvents(
    "parties, beach parties, club nights, concerts and events happening this weekend in Kenya",
    { seed: approved },
  );
  const topPicks = events.slice(0, 12);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-8 md:py-14">
      {/* HERO */}
      <section className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl md:text-6xl">
          Find your next{" "}
          <span className="relative inline-block whitespace-nowrap">
            <span className="absolute inset-x-0 bottom-1 h-[0.45em] -rotate-1 rounded bg-[#fdf08a]" />
            <span className="relative">favourite</span>
          </span>{" "}
          night <br className="hidden sm:block" />
          <span className="relative inline-block whitespace-nowrap">
            <span className="absolute inset-x-0 bottom-1 h-[0.45em] rotate-1 rounded bg-[#e4d3fb]" />
            <span className="relative">out</span>
          </span>{" "}
          in{" "}
          <span className="relative inline-block whitespace-nowrap">
            <span className="absolute inset-x-0 bottom-1 h-[0.45em] -rotate-1 rounded bg-[#bdeecb]" />
            <span className="relative">Kenya</span>
          </span>
        </h1>
        <p className="mx-auto mt-5 max-w-md text-base text-muted-foreground">
          Find concerts, festivals, workshops and more near you.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            const q = heroQuery.trim();
            navigate({ to: "/events", search: q ? { q } : {} });
          }}
          className="mx-auto mt-6 flex w-full max-w-xl flex-wrap gap-2 sm:flex-nowrap"
        >
          <div className="relative min-w-0 flex-1 basis-full sm:basis-auto">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={heroQuery}
              onChange={(e) => setHeroQuery(e.target.value)}
              placeholder="Search events, venues or categories"
              className="w-full min-w-0 rounded-full border border-border bg-background py-3.5 pl-11 pr-3 text-sm outline-none focus:border-primary"
            />
          </div>
          <button className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground hover:opacity-90 max-sm:w-full">
            <Search className="h-4 w-4" /> Search
          </button>
        </form>
      </section>

      {/* TOP PICKS - auto-scrolling poster carousel */}
      <section className="mt-14">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Upcoming events</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {loading ? "Loading events…" : "From event sources and local organizers across Kenya"}
            </p>
          </div>
          <Link
            to="/events"
            className="hidden items-center gap-1 text-sm font-semibold text-primary sm:inline-flex"
          >
            View All Events <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {topPicks.length === 0 ? (
          <div className="flex gap-4 overflow-hidden">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="aspect-[3/4] w-[220px] flex-none animate-pulse rounded-xl bg-muted/60 sm:w-[240px]"
              />
            ))}
          </div>
        ) : (
          <AutoCarousel>
            {topPicks.map((e) => (
              <EventPosterCard key={e.id} event={e} />
            ))}
          </AutoCarousel>
        )}

        <Link
          to="/events"
          className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-primary sm:hidden"
        >
          View All Events <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      {/* Promote CTA */}
      <section className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl bg-primary p-6 text-primary-foreground md:flex-row md:items-center md:p-8">
        <div className="flex items-start gap-4">
          <Megaphone className="mt-1 h-8 w-8 flex-none" />
          <div>
            <h3 className="text-xl font-bold">Want to promote your event?</h3>
            <p className="mt-1 text-sm opacity-90">
              Reach thousands of people by listing your event on Zuru.
            </p>
          </div>
        </div>
        <Link
          to="/submit"
          className="inline-flex items-center gap-2 rounded-lg bg-background px-5 py-3 text-sm font-semibold text-primary hover:opacity-95"
        >
          Submit Your Event <ArrowRight className="h-4 w-4" />
        </Link>
      </section>
    </div>
  );
}
