import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Calendar,
  MapPin,
  Tag,
  Ticket,
  CalendarPlus,
  Share2,
  Flag,
  Facebook,
  Twitter,
  Mail,
  Link as LinkIcon,
  ExternalLink,
  Music,
  Utensils,
  ParkingCircle,
  ShieldCheck,
  ArrowRight,
  Loader2,
  Smartphone,
} from "lucide-react";
import { CategoryTag } from "@/components/category-tag";
import { getCachedEvent, getCachedEvents, type LiveEvent } from "@/lib/live-events";
import { whatsappLink } from "@/lib/whatsapp";
import { useServerFn } from "@tanstack/react-start";
import { MpesaPayCard, parsePriceKes } from "@/components/mpesa-pay-card";
import { getManagedEvent } from "@/lib/submissions.functions";
import { toLiveEvent } from "@/lib/live-events";

export const Route = createFileRoute("/events/$id")({
  head: () => ({
    meta: [
      { title: "Event details | Zuru" },
      {
        name: "description",
        content: "Full details for this Kenyan event: date, time, venue, price and ticket links.",
      },
      { property: "og:title", content: "Event details | Zuru" },
      {
        property: "og:description",
        content: "Date, time, venue and tickets for this event in Kenya.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EventDetail,
});

const HIGHLIGHTS = [
  {
    title: "Live Entertainment",
    description: "Music, DJs and performances on the night.",
    Icon: Music,
  },
  { title: "Food & Drinks", description: "Food and drinks available on site.", Icon: Utensils },
  {
    title: "Parking",
    description: "Check the venue for parking arrangements.",
    Icon: ParkingCircle,
  },
  {
    title: "Verified Source",
    description: "Details from a live public listing.",
    Icon: ShieldCheck,
  },
];

function EventDetail() {
  const { id } = Route.useParams();
  const [event, setEvent] = useState<LiveEvent | null>(null);
  const [related, setRelated] = useState<LiveEvent[]>([]);
  const [ready, setReady] = useState(false);
  const fetchManaged = useServerFn(getManagedEvent);

  useEffect(() => {
    let cancelled = false;
    setRelated(
      getCachedEvents()
        .filter((e) => e.id !== id)
        .slice(0, 3),
    );
    const cached = getCachedEvent(id);
    if (cached) {
      setEvent(cached);
      setReady(true);
      return;
    }
    // Opened directly (e.g. a shared link): admin-added events live in the database.
    const isPublishedEventId =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ||
      /^external:(mookh|ticketsasa):[a-z0-9_-]+$/i.test(id);
    if (!isPublishedEventId) {
      setEvent(null);
      setReady(true);
      return;
    }
    void fetchManaged({ data: { id } })
      .then((r) => !cancelled && setEvent(r.event ? toLiveEvent(r.event) : null))
      .catch(() => !cancelled && setEvent(null))
      .finally(() => !cancelled && setReady(true));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!ready) {
    return (
      <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-20 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading event…
      </div>
    );
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Event not found</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          This event isn't in the current listings. Head back and refresh to see what's on.
        </p>
        <Link
          to="/events"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
        >
          Browse live events <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const isFree = event.managed
    ? (event.priceKes ?? 0) === 0
    : /free/i.test(event.priceLabel ?? "") && parsePriceKes(event.priceLabel) === 0;
  const isImported = !!event.sourceLabel;
  const shareText = encodeURIComponent(`${event.title} | ${event.date} at ${event.location}`);
  const shareUrl = encodeURIComponent(event.sourceUrl || "");

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-8 md:py-10">
      <nav className="text-xs text-muted-foreground">
        <Link to="/" className="hover:text-foreground">
          Home
        </Link>
        <span className="mx-2">›</span>
        <Link to="/events" className="hover:text-foreground">
          Events
        </Link>
        <span className="mx-2">›</span>
        <span className="text-foreground">{event.title}</span>
      </nav>

      <div className="mt-5 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div>
          <img
            src={event.coverImage}
            alt={event.title}
            className="h-64 w-full rounded-2xl object-cover md:h-96"
          />

          <div className="mt-6">
            <CategoryTag category={event.categorySlug} label={event.categoryLabel} />
            <h1 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">{event.title}</h1>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-foreground/80">
              <span className="inline-flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" /> {event.date}
              </span>
              <span className="inline-flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" /> {event.location}
              </span>
              <span
                className={`inline-flex items-center gap-2 font-semibold ${isFree ? "text-[color:var(--free)]" : "text-primary"}`}
              >
                <Tag className="h-4 w-4" /> {event.priceLabel}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {isImported ? (
              <a
                href={event.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90"
              >
                <Ticket className="h-4 w-4" /> Tickets on {event.sourceLabel}
              </a>
            ) : !isFree ? (
              <a
                href="#pay"
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90"
              >
                <Smartphone className="h-4 w-4" /> Pay with M-Pesa
              </a>
            ) : (
              <a
                href={whatsappLink(
                  `Hi! I'd like to reserve a spot for "${event.title}" on ${event.date}.`,
                )}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90"
              >
                <Ticket className="h-4 w-4" /> Reserve free spot via WhatsApp
              </a>
            )}
            {event.sourceUrl && !isImported && (
              <a
                href={event.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-border px-5 py-3 text-sm font-medium hover:bg-accent"
              >
                <Ticket className="h-4 w-4 text-primary" /> Organizer page
              </a>
            )}
            <a
              href={`https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}&details=${encodeURIComponent(event.description ?? "")}&location=${encodeURIComponent(event.location ?? "")}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-border px-5 py-3 text-sm font-medium hover:bg-accent"
            >
              <CalendarPlus className="h-4 w-4 text-primary" /> Add to Calendar
            </a>
            <a
              href={`https://wa.me/?text=${shareText}%20${shareUrl}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-border px-5 py-3 text-sm font-medium hover:bg-accent"
            >
              <Share2 className="h-4 w-4 text-primary" /> Share on WhatsApp
            </a>
            <a
              href="/contact"
              className="inline-flex items-center gap-2 rounded-lg border border-border px-5 py-3 text-sm font-medium text-muted-foreground hover:bg-accent"
            >
              <Flag className="h-4 w-4" /> Report Event
            </a>
          </div>

          <section className="mt-10">
            <h2 className="text-xl font-bold">About This Event</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {event.description}
            </p>
            {event.sourceUrl && (
              <a
                href={event.sourceUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
              >
                View original listing <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </section>

          <section className="mt-10">
            <h2 className="text-xl font-bold">Event Highlights</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {HIGHLIGHTS.map(({ title, description, Icon }) => (
                <div key={title} className="flex gap-3 rounded-xl border border-border bg-card p-4">
                  <Icon className="mt-0.5 h-5 w-5 flex-none text-primary" />
                  <div>
                    <div className="text-sm font-semibold">{title}</div>
                    <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          {!isFree && !isImported && <MpesaPayCard event={event} />}

          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-base font-bold">Event Information</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <InfoRow label="Date & Time" value={event.date} />
              <InfoRow label="Location" value={event.location} />
              <InfoRow label="Category" value={event.categoryLabel} />
              <InfoRow label="Price" value={event.priceLabel} />
            </dl>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-base font-bold">Share This Event</h2>
            <div className="mt-3 flex gap-2">
              <ShareBtn
                href={`https://www.facebook.com/sharer/sharer.php?u=${shareUrl}`}
                Icon={Facebook}
                label="Facebook"
              />
              <ShareBtn
                href={`https://twitter.com/intent/tweet?text=${shareText}&url=${shareUrl}`}
                Icon={Twitter}
                label="X"
              />
              <ShareBtn href={`mailto:?subject=${shareText}`} Icon={Mail} label="Email" />
              <ShareBtn href={event.sourceUrl || "#"} Icon={LinkIcon} label="Link" />
            </div>
          </div>

          {!event.managed && (
            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="text-base font-bold">Source</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {event.sourceLabel
                  ? `Imported from a public ${event.sourceLabel} listing.`
                  : "Found on a public listing on the web."}
              </p>
              {event.sourceUrl && (
                <p className="mt-2 truncate text-xs text-primary">{event.sourceUrl}</p>
              )}
            </div>
          )}

          {related.length > 0 && (
            <div className="rounded-2xl border border-border bg-card p-5">
              <h2 className="text-base font-bold">You May Also Like</h2>
              <ul className="mt-3 divide-y divide-border">
                {related.map((r) => (
                  <li key={r.id}>
                    <Link to="/events/$id" params={{ id: r.id }} className="flex gap-3 py-3 group">
                      <img
                        src={r.coverImage}
                        alt={r.title}
                        className="h-14 w-16 flex-none rounded-md object-cover"
                      />
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold group-hover:text-primary">
                          {r.title}
                        </div>
                        <div className="mt-0.5 truncate text-xs text-muted-foreground">
                          {r.date}
                        </div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

function ShareBtn({ href, Icon, label }: { href: string; Icon: typeof Facebook; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={label}
      className="grid h-9 w-9 place-items-center rounded-md border border-border text-muted-foreground hover:border-primary hover:text-primary"
    >
      <Icon className="h-4 w-4" />
    </a>
  );
}
