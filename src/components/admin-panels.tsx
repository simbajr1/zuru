import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  Loader2,
  Plus,
  Trash2,
  Calendar,
  MapPin,
  Smartphone,
  Pencil,
  Eye,
  EyeOff,
  Save,
  X,
  RefreshCw,
} from "lucide-react";
import {
  adminListEvents,
  adminCreateEvent,
  adminUpdateEvent,
  adminSetEventPublished,
  adminDeleteEvent,
  adminListPayments,
  adminGetSettings,
  adminUpdateSettings,
  adminCrawlerStatus,
  adminRunCrawl,
  adminClearCrawlCache,
  type AdminEvent,
  type AdminPayment,
  type CrawlerStatus,
} from "@/lib/admin.functions";
import { DEFAULT_SETTINGS, type SiteSettings } from "@/lib/site-settings";
import { CATEGORIES, type CategorySlug } from "@/lib/events-data";

const inputCls =
  "mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm font-normal outline-none focus:border-primary";

const emptyForm = {
  title: "",
  description: "",
  starts_at: "",
  category: "nightlife" as CategorySlug,
  venue: "",
  city: "Nairobi",
  price_kes: "",
  cover_image_url: "",
};

/** Stored UTC timestamp -> "YYYY-MM-DDTHH:mm" in Nairobi time (UTC+3, no DST) for <input type="datetime-local">. */
function toNairobiInput(iso: string) {
  return new Date(new Date(iso).getTime() + 3 * 3600_000).toISOString().slice(0, 16);
}

export function AdminEventsPanel() {
  const list = useServerFn(adminListEvents);
  const create = useServerFn(adminCreateEvent);
  const update = useServerFn(adminUpdateEvent);
  const setPublished = useServerFn(adminSetEventPublished);
  const remove = useServerFn(adminDeleteEvent);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);

  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setEvents((await list()).events);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [list]);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const set = (k: keyof typeof emptyForm) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        title: form.title,
        description: form.description,
        starts_at: form.starts_at,
        category: form.category,
        venue: form.venue,
        city: form.city,
        price_kes: form.price_kes ? Math.round(Number(form.price_kes)) : 0,
        cover_image_url: form.cover_image_url || null,
      };
      if (editingId) await update({ data: { id: editingId, ...payload } });
      else await create({ data: payload });
      setForm(emptyForm);
      setEditingId(null);
      await load();
    } catch {
      setError("Couldn't save the event. Check every field (image link must be a full https:// URL).");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (ev: AdminEvent) => {
    setEditingId(ev.id);
    setError("");
    setForm({
      title: ev.title,
      description: ev.description,
      starts_at: toNairobiInput(ev.starts_at),
      category: ev.category as CategorySlug,
      venue: ev.venue,
      city: ev.city,
      price_kes: ev.price_kes ? String(ev.price_kes) : "",
      cover_image_url: ev.cover_image_url ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  };

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[400px_1fr]">
      <form onSubmit={submit} className="h-fit rounded-2xl border border-border bg-card p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          {editingId ? (
            <Pencil className="h-4 w-4 text-primary" />
          ) : (
            <Plus className="h-4 w-4 text-primary" />
          )}{" "}
          {editingId ? "Edit event" : "Add an event"}
        </h2>
        <div className="mt-4 space-y-4">
          <label className="block text-sm font-semibold">
            Title
            <input required value={form.title} onChange={set("title")} className={inputCls} />
          </label>
          <label className="block text-sm font-semibold">
            Date &amp; time (Nairobi)
            <input
              required
              type="datetime-local"
              value={form.starts_at}
              onChange={set("starts_at")}
              className={inputCls}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-semibold">
              Venue
              <input required value={form.venue} onChange={set("venue")} className={inputCls} />
            </label>
            <label className="block text-sm font-semibold">
              City
              <input required value={form.city} onChange={set("city")} className={inputCls} />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-semibold">
              Category
              <select value={form.category} onChange={set("category")} className={inputCls}>
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold">
              Ticket price (KSh)
              <input
                type="number"
                min={0}
                max={150000}
                placeholder="0 = free"
                value={form.price_kes}
                onChange={set("price_kes")}
                className={inputCls}
              />
            </label>
          </div>
          <label className="block text-sm font-semibold">
            Description
            <textarea rows={3} value={form.description} onChange={set("description")} className={inputCls} />
          </label>
          <label className="block text-sm font-semibold">
            Poster image link <span className="font-normal text-muted-foreground">(optional)</span>
            <input
              type="url"
              placeholder="https://…"
              value={form.cover_image_url}
              onChange={set("cover_image_url")}
              className={inputCls}
            />
          </label>
        </div>
        {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
        <button
          disabled={saving}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}{" "}
          {editingId ? "Save changes" : "Publish event"}
        </button>
        {editingId && (
          <button
            type="button"
            onClick={cancelEdit}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-semibold hover:bg-accent"
          >
            <X className="h-4 w-4" /> Cancel editing
          </button>
        )}
      </form>

      <div>
        <h2 className="text-lg font-bold">Your events ({events.length})</h2>
        {loading ? (
          <div className="mt-4 h-24 animate-pulse rounded-xl border border-border bg-muted/40" />
        ) : events.length === 0 ? (
          <p className="mt-4 rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
            No events yet. Add your first one with the form.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {events.map((ev) => (
              <li
                key={ev.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-border bg-card p-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 font-bold">
                    {ev.title}
                    {!ev.is_published && (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                        Hidden
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(ev.starts_at).toLocaleString("en-GB", { timeZone: "Africa/Nairobi" })}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" />
                      {ev.venue}, {ev.city}
                    </span>
                    <span className="font-semibold text-primary">
                      {ev.price_kes > 0 ? `KSh ${ev.price_kes.toLocaleString()}` : "Free"}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => startEdit(ev)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-accent"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    disabled={toggling === ev.id}
                    onClick={async () => {
                      setToggling(ev.id);
                      try {
                        await setPublished({ data: { id: ev.id, published: !ev.is_published } });
                        await load();
                      } finally {
                        setToggling(null);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-accent disabled:opacity-60"
                  >
                    {ev.is_published ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" /> Hide
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" /> Show
                      </>
                    )}
                  </button>
                  <button
                    disabled={deleting === ev.id}
                    onClick={async () => {
                      if (!window.confirm(`Remove "${ev.title}" from the site?`)) return;
                      setDeleting(ev.id);
                      try {
                        await remove({ data: { id: ev.id } });
                        await load();
                      } finally {
                        setDeleting(null);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/40 px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

const STATUS_STYLE: Record<string, string> = {
  paid: "bg-primary/10 text-primary",
  pending: "bg-muted text-muted-foreground",
  failed: "bg-destructive/10 text-destructive",
  cancelled: "bg-destructive/10 text-destructive",
};

export function AdminPaymentsPanel() {
  const list = useServerFn(adminListPayments);
  const [rows, setRows] = useState<AdminPayment[]>([]);
  const [totals, setTotals] = useState({ paidTotal: 0, paidCount: 0 });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await list();
      setRows(r.payments);
      setTotals({ paidTotal: r.paidTotal, paidCount: r.paidCount });
    } finally {
      setLoading(false);
    }
  }, [list]);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-lg font-bold">
          <Smartphone className="h-5 w-5 text-primary" /> M-Pesa payments
        </div>
        <button
          onClick={load}
          className="rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-accent"
        >
          Refresh
        </button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs text-muted-foreground">Collected</div>
          <div className="text-2xl font-bold">KSh {totals.paidTotal.toLocaleString()}</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-xs text-muted-foreground">Successful payments</div>
          <div className="text-2xl font-bold">{totals.paidCount}</div>
        </div>
      </div>

      {loading ? (
        <div className="mt-6 h-24 animate-pulse rounded-xl border border-border bg-muted/40" />
      ) : rows.length === 0 ? (
        <p className="mt-6 rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
          No payments yet.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-muted/50 text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-2.5 font-semibold">When</th>
                <th className="px-3 py-2.5 font-semibold">Event</th>
                <th className="px-3 py-2.5 font-semibold">Buyer</th>
                <th className="px-3 py-2.5 font-semibold">Qty</th>
                <th className="px-3 py-2.5 font-semibold">Amount</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
                <th className="px-3 py-2.5 font-semibold">M-Pesa code</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((p) => (
                <tr key={p.id}>
                  <td className="whitespace-nowrap px-3 py-2.5 text-xs text-muted-foreground">
                    {new Date(p.created_at).toLocaleString("en-GB", { timeZone: "Africa/Nairobi" })}
                  </td>
                  <td className="px-3 py-2.5 font-medium">
                    {p.event_title}
                    {p.source === "external" && (
                      <span className="ml-1.5 text-xs text-muted-foreground">(external listing)</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    {p.buyer_name && <div>{p.buyer_name}</div>}
                    <div className="text-xs text-muted-foreground">{p.phone}</div>
                  </td>
                  <td className="px-3 py-2.5">{p.quantity}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 font-semibold">
                    KSh {p.amount.toLocaleString()}
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        STATUS_STYLE[p.status] ?? STATUS_STYLE["pending"]
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-xs">{p.mpesa_receipt ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}


/* ---------------- site controls ---------------- */

function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4">
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-5 w-5 shrink-0 accent-[var(--primary)]"
      />
    </label>
  );
}

export function AdminSitePanel() {
  const getSettings = useServerFn(adminGetSettings);
  const saveSettings = useServerFn(adminUpdateSettings);
  const crawlerStatus = useServerFn(adminCrawlerStatus);
  const runCrawl = useServerFn(adminRunCrawl);
  const clearCache = useServerFn(adminClearCrawlCache);

  const [s, setS] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [crawler, setCrawler] = useState<CrawlerStatus>({ entries: [] });
  const [crawling, setCrawling] = useState(false);
  const [crawlMsg, setCrawlMsg] = useState("");

  const loadCrawler = useCallback(async () => {
    try {
      setCrawler(await crawlerStatus());
    } catch {
      /* table may not exist yet */
    }
  }, [crawlerStatus]);

  useEffect(() => {
    void (async () => {
      try {
        setS((await getSettings()).settings);
      } catch (e) {
        setMsg({
          ok: false,
          text: `${(e as Error).message}. Has the site_settings migration been run?`,
        });
      } finally {
        setLoading(false);
      }
    })();
    void loadCrawler();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const patch = (p: Partial<SiteSettings>) => setS((prev) => ({ ...prev, ...p }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      await saveSettings({
        data: {
          ...s,
          announcement_link: s.announcement_link?.trim() || null,
          whatsapp_number: s.whatsapp_number?.trim() || null,
          contact_email: s.contact_email?.trim() || null,
        },
      });
      setMsg({ ok: true, text: "Saved. The live site picks this up within a few seconds." });
    } catch {
      setMsg({
        ok: false,
        text: "Couldn't save. Check the link is a full https:// URL, the WhatsApp number is digits only (e.g. 2547XXXXXXXX) and the email is valid.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="mt-8 h-40 animate-pulse rounded-xl border border-border bg-muted/40" />;
  }

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-2">
      <form onSubmit={save} className="space-y-6 rounded-2xl border border-border bg-card p-5">
        <section className="space-y-3">
          <h2 className="text-lg font-bold">Announcement banner</h2>
          <Toggle
            checked={s.announcement_enabled}
            onChange={(v) => patch({ announcement_enabled: v })}
            label="Show banner at the top of every page"
          />
          <label className="block text-sm font-semibold">
            Message
            <input
              maxLength={240}
              value={s.announcement_text}
              onChange={(e) => patch({ announcement_text: e.target.value })}
              placeholder="e.g. Easter weekend lineup is live!"
              className={inputCls}
            />
          </label>
          <label className="block text-sm font-semibold">
            Link <span className="font-normal text-muted-foreground">(optional)</span>
            <input
              type="url"
              value={s.announcement_link ?? ""}
              onChange={(e) => patch({ announcement_link: e.target.value })}
              placeholder="https://…"
              className={inputCls}
            />
          </label>
        </section>

        <section className="space-y-3 border-t border-border pt-5">
          <h2 className="text-lg font-bold">Maintenance mode</h2>
          <Toggle
            checked={s.maintenance_mode}
            onChange={(v) => patch({ maintenance_mode: v })}
            label="Take the public site offline"
            hint="Visitors see the message below. /admin keeps working so you can switch it off again."
          />
          <label className="block text-sm font-semibold">
            Message shown to visitors
            <textarea
              rows={2}
              maxLength={400}
              value={s.maintenance_message}
              onChange={(e) => patch({ maintenance_message: e.target.value })}
              className={inputCls}
            />
          </label>
        </section>

        <section className="space-y-3 border-t border-border pt-5">
          <h2 className="text-lg font-bold">Contact details</h2>
          <label className="block text-sm font-semibold">
            WhatsApp number
            <input
              inputMode="numeric"
              value={s.whatsapp_number ?? ""}
              onChange={(e) => patch({ whatsapp_number: e.target.value })}
              placeholder="2547XXXXXXXX (digits only, no +)"
              className={inputCls}
            />
          </label>
          <label className="block text-sm font-semibold">
            Contact email
            <input
              type="email"
              value={s.contact_email ?? ""}
              onChange={(e) => patch({ contact_email: e.target.value })}
              placeholder="hello@vibescout.co.ke"
              className={inputCls}
            />
          </label>
          <p className="text-xs text-muted-foreground">
            Leave blank to use the defaults built into the site.
          </p>
        </section>

        <section className="space-y-3 border-t border-border pt-5">
          <h2 className="text-lg font-bold">Live event discovery</h2>
          <Toggle
            checked={s.live_crawl_enabled}
            onChange={(v) => patch({ live_crawl_enabled: v })}
            label="Crawl the web for events automatically"
            hint="Off = the site only shows events you added, approved submissions and already-saved results. No Firecrawl/Gemini usage."
          />
        </section>

        {msg && (
          <p className={`text-sm ${msg.ok ? "text-primary" : "text-destructive"}`}>{msg.text}</p>
        )}
        <button
          disabled={saving}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
          site controls
        </button>
      </form>

      <div className="h-fit rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Crawler</h2>
          <button
            onClick={loadCrawler}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:bg-accent"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Reload
          </button>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">
          Events found online are saved per search. Crawl now to refresh them, or clear them to
          start clean. Events you added yourself are never touched.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            disabled={crawling}
            onClick={async () => {
              setCrawling(true);
              setCrawlMsg("");
              try {
                const { results } = await runCrawl();
                const total = results.reduce((n, r) => n + r.count, 0);
                const failed = results.filter((r) => r.error).length;
                setCrawlMsg(
                  `Found ${total} events across ${results.length} searches${failed ? ` (${failed} failed, check your Firecrawl/Gemini keys)` : ""}.`,
                );
                await loadCrawler();
              } catch (e) {
                setCrawlMsg((e as Error).message);
              } finally {
                setCrawling(false);
              }
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
          >
            {crawling ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}{" "}
            Crawl now
          </button>
          <button
            onClick={async () => {
              if (!window.confirm("Clear all saved crawl results? They will be re-crawled on demand.")) return;
              await clearCache();
              setCrawlMsg("Saved crawl results cleared.");
              await loadCrawler();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/40 px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear saved results
          </button>
        </div>
        {crawlMsg && <p className="mt-3 text-sm text-muted-foreground">{crawlMsg}</p>}

        {crawler.entries.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">Nothing saved yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border rounded-xl border border-border text-sm">
            {crawler.entries.map((c) => (
              <li key={c.query} className="flex items-start justify-between gap-3 px-3 py-2.5">
                <span className="min-w-0 break-words">{c.query}</span>
                <span className="shrink-0 text-right text-xs text-muted-foreground">
                  <span className="block font-semibold text-foreground">{c.count} events</span>
                  {new Date(c.updated_at).toLocaleString("en-GB", { timeZone: "Africa/Nairobi" })}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
