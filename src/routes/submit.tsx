import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { CATEGORIES } from "@/lib/events-data";
import { submitEvent } from "@/lib/submissions.functions";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/submit")({
  head: () => ({
    meta: [
      { title: "Submit Your Event | Zuru" },
      {
        name: "description",
        content: "List your event on Zuru and reach thousands of people across Kenya.",
      },
      { property: "og:title", content: "Submit Your Event | Zuru" },
      {
        property: "og:description",
        content: "List your event on Zuru and reach thousands of people across Kenya.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SubmitPage,
});

const EMPTY = {
  title: "",
  description: "",
  starts_at: "",
  ends_at: "",
  category: "",
  format: "in-person",
  venue: "",
  city: "",
  price_type: "free",
  price_min: "",
  price_max: "",
  ticket_url: "",
  cover_image_url: "",
  organizer_name: "",
  contact_email: "",
};

function SubmitPage() {
  const send = useServerFn(submitEvent);
  const queryClient = useQueryClient();
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [authCheckError, setAuthCheckError] = useState("");
  const [form, setForm] = useState({ ...EMPTY });
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (k: keyof typeof EMPTY, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const isPaid = form.price_type === "paid";
  const paidIncomplete = isPaid && !form.price_min.trim() && !form.ticket_url.trim();

  useEffect(() => {
    let active = true;
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) setSignedIn(!!session);
    });

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          setAuthCheckError("We could not check your sign-in. Please refresh and try again.");
          setSignedIn(false);
          return;
        }
        setSignedIn(!!data.session);
      })
      .catch(() => {
        if (!active) return;
        setAuthCheckError("We could not check your sign-in. Please refresh and try again.");
        setSignedIn(false);
      });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  if (signedIn === null) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center text-sm text-muted-foreground md:px-8">
        <Loader2 className="mx-auto mb-3 h-5 w-5 animate-spin" />
        Checking your sign-in…
      </div>
    );
  }

  if (!signedIn) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center md:px-8">
        <h1 className="text-3xl font-bold">Sign in to submit an event</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          You need a Zuru account to send an event for review.
        </p>
        {authCheckError && <p className="mt-3 text-sm text-destructive">{authCheckError}</p>}
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/auth"
            search={{ next: "/submit", mode: "signin" }}
            className="rounded-md border border-border px-4 py-2.5 text-sm font-semibold hover:bg-accent"
          >
            Sign in
          </Link>
          <Link
            to="/auth"
            search={{ next: "/submit", mode: "signup" }}
            className="rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            Create an account
          </Link>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center md:px-8">
        <CheckCircle2 className="mx-auto h-14 w-14 text-primary" />
        <h1 className="mt-6 text-3xl font-bold">Your event is live</h1>
        <p className="mt-3 text-muted-foreground">
          Thanks for sharing it. Your event has been published on Zuru.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/events"
            className="rounded-md border border-border px-4 py-2.5 text-sm font-medium hover:bg-accent"
          >
            Browse events
          </Link>
          <button
            onClick={() => {
              setForm({ ...EMPTY });
              setSubmitted(false);
            }}
            className="rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            Submit another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 md:px-8">
      <nav className="text-xs text-muted-foreground">
        <Link to="/" className="hover:text-foreground">
          Home
        </Link>
        <span className="mx-2">›</span>
        <span className="text-foreground">Submit an event</span>
      </nav>

      <h1 className="mt-4 text-4xl font-bold tracking-tight">Submit Your Event</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Submit accurate details for an upcoming event. Valid submissions are published
        automatically, so please verify the date, venue and ticket information before posting.
      </p>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (paidIncomplete) {
            setError("Paid events need a ticket price or a ticket link before you can submit.");
            return;
          }
          setError("");
          setBusy(true);
          try {
            const res = await send({
              data: {
                title: form.title.trim(),
                description: form.description.trim(),
                starts_at: new Date(form.starts_at).toISOString(),
                ends_at: form.ends_at ? new Date(form.ends_at).toISOString() : undefined,
                category: form.category,
                format: form.format as "in-person" | "virtual" | "hybrid",
                venue: form.venue.trim(),
                city: form.city.trim(),
                price_type: form.price_type as "free" | "paid",
                price_min: form.price_min.trim() ? Number(form.price_min) : null,
                price_max: form.price_max.trim() ? Number(form.price_max) : null,
                ticket_url: form.ticket_url.trim() || null,
                cover_image_url: form.cover_image_url.trim() || null,
                organizer_name: form.organizer_name.trim(),
                contact_email: form.contact_email.trim(),
              },
            });
            if (res.ok) {
              await queryClient.invalidateQueries({ queryKey: ["approved-events"] });
              setSubmitted(true);
            } else setError(res.error ?? "Something went wrong. Please try again.");
          } catch (error) {
            setError(
              error instanceof Error
                ? error.message
                : "We could not publish your event. Please try again.",
            );
          } finally {
            setBusy(false);
          }
        }}
        className="mt-8 space-y-6 rounded-2xl border border-border bg-card p-6"
      >
        <Field label="Event title" required>
          <input
            required
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
            className="input"
            placeholder="e.g. Afro Nights Nairobi"
          />
        </Field>

        <Field label="Description" required>
          <textarea
            required
            rows={4}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            className="input"
            placeholder="What's the event about? Who's it for?"
          />
        </Field>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Start date & time" required>
            <input
              type="datetime-local"
              required
              value={form.starts_at}
              onChange={(e) => set("starts_at", e.target.value)}
              className="input"
            />
          </Field>
          <Field label="End date & time">
            <input
              type="datetime-local"
              value={form.ends_at}
              onChange={(e) => set("ends_at", e.target.value)}
              className="input"
            />
          </Field>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Category" required>
            <select
              required
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
              className="input"
            >
              <option value="">Select a category</option>
              {CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Format" required>
            <select
              required
              value={form.format}
              onChange={(e) => set("format", e.target.value)}
              className="input"
            >
              <option value="in-person">In person</option>
              <option value="virtual">Virtual</option>
              <option value="hybrid">Hybrid</option>
            </select>
          </Field>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Venue name" required>
            <input
              required
              value={form.venue}
              onChange={(e) => set("venue", e.target.value)}
              className="input"
              placeholder="e.g. Kibera Arts Centre"
            />
          </Field>
          <Field label="Area / city" required>
            <input
              required
              value={form.city}
              onChange={(e) => set("city", e.target.value)}
              className="input"
              placeholder="e.g. Nairobi"
            />
          </Field>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Price type" required>
            <select
              required
              value={form.price_type}
              onChange={(e) => set("price_type", e.target.value)}
              className="input"
            >
              <option value="free">Free</option>
              <option value="paid">Paid</option>
            </select>
          </Field>
          <Field label="Ticket price (KSh)" required={isPaid}>
            <input
              type="number"
              min="0"
              required={isPaid && !form.ticket_url.trim()}
              value={form.price_min}
              onChange={(e) => set("price_min", e.target.value)}
              className="input"
              placeholder={isPaid ? "Required for paid events" : "0"}
            />
          </Field>
          <Field label="Highest price (KSh)">
            <input
              type="number"
              min="0"
              value={form.price_max}
              onChange={(e) => set("price_max", e.target.value)}
              className="input"
              placeholder="Optional"
            />
          </Field>
        </div>

        <Field label="Ticket URL" required={isPaid}>
          <input
            type="url"
            required={isPaid && !form.price_min.trim()}
            value={form.ticket_url}
            onChange={(e) => set("ticket_url", e.target.value)}
            className="input"
            placeholder="https://..."
          />
        </Field>
        {isPaid && (
          <p className="text-xs text-muted-foreground">
            Paid events must include a ticket price or a ticket link.
          </p>
        )}

        <Field label="Cover image URL">
          <input
            type="url"
            value={form.cover_image_url}
            onChange={(e) => set("cover_image_url", e.target.value)}
            className="input"
            placeholder="https://..."
          />
        </Field>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Organizer name" required>
            <input
              required
              value={form.organizer_name}
              onChange={(e) => set("organizer_name", e.target.value)}
              className="input"
              placeholder="Your name or org"
            />
          </Field>
          <Field label="Contact email" required>
            <input
              required
              type="email"
              value={form.contact_email}
              onChange={(e) => set("contact_email", e.target.value)}
              className="input"
              placeholder="you@example.com"
            />
          </Field>
        </div>

        {error && <p className="text-sm font-medium text-destructive">{error}</p>}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            By submitting you agree to our listing guidelines.
          </p>
          <button
            disabled={busy || paidIncomplete}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Submit for review
          </button>
        </div>
      </form>

      <style>{`
        .input {
          width: 100%;
          border-radius: 0.5rem;
          border: 1px solid var(--color-border);
          background: var(--color-background);
          padding: 0.625rem 0.75rem;
          font-size: 0.875rem;
          outline: none;
        }
        .input:focus { border-color: var(--color-primary); }
      `}</style>
    </div>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">
        {label}
        {required && <span className="text-destructive"> *</span>}
      </span>
      {children}
    </label>
  );
}
