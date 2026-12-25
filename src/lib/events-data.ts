export type CategorySlug =
  "music" | "food" | "business" | "sports" | "arts" | "family" | "faith" | "nightlife";

export interface Category {
  slug: CategorySlug;
  label: string;
  icon: string;
  description: string;
}

export const CATEGORIES: Category[] = [
  {
    slug: "nightlife",
    label: "Parties & Nightlife",
    icon: "martini",
    description: "Bars, clubs and rooftop parties.",
  },
  {
    slug: "music",
    label: "Music",
    icon: "music",
    description: "Concerts, DJs, gigs and live sets.",
  },
  {
    slug: "food",
    label: "Food & Drink",
    icon: "utensils",
    description: "Food festivals, tastings and pop-ups.",
  },
  {
    slug: "business",
    label: "Business",
    icon: "briefcase",
    description: "Conferences, meetups and networking.",
  },
  {
    slug: "sports",
    label: "Sports",
    icon: "activity",
    description: "Marathons, matches and tournaments.",
  },
  {
    slug: "arts",
    label: "Arts & Culture",
    icon: "palette",
    description: "Exhibitions, theatre and film.",
  },
  {
    slug: "family",
    label: "Family",
    icon: "users",
    description: "Kid-friendly and family days out.",
  },
  {
    slug: "faith",
    label: "Faith",
    icon: "church",
    description: "Faith and community gatherings.",
  },
];

export function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Nairobi",
  });
}

export function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Africa/Nairobi",
  });
}

export function formatTimeRange(start: string, end: string) {
  return `${formatTime(start)} to ${formatTime(end)}`;
}
