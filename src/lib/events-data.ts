export type CategorySlug =
  | "music"
  | "food"
  | "business"
  | "sports"
  | "arts"
  | "family"
  | "faith"
  | "nightlife";

export interface Category {
  slug: CategorySlug;
  label: string;
  icon: string;
}

export const CATEGORIES: Category[] = [
  { slug: "nightlife", label: "Parties & Nightlife", icon: "martini" },
  { slug: "music", label: "Music", icon: "music" },
  { slug: "food", label: "Food & Drink", icon: "utensils" },
  { slug: "business", label: "Business", icon: "briefcase" },
  { slug: "sports", label: "Sports", icon: "activity" },
  { slug: "arts", label: "Arts & Culture", icon: "palette" },
  { slug: "family", label: "Family", icon: "users" },
  { slug: "faith", label: "Faith", icon: "church" },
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
  return `${formatTime(start)} – ${formatTime(end)}`;
}
