import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MapPin, ShieldCheck, Trash2, RotateCcw, Check } from "lucide-react";
import { eraseLocalData, useConsent } from "@/lib/consent";
import { readCity, useAutoLocation } from "@/lib/geo";

export const Route = createFileRoute("/your-data")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Your data & deletion | Zuru" },
      {
        name: "description",
        content:
          "See what Zuru keeps on your device, change your location consent, or delete everything in one click.",
      },
      { property: "og:title", content: "Your data & deletion | Zuru" },
      {
        property: "og:description",
        content: "Manage your privacy choices and delete your Zuru data.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: YourDataPage,
});

function YourDataPage() {
  const { consent, update } = useConsent();
  const { locate, status, city: liveCity } = useAutoLocation();
  const [city, setCity] = useState<string | null>(null);
  const [cachedSearches, setCachedSearches] = useState(0);
  const [cachedEvents, setCachedEvents] = useState(0);
  const [erased, setErased] = useState(false);

  const scan = () => {
    setCity(readCity());
    let searches = 0;
    let events = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k?.startsWith("vibescout:radar:")) continue;
      if (k.endsWith(":index")) {
        try {
          events = Object.keys(JSON.parse(localStorage.getItem(k) ?? "{}")).length;
        } catch {
          events = 0;
        }
      } else searches++;
    }
    setCachedSearches(searches);
    setCachedEvents(events);
  };

  useEffect(scan, []);

  // Keep the shown town in step with a fresh detection.
  useEffect(() => {
    if (liveCity) setCity(liveCity);
  }, [liveCity]);


  return (
    <div className="mx-auto max-w-3xl px-4 py-12 md:px-8 md:py-16">
      <div className="flex items-center gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Your data</h1>
          <p className="text-sm text-muted-foreground">
            Everything Zuru keeps about you, and how to remove it.
          </p>
        </div>
      </div>

      <section className="mt-8 rounded-2xl border border-border bg-card p-5">
        <h2 className="text-base font-bold">What's stored on this device</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-3">
          <Stat label="City" value={city ?? "Not set"} />
          <Stat label="Cached searches" value={String(cachedSearches)} />
          <Stat label="Cached events" value={String(cachedEvents)} />
        </dl>
        <button
          onClick={scan}
          className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-primary hover:underline"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Re-check
        </button>
      </section>

      <section className="mt-6 rounded-2xl border border-border bg-card p-5">
        <h2 className="text-base font-bold">Privacy choices</h2>
        <label className="mt-4 flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={!!consent?.location}
            onChange={(e) => update({ accepted: true, location: e.target.checked })}
            className="mt-1 h-4 w-4 accent-[color:var(--primary)]"
          />
          <span>
            <span className="font-semibold">
              <MapPin className="mr-1 inline h-4 w-4 text-primary" />
              Use my device location
            </span>
            <span className="mt-1 block text-xs text-muted-foreground">
              We match your approximate position to the nearest major town and keep only that town
              name.
            </span>
          </span>
        </label>
        {consent?.location ? (
          <button
            onClick={() => locate(true)}
            className="mt-4 rounded-lg border border-border px-4 py-2 text-xs font-semibold hover:bg-accent"
          >
            {status === "locating" ? "Detecting…" : "Detect my town now"}
          </button>
        ) : (
          <button
            onClick={() => {
              update({ accepted: true, location: true });
              locate(true);
            }}
            className="mt-4 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
          >
            Turn on location and detect my town
          </button>
        )}
        {status === "denied" && (
          <p className="mt-3 text-xs text-muted-foreground">
            Your browser blocked location access. Allow it in your browser's site settings, then try
            again.
          </p>
        )}

      </section>

      <section className="mt-6 rounded-2xl border border-destructive/40 bg-destructive/5 p-5">
        <h2 className="text-base font-bold">Delete everything</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          This clears your city, cached events, and privacy choices from this device immediately.
          For anything you sent us directly - an event submission or a message - email{" "}
          <a
            href="mailto:privacy@vibescout.co.ke?subject=Data%20deletion%20request"
            className="font-semibold text-primary hover:underline"
          >
            privacy@vibescout.co.ke
          </a>{" "}
          and we will erase it within 30 days.
        </p>
        <button
          onClick={() => {
            if (!window.confirm("Delete all Zuru data stored on this device?")) return;
            eraseLocalData();
            scan();
            setErased(true);
          }}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-destructive px-4 py-2.5 text-sm font-semibold text-destructive-foreground hover:opacity-90"
        >
          <Trash2 className="h-4 w-4" /> Delete my data
        </button>
        {erased && (
          <p className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary">
            <Check className="h-4 w-4" /> Deleted. Nothing from Zuru remains on this device.
          </p>
        )}
      </section>

      <p className="mt-8 text-sm text-muted-foreground">
        More detail in our{" "}
        <Link to="/privacy" className="font-semibold text-primary hover:underline">
          Privacy Policy
        </Link>{" "}
        and{" "}
        <Link to="/terms" className="font-semibold text-primary hover:underline">
          Terms of Service
        </Link>
        .
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-background p-4">
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 truncate text-lg font-bold">{value}</dd>
    </div>
  );
}
