import { Link } from "@tanstack/react-router";
import { Calendar, MapPin } from "lucide-react";
import { CategoryTag } from "./category-tag";
import type { LiveEvent } from "@/lib/live-events";

export function EventCard({ event }: { event: LiveEvent }) {
  const isFree = /free/i.test(event.priceLabel ?? "");
  return (
    <article className="group flex gap-3 rounded-xl border border-border bg-card p-3 transition-shadow hover:shadow-md md:gap-5 md:p-4">
      <Link
        to="/events/$id"
        params={{ id: event.id }}
        hash={event.managed && !event.id.startsWith("external:") && !isFree ? "pay" : undefined}
        className="flex-none"
      >
        <img
          src={event.coverImage}
          alt={event.title}
          loading="lazy"
          width={160}
          height={112}
          className="h-20 w-24 rounded-lg object-cover md:h-28 md:w-40"
        />
      </Link>
      <div className="flex flex-1 flex-col justify-center gap-1.5 min-w-0">
        <CategoryTag
          category={event.categorySlug}
          label={event.categoryLabel}
          className="w-fit"
          linked
        />
        <Link
          to="/events/$id"
          params={{ id: event.id }}
          hash={event.managed && !event.id.startsWith("external:") && !isFree ? "pay" : undefined}
        >
          <h3 className="line-clamp-2 text-base font-semibold text-foreground group-hover:text-primary md:text-lg">
            {event.title}
          </h3>
        </Link>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground md:text-sm">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5" /> {event.date}
          </span>
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <MapPin className="h-3.5 w-3.5" />
            <span className="truncate">{event.location}</span>
          </span>
        </div>
      </div>
      <div className="flex flex-none items-center">
        <span
          className={`max-w-[72px] break-words text-right text-xs font-bold md:text-sm ${isFree ? "text-[color:var(--free)]" : "text-primary"}`}
        >
          {event.priceLabel}
        </span>
      </div>
    </article>
  );
}
