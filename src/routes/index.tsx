import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Search,
  Music,
  Utensils,
  Briefcase,
  Activity,
  Palette,
  Users,
  Church,
  Martini,
  MoreHorizontal,
  Megaphone,
  MapPin,
  Calendar,
  Share2,
  Mail,
  ArrowRight,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useLiveEvents, toLiveEvent, type LiveEvent } from "@/lib/live-events";
import { listApprovedEvents } from "@/lib/submissions.functions";
import { useContactEmail } from "@/lib/site-settings-context";
import { AutoCarousel } from "@/components/auto-carousel";
import { EventPosterCard } from "@/components/event-poster-card";
import aboutHero from "@/assets/about-hero.jpg";

export const Route = createFileRoute("/")({
  // Runs on the server during SSR (and again on client navigation): loads the
  // approved event submissions so the homepage has real events to paint on
  // the very first render, instead of waiting on the client-side AI crawl.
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

const CATS = [
  { slug: "music", label: "Music", Icon: Music },
  { slug: "food", label: "Food & Drink", Icon: Utensils },
  { slug: "business", label: "Business", Icon: Briefcase },
  { slug: "sports", label: "Sports", Icon: Activity },
  { slug: "arts", label: "Arts & Culture", Icon: Palette },
  { slug: "family", label: "Family", Icon: Users },
  { slug: "faith", label: "Faith", Icon: Church },
  { slug: "nightlife", label: "Nightlife", Icon: Martini },
  { slug: "more", label: "More", Icon: MoreHorizontal },
] as const;

const PILLS: { slug: "all" | (typeof CATS)[number]["slug"]; label: string }[] = [
  { slug: "all", label: "All" },
  { slug: "arts", label: "Arts & Culture" },
  { slug: "family", label: "Community & Social" },
  { slug: "business", label: "Business" },
  { slug: "food", label: "Food & Lifestyle" },
  { slug: "music", label: "Live Music" },
  { slug: "nightlife", label: "Nightlife" },
  { slug: "sports", label: "Sports" },
];

function HomePage() {
  const contactEmail = useContactEmail();
  const navigate = useNavigate();
  const { approved } = Route.useLoaderData();
  const [heroQuery, setHeroQuery] = useState("");
  const [activePill, setActivePill] = useState<(typeof PILLS)[number]["slug"]>("all");

  // Seeded with approved submissions so there's always something real on
  // screen the instant the page paints; the live AI crawl (once
  // FIRECRAWL_API_KEY / GEMINI_API_KEY are set) quietly tops this up.
  const { events, loading } = useLiveEvents(
    "parties, beach parties, club nights, concerts and events happening this weekend in Kenya",
    { seed: approved },
  );

  const topPicks = useMemo(() => {
    const filtered = activePill === "all" ? events : events.filter((e) => e.categorySlug === activePill);
    return filtered.slice(0, 12);
  }, [events, activePill]);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of events) map.set(e.categorySlug, (map.get(e.categorySlug) ?? 0) + 1);
    return map;
  }, [events]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-8 md:py-14">
      {/* HERO */}
      <section className="mx-auto max-w-3xl text-center">
        <span className="mx-auto w-fit rounded-md bg-accent px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-accent-foreground">
          Discover · Experience · Connect
        </span>
        <h1 className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl md:text-6xl">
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
          Concerts, parties, festivals, faith gatherings and more - crawled live from across the web.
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
              placeholder='Search or discover — try "Arts & Culture"'
              className="w-full min-w-0 rounded-full border border-border bg-background py-3.5 pl-11 pr-3 text-sm outline-none focus:border-primary"
            />
          </div>
          <button className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground hover:opacity-90 max-sm:w-full">
            <Search className="h-4 w-4" /> Search
          </button>
        </form>

        {/* category pill filter row */}
        <div className="mt-6 -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0">
          {PILLS.map((p) => {
            const active = activePill === p.slug;
            const count = p.slug === "all" ? events.length : counts.get(p.slug) ?? 0;
            return (
              <button
                key={p.slug}
                type="button"
                onClick={() => setActivePill(p.slug)}
                className={`inline-flex flex-none items-center gap-1.5 whitespace-nowrap rounded-full border px-4 py-2 text-sm font-medium transition ${
                  active
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-background text-foreground hover:border-primary hover:text-primary"
                }`}
              >
                {p.label}
                {count > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${
                      active ? "bg-background/20" : "bg-muted"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* TOP PICKS - auto-scrolling poster carousel */}
      <section className="mt-14">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">Top picks from our staff</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {loading ? "Loading live events…" : "Updated live from across Kenya"}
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

      {/* CATEGORIES */}
      <section className="mt-16">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl font-bold">Browse By Categories</h2>
          <Link
            to="/categories"
            className="inline-flex items-center gap-1 text-sm font-semibold text-primary"
          >
            View All Categories <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-3 md:grid-cols-5 lg:grid-cols-9">
          {CATS.map(({ slug, label, Icon }) => (
            <Link
              to={slug === "more" ? "/categories" : "/events"}
              search={slug === "more" ? undefined : { category: slug }}
              key={slug}
              className="flex flex-col items-center gap-2 rounded-xl border border-border bg-card px-3 py-5 text-center transition hover:border-primary hover:shadow-sm"
            >
              <Icon className="h-6 w-6 text-primary" />
              <span className="text-xs font-medium">{label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Value props */}
      <section className="mt-10 rounded-2xl bg-accent/60 p-6 md:p-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
          <ValueProp
            Icon={Search}
            title="Find Events Easily"
            body="Search and filter events that match your interests."
          />
          <ValueProp
            Icon={MapPin}
            title="Near You"
            body="Discover events happening around your location."
          />
          <ValueProp
            Icon={Calendar}
            title="Plan Ahead"
            body="Explore events this weekend or any day you want."
          />
          <ValueProp
            Icon={Share2}
            title="Share & Connect"
            body="Share events with friends and never miss out."
          />
        </div>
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

      {/* About */}
      <section className="mt-16 grid gap-8 md:grid-cols-2 md:gap-12">
        <div>
          <h2 className="text-2xl font-bold">About Us</h2>
          <p className="mt-4 text-muted-foreground">
            Zuru is Kenya's home for discovering things to do. From live music and food
            festivals to sports, faith gatherings and business meetups - we help you find
            what's happening near you, fast.
          </p>
          <p className="mt-3 text-muted-foreground">
            Our mission is simple: make it effortless to discover, share and attend the
            events that make life in Kenya vibrant.
          </p>
          <Link
            to="/about"
            className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-primary"
          >
            Learn More About Us <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <img
          src={aboutHero}
          alt="Friends enjoying an event"
          loading="lazy"
          width={1024}
          height={1024}
          className="aspect-[4/3] w-full rounded-2xl object-cover"
        />
      </section>

      {/* Contact */}
      <section className="mt-16 rounded-2xl border border-border bg-card p-6 md:p-8">
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold">Contact Us</h2>
            <p className="mt-3 text-sm text-muted-foreground">
              We'd love to hear from you. Reach out to us for any inquiries or support.
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              <li className="inline-flex items-center gap-3">
                <Mail className="h-4 w-4 text-primary" /> {contactEmail}
              </li>
              <li className="inline-flex items-center gap-3">
                <MapPin className="h-4 w-4 text-primary" /> Nairobi, Kenya
              </li>
            </ul>
          </div>
          <form
            onSubmit={(e) => e.preventDefault()}
            className="grid grid-cols-1 gap-3 md:grid-cols-2"
          >
            <input
              placeholder="Your Name"
              className="rounded-md border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
            />
            <input
              placeholder="Email Address"
              className="rounded-md border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
            />
            <input
              placeholder="Subject"
              className="rounded-md border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary md:col-span-2"
            />
            <textarea
              placeholder="Your Message"
              rows={4}
              className="rounded-md border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary md:col-span-2"
            />
            <button className="w-fit rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 md:col-span-2">
              Send Message
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}

function ValueProp({
  Icon,
  title,
  body,
}: {
  Icon: typeof Search;
  title: string;
  body: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="grid h-10 w-10 flex-none place-items-center rounded-lg bg-background text-primary">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <div className="text-sm font-semibold">{title}</div>
        <div className="text-xs text-muted-foreground">{body}</div>
      </div>
    </div>
  );
}
