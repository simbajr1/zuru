import { Link } from "@tanstack/react-router";
import type { CategorySlug } from "@/lib/events-data";

const styles: Record<CategorySlug, string> = {
  music: "bg-tag-music text-tag-music-fg",
  food: "bg-tag-food text-tag-food-fg",
  sports: "bg-tag-sports text-tag-sports-fg",
  arts: "bg-tag-arts text-tag-arts-fg",
  business: "bg-tag-business text-tag-business-fg",
  nightlife: "bg-tag-nightlife text-tag-nightlife-fg",
  family: "bg-tag-family text-tag-family-fg",
  faith: "bg-tag-faith text-tag-faith-fg",
};

export function CategoryTag({
  category,
  label,
  className = "",
  linked = false,
}: {
  category: CategorySlug;
  label: string;
  className?: string;
  /** When true, the tag links to /events filtered by this category (used on cards/detail pages). */
  linked?: boolean;
}) {
  const classes = `inline-flex items-center rounded-md px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${styles[category]} ${className}`;
  if (linked) {
    return (
      <Link
        to="/events"
        search={{ category }}
        onClick={(e) => e.stopPropagation()}
        className={`${classes} transition hover:opacity-80`}
      >
        {label}
      </Link>
    );
  }
  return <span className={classes}>{label}</span>;
}
