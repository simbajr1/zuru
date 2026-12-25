import { Link } from "@tanstack/react-router";
import { CategoryTag } from "./category-tag";
import type { LiveEvent } from "@/lib/live-events";

/** Pulls a "3" / "OCT" style day+month badge out of a formatted date string
 *  like "Sat, 3 Oct 2026 · 7:00 PM". Falls back gracefully if it can't parse. */
function dateBadge(dateLabel: string): { day: string; month: string } {
  const match = dateLabel.match(/(\d{1,2})\s+([A-Za-z]{3,})/);
  if (match) return { day: match[1]!, month: match[2]!.slice(0, 3).toUpperCase() };
  const parsed = new Date(dateLabel);
  if (!Number.isNaN(parsed.getTime())) {
    return {
      day: String(parsed.getDate()),
      month: parsed.toLocaleDateString("en-GB", { month: "short" }).toUpperCase(),
    };
  }
  return { day: "•", month: "" };
}

export function EventPosterCard({ event }: { event: LiveEvent }) {
  const { day, month } = dateBadge(event.date);
  const isFree = /free/i.test(event.priceLabel ?? "");

  return (
    <Link
      to="/events/$id"
      params={{ id: event.id }}
      hash={event.managed && !event.id.startsWith("external:") && !isFree ? "pay" : undefined}
      className="group block w-[220px] flex-none sm:w-[240px]"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-muted">
        <img
          src={event.coverImage}
          alt={event.title}
          loading="lazy"
          width={240}
          height={320}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

        {/* date badge */}
        <div className="absolute left-3 top-3 grid w-11 place-items-center rounded-md bg-background/95 py-1 text-center leading-none shadow">
          <span className="text-sm font-extrabold text-foreground">{day}</span>
          <span className="text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
            {month}
          </span>
        </div>

        <div className="absolute right-3 top-3">
          <CategoryTag category={event.categorySlug} label={event.categoryLabel} />
        </div>

        <div className="absolute inset-x-0 bottom-0 p-3">
          <h3 className="line-clamp-2 text-sm font-bold leading-tight text-white">{event.title}</h3>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="truncate text-xs text-white/75">{event.location}</span>
            <span
              className={`flex-none text-xs font-bold ${isFree ? "text-[color:var(--free)]" : "text-white"}`}
            >
              {event.priceLabel}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
