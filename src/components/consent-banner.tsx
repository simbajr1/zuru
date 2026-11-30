import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { MapPin, ShieldCheck } from "lucide-react";
import { useConsent } from "@/lib/consent";

export function ConsentBanner() {
  const { consent, ready, update } = useConsent();
  const [locationOn, setLocationOn] = useState(true);

  if (!ready || consent?.accepted) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 px-3 pb-3">
      <div className="mx-auto max-w-3xl rounded-2xl border border-border bg-card/95 p-4 shadow-lg backdrop-blur md:p-5">
        <div className="flex items-start gap-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-bold">Your privacy, your choice</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Zuru keeps your saved city and recently viewed events on this device to load
              listings instantly. Nothing is sold or shared. Read our{" "}
              <Link to="/privacy" className="font-semibold text-primary hover:underline">
                Privacy Policy
              </Link>{" "}
              and{" "}
              <Link to="/terms" className="font-semibold text-primary hover:underline">
                Terms
              </Link>
              .
            </p>

            <label className="mt-3 flex items-start gap-2 text-xs">
              <input
                type="checkbox"
                checked={locationOn}
                onChange={(e) => setLocationOn(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[color:var(--primary)]"
              />
              <span className="text-foreground/80">
                <MapPin className="mr-1 inline h-3.5 w-3.5 text-primary" />
                Use my device location to show events in the town I'm in
              </span>
            </label>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() => update({ accepted: true, location: locationOn })}
                className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
              >
                Accept
              </button>
              <button
                onClick={() => update({ accepted: true, location: false })}
                className="rounded-lg border border-border px-4 py-2 text-xs font-semibold hover:bg-accent"
              >
                Essentials only
              </button>
              <Link
                to="/your-data"
                className="rounded-lg px-4 py-2 text-xs font-semibold text-primary hover:underline"
              >
                Manage my data
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
