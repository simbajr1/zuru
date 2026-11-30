import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Music,
  Utensils,
  Briefcase,
  Activity,
  Palette,
  Users,
  Church,
  Martini,
} from "lucide-react";
import type { CategorySlug } from "@/lib/events-data";

const CATS: { slug: CategorySlug; label: string; Icon: typeof Music; desc: string }[] = [
  { slug: "nightlife", label: "Parties & Nightlife", Icon: Martini, desc: "Bars, clubs and rooftop parties." },
  { slug: "music", label: "Music", Icon: Music, desc: "Concerts, DJs, gigs and live sets." },
  { slug: "food", label: "Food & Drink", Icon: Utensils, desc: "Food festivals, tastings and pop-ups." },
  { slug: "business", label: "Business", Icon: Briefcase, desc: "Conferences, meetups and networking." },
  { slug: "sports", label: "Sports", Icon: Activity, desc: "Marathons, matches and tournaments." },
  { slug: "arts", label: "Arts & Culture", Icon: Palette, desc: "Exhibitions, theatre and film." },
  { slug: "family", label: "Family", Icon: Users, desc: "Kid-friendly and family days out." },
  { slug: "faith", label: "Faith", Icon: Church, desc: "Faith and community gatherings." },
];

export const Route = createFileRoute("/categories")({
  head: () => ({
    meta: [
      { title: "Browse Categories | Zuru" },
      { name: "description", content: "Explore events by category on Zuru." },
      { property: "og:title", content: "Browse Categories | Zuru" },
      { property: "og:description", content: "Explore events by category on Zuru." },
    ],
  }),
  component: CategoriesPage,
});

function CategoriesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-8">
      <h1 className="text-4xl font-bold tracking-tight md:text-5xl">Browse Categories</h1>
      <p className="mt-2 max-w-xl text-sm text-muted-foreground">
        Pick a category to see what's coming up.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CATS.map(({ slug, label, Icon, desc }) => (
          <Link
            key={slug}
            to="/events"
            search={{ category: slug }}
            className="group rounded-2xl border border-border bg-card p-5 transition hover:border-primary hover:shadow-sm"
          >
            <div className="grid h-11 w-11 place-items-center rounded-lg bg-accent text-primary">
              <Icon className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-semibold group-hover:text-primary">{label}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
