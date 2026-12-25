import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useState } from "react";
import {
  ShieldCheck,
  Lock,
  LogOut,
  Check,
  X,
  Trash2,
  Loader2,
  Calendar,
  MapPin,
  Mail,
  Ticket,
  RotateCcw,
} from "lucide-react";
import {
  adminStatus,
  adminLogin,
  adminLogout,
  adminListSubmissions,
  adminReviewSubmission,
  adminDeleteSubmission,
  type AdminSubmission,
} from "@/lib/admin.functions";
import { AdminEventsPanel, AdminPaymentsPanel, AdminSitePanel } from "@/components/admin-panels";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Admin review desk | Zuru" },
      { name: "description", content: "Private review desk for Zuru event submissions." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Admin review desk | Zuru" },
      { property: "og:description", content: "Private review desk for Zuru submissions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

type Tab = "pending" | "approved" | "rejected" | "all";
type Section = "events" | "site" | "payments" | "submissions";

function AdminPage() {
  const checkStatus = useServerFn(adminStatus);
  const login = useServerFn(adminLogin);
  const logout = useServerFn(adminLogout);
  const list = useServerFn(adminListSubmissions);
  const review = useServerFn(adminReviewSubmission);
  const remove = useServerFn(adminDeleteSubmission);

  const [unlocked, setUnlocked] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [busy, setBusy] = useState(false);

  const [section, setSection] = useState<Section>("events");
  const [tab, setTab] = useState<Tab>("pending");
  const [rows, setRows] = useState<AdminSubmission[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [acting, setActing] = useState<string | null>(null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    void checkStatus()
      .then((r) => setUnlocked(r.unlocked))
      .catch(() => setUnlocked(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = useCallback(
    async (status: Tab) => {
      setLoading(true);
      try {
        const res = await list({ data: { status } });
        setRows(res.submissions);
        setCounts(res.counts);
        setLoadError("");
      } catch (e) {
        const msg = (e as Error)?.message ?? "";
        // Only treat it as "logged out" when the server says so. Any other
        // failure (missing key, missing table...) is shown, not a lockout.
        if (/FORBIDDEN/i.test(msg)) setUnlocked(false);
        else setLoadError(msg || "Couldn't load submissions.");
      } finally {
        setLoading(false);
      }
    },
    [list],
  );

  useEffect(() => {
    if (unlocked) void load(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlocked, tab]);

  if (unlocked === null) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setLoginError("");
            try {
              const res = await login({ data: { password } });
              if (res.ok) {
                setPassword("");
                setUnlocked(true);
              } else setLoginError("That password is not correct.");
            } catch {
              setLoginError("Sign in failed. Please try again.");
            } finally {
              setBusy(false);
            }
          }}
          className="w-full rounded-2xl border border-border bg-card p-6 shadow-sm"
        >
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight">Admin access</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            This area is restricted to the Zuru team.
          </p>
          <label className="mt-6 block text-sm font-semibold">
            Admin password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm font-normal outline-none focus:border-primary"
            />
          </label>
          {loginError && <p className="mt-3 text-sm text-destructive">{loginError}</p>}
          <button
            disabled={busy}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />} Enter
          </button>
        </form>
      </div>
    );
  }

  const act = async (id: string, status: "approved" | "rejected" | "pending") => {
    setActing(id);
    try {
      await review({ data: { id, status } });
      await load(tab);
    } finally {
      setActing(null);
    }
  };

  const tabs: { key: Tab; label: string }[] = [
    { key: "pending", label: `Pending${counts.pending ? ` (${counts.pending})` : ""}` },
    { key: "approved", label: "Approved" },
    { key: "rejected", label: "Rejected" },
    { key: "all", label: "All" },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 md:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Admin portal</h1>
            <p className="text-sm text-muted-foreground">
              Add, edit and hide events, control the site, track M-Pesa payments and review
              submissions.
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => load(tab)}
            className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-accent"
          >
            <RotateCcw className="h-4 w-4" /> Refresh
          </button>
          <button
            onClick={async () => {
              await logout();
              setUnlocked(false);
              setRows([]);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-accent"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </div>

      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-border">
        {(
          [
            ["events", "Events"],
            ["site", "Site controls"],
            ["payments", "M-Pesa payments"],
            ["submissions", `Submissions${counts.pending ? ` (${counts.pending})` : ""}`],
          ] as [Section, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setSection(key)}
            className={`-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold ${
              section === key
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loadError && (
        <div className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          Server error: {loadError}
          <div className="mt-1 text-xs opacity-80">
            Usually this means SUPABASE_SERVICE_ROLE_KEY or SUPABASE_URL is missing/wrong in your
            environment variables, or the database migration hasn't been run.
          </div>
        </div>
      )}

      {section === "events" && <AdminEventsPanel />}
      {section === "site" && <AdminSitePanel />}
      {section === "payments" && <AdminPaymentsPanel />}

      {section === "submissions" && (
        <>
          <div className="mt-6 flex flex-wrap gap-2">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`rounded-full border px-4 py-1.5 text-sm font-medium ${
                  tab === t.key
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border hover:bg-accent"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="mt-6 space-y-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-32 animate-pulse rounded-xl border border-border bg-muted/40"
                />
              ))}
            </div>
          ) : rows.length === 0 ? (
            <p className="mt-8 rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
              Nothing here right now.
            </p>
          ) : (
            <ul className="mt-6 space-y-4">
              {rows.map((s) => (
                <li key={s.id} className="rounded-2xl border border-border bg-card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            s.status === "approved"
                              ? "bg-primary/10 text-primary"
                              : s.status === "rejected"
                                ? "bg-destructive/10 text-destructive"
                                : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {s.status}
                        </span>
                        <span className="text-xs text-muted-foreground">{s.category}</span>
                      </div>
                      <h2 className="mt-2 text-lg font-bold">{s.title}</h2>
                      <p className="mt-1 text-sm text-muted-foreground">{s.description}</p>
                      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
                        {s.source && (
                          <span className="font-semibold text-primary">
                            Imported from {s.source}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(s.starts_at).toLocaleString("en-GB", {
                            timeZone: "Africa/Nairobi",
                          })}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5" />
                          {s.venue}, {s.city}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Ticket className="h-3.5 w-3.5" />
                          {s.price_type === "paid"
                            ? `KSh ${s.price_min ?? "?"}${s.price_max ? ` to ${s.price_max}` : ""}`
                            : "Free"}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5" />
                          {s.source
                            ? `${s.source} public feed`
                            : `${s.organizer_name} (${s.contact_email})`}
                        </span>
                      </div>
                      {s.ticket_url && (
                        <a
                          href={s.ticket_url}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="mt-2 inline-block text-xs font-semibold text-primary hover:underline"
                        >
                          Ticket link
                        </a>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      {s.status !== "approved" && (
                        <button
                          disabled={acting === s.id}
                          onClick={() => act(s.id, "approved")}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
                        >
                          <Check className="h-3.5 w-3.5" /> Approve
                        </button>
                      )}
                      {s.status !== "rejected" && (
                        <button
                          disabled={acting === s.id}
                          onClick={() => act(s.id, "rejected")}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-accent disabled:opacity-60"
                        >
                          <X className="h-3.5 w-3.5" /> Reject
                        </button>
                      )}
                      <button
                        disabled={acting === s.id}
                        onClick={async () => {
                          if (
                            !window.confirm(
                              "Remove this event listing? Imported listings will be suppressed from future syncs.",
                            )
                          )
                            return;
                          setActing(s.id);
                          try {
                            await remove({ data: { id: s.id } });
                            await load(tab);
                          } finally {
                            setActing(null);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/40 px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-60"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
