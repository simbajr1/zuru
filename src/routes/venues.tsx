import { createFileRoute } from "@tanstack/react-router";
import { MapPin } from "lucide-react";

const VENUES = [
  { name: "Kibera Arts Centre", area: "Kibera", city: "Nairobi", events: 6 },
  { name: "Nyayo Stadium", area: "Nyayo", city: "Nairobi", events: 4 },
  { name: "Nairobi National Museum", area: "Museum Hill", city: "Nairobi", events: 3 },
  { name: "The Alchemist Rooftop", area: "Westlands", city: "Nairobi", events: 8 },
  { name: "Radisson Blu Upper Hill", area: "Upper Hill", city: "Nairobi", events: 5 },
  { name: "Nairobi Street Market", area: "CBD", city: "Nairobi", events: 7 },
];

export const Route = createFileRoute("/venues")({
  head: () => ({
    meta: [
      { title: "Venues | Zuru" },
      { name: "description", content: "Discover venues hosting events on Zuru." },
      { property: "og:title", content: "Venues | Zuru" },
      { property: "og:description", content: "Discover venues hosting events on Zuru." },
    ],
  }),
  component: VenuesPage,
});

function VenuesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-8">
      <h1 className="text-4xl font-bold tracking-tight md:text-5xl">Venues</h1>
      <p className="mt-2 max-w-xl text-sm text-muted-foreground">
        Explore venues hosting upcoming events across Kenya.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {VENUES.map((v) => (
          <div key={v.name} className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 flex-none place-items-center rounded-lg bg-accent text-primary">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold">{v.name}</h3>
                <div className="text-xs text-muted-foreground">
                  {v.area}, {v.city}
                </div>
                <div className="mt-2 text-xs font-semibold text-primary">
                  {v.events} upcoming events
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
