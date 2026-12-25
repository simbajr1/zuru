import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type AdminSubmission = {
  id: string;
  title: string;
  description: string;
  starts_at: string;
  ends_at: string | null;
  category: string;
  format: string;
  venue: string;
  city: string;
  price_type: string;
  price_min: number | null;
  price_max: number | null;
  cover_image_url: string | null;
  organizer_name: string;
  contact_email: string;
  status: string;
  review_note: string | null;
  source: string | null;
  source_last_seen_at: string | null;
  created_at: string;
};

export const adminStatus = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ unlocked: boolean }> => {
    const { getAdminSession } = await import("./admin.server");
    const session = await getAdminSession();
    return { unlocked: !!session.data.unlocked };
  },
);

export const adminLogin = createServerFn({ method: "POST" })
  .validator((input: unknown) => z.object({ password: z.string().min(1).max(200) }).parse(input))
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    const { getAdminSession, passwordMatches } = await import("./admin.server");
    const expected = process.env["ADMIN_PASSWORD"];
    if (!expected) return { ok: false };
    if (!passwordMatches(data.password, expected)) return { ok: false };
    const session = await getAdminSession();
    await session.update({ unlocked: true, at: Date.now() });
    return { ok: true };
  });

export const adminLogout = createServerFn({ method: "POST" }).handler(async () => {
  const { getAdminSession } = await import("./admin.server");
  const session = await getAdminSession();
  await session.clear();
  return { ok: true as const };
});

export const adminListSubmissions = createServerFn({ method: "POST" })
  .validator((input: unknown) =>
    z
      .object({ status: z.enum(["pending", "approved", "rejected", "all"]).default("pending") })
      .parse(input),
  )
  .handler(
    async ({
      data,
    }): Promise<{ submissions: AdminSubmission[]; counts: Record<string, number> }> => {
      const { requireAdmin, adminDb } = await import("./admin.server");
      await requireAdmin();
      const db = adminDb();

      const list = db
        .from("event_submissions")
        .select(
          "id, title, description, starts_at, ends_at, category, format, venue, city, price_type, price_min, price_max, cover_image_url, organizer_name, contact_email, status, review_note, source, source_last_seen_at, created_at",
        )
        .order("created_at", { ascending: false })
        .limit(200);
      const query = data.status === "all" ? list : list.eq("status", data.status);

      const [{ data: rows, error }, { data: allRows }] = await Promise.all([
        query,
        db.from("event_submissions").select("status"),
      ]);
      if (error) throw new Error(error.message);

      const counts: Record<string, number> = { pending: 0, approved: 0, rejected: 0 };
      for (const r of allRows ?? []) counts[r.status] = (counts[r.status] ?? 0) + 1;

      return { submissions: (rows ?? []) as AdminSubmission[], counts };
    },
  );

export const adminReviewSubmission = createServerFn({ method: "POST" })
  .validator((input: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        status: z.enum(["pending", "approved", "rejected"]),
        note: z.string().max(500).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data }): Promise<{ ok: true }> => {
    const { requireAdmin, adminDb } = await import("./admin.server");
    await requireAdmin();
    const { error } = await adminDb()
      .from("event_submissions")
      .update({ status: data.status, review_note: data.note ?? null })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminDeleteSubmission = createServerFn({ method: "POST" })
  .validator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data }): Promise<{ ok: true }> => {
    const { requireAdmin, adminDb } = await import("./admin.server");
    await requireAdmin();
    const db = adminDb();
    const { data: row, error: lookupError } = await db
      .from("event_submissions")
      .select("source")
      .eq("id", data.id)
      .maybeSingle();
    if (lookupError) throw new Error(lookupError.message);
    if (!row) throw new Error("This event listing no longer exists.");
    const { error } = row.source
      ? await db
          .from("event_submissions")
          .update({ status: "rejected", review_note: "Removed by an admin." })
          .eq("id", data.id)
      : await db.from("event_submissions").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ---------------- manually managed events ---------------- */

export type AdminEvent = {
  id: string;
  title: string;
  description: string;
  starts_at: string;
  category: string;
  venue: string;
  city: string;
  price_kes: number;
  cover_image_url: string | null;
  is_published: boolean;
  created_at: string;
};

export type AdminPayment = {
  id: string;
  event_title: string;
  source: string;
  buyer_name: string | null;
  phone: string;
  quantity: number;
  amount: number;
  status: string;
  mpesa_receipt: string | null;
  result_desc: string | null;
  created_at: string;
};

export const adminListEvents = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ events: AdminEvent[] }> => {
    const { requireAdmin, adminDb } = await import("./admin.server");
    await requireAdmin();
    const { data, error } = await adminDb()
      .from("events")
      .select(
        "id, title, description, starts_at, category, venue, city, price_kes, cover_image_url, is_published, created_at",
      )
      .order("starts_at", { ascending: true })
      .limit(300);
    if (error) throw new Error(error.message);
    return { events: (data ?? []) as AdminEvent[] };
  },
);

const eventSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(2000).default(""),
  // "YYYY-MM-DDTHH:mm" straight from <input type="datetime-local">, read as Nairobi time.
  starts_at: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
  category: z.enum(["music", "food", "business", "sports", "arts", "family", "faith", "nightlife"]),
  venue: z.string().trim().min(2).max(160),
  city: z.string().trim().min(2).max(80),
  price_kes: z.number().int().min(0).max(150_000),
  cover_image_url: z.string().trim().url().max(500).nullable().optional(),
});

export const adminCreateEvent = createServerFn({ method: "POST" })
  .validator((input: unknown) => eventSchema.parse(input))
  .handler(async ({ data }): Promise<{ ok: true; id: string }> => {
    const { requireAdmin, adminDb } = await import("./admin.server");
    await requireAdmin();
    const { data: row, error } = await adminDb()
      .from("events")
      .insert({
        ...data,
        starts_at: new Date(`${data.starts_at}:00+03:00`).toISOString(),
        cover_image_url: data.cover_image_url || null,
      })
      .select("id")
      .single();
    if (error || !row) throw new Error(error?.message ?? "Could not save the event.");
    return { ok: true, id: row.id };
  });

export const adminUpdateEvent = createServerFn({ method: "POST" })
  .validator((input: unknown) => eventSchema.extend({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data }): Promise<{ ok: true }> => {
    const { requireAdmin, adminDb } = await import("./admin.server");
    await requireAdmin();
    const { id, ...fields } = data;
    const { error } = await adminDb()
      .from("events")
      .update({
        ...fields,
        starts_at: new Date(`${fields.starts_at}:00+03:00`).toISOString(),
        cover_image_url: fields.cover_image_url || null,
      })
      .eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Hide an event from the public site without deleting it (or publish it again). */
export const adminSetEventPublished = createServerFn({ method: "POST" })
  .validator((input: unknown) =>
    z.object({ id: z.string().uuid(), published: z.boolean() }).parse(input),
  )
  .handler(async ({ data }): Promise<{ ok: true }> => {
    const { requireAdmin, adminDb } = await import("./admin.server");
    await requireAdmin();
    const { error } = await adminDb()
      .from("events")
      .update({ is_published: data.published })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminDeleteEvent = createServerFn({ method: "POST" })
  .validator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data }): Promise<{ ok: true }> => {
    const { requireAdmin, adminDb } = await import("./admin.server");
    await requireAdmin();
    const { error } = await adminDb().from("events").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminListPayments = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ payments: AdminPayment[]; paidTotal: number; paidCount: number }> => {
    const { requireAdmin, adminDb } = await import("./admin.server");
    await requireAdmin();
    const { data, error } = await adminDb()
      .from("event_payments")
      .select(
        "id, event_title, source, buyer_name, phone, quantity, amount, status, mpesa_receipt, result_desc, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(300);
    if (error) throw new Error(error.message);
    const payments = (data ?? []) as AdminPayment[];
    const paid = payments.filter((p) => p.status === "paid");
    return {
      payments,
      paidCount: paid.length,
      paidTotal: paid.reduce((n, p) => n + p.amount, 0),
    };
  },
);

/* ---------------- site controls ---------------- */

const settingsSchema = z.object({
  announcement_enabled: z.boolean(),
  announcement_text: z.string().trim().max(240),
  announcement_link: z.string().trim().url().max(500).nullable().optional(),
  maintenance_mode: z.boolean(),
  maintenance_message: z.string().trim().min(1).max(400),
  live_crawl_enabled: z.boolean(),
  // digits only, international format without "+": 2547XXXXXXXX
  whatsapp_number: z
    .string()
    .trim()
    .regex(/^\d{9,15}$/)
    .nullable()
    .optional(),
  contact_email: z.string().trim().email().max(200).nullable().optional(),
});

export const adminGetSettings = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ settings: import("./site-settings").SiteSettings }> => {
    const { requireAdmin } = await import("./admin.server");
    await requireAdmin();
    const { readSiteSettings } = await import("./site-settings.server");
    return { settings: await readSiteSettings({ fresh: true }) };
  },
);

export const adminUpdateSettings = createServerFn({ method: "POST" })
  .validator((input: unknown) => settingsSchema.parse(input))
  .handler(async ({ data }): Promise<{ ok: true }> => {
    const { requireAdmin, adminDb } = await import("./admin.server");
    await requireAdmin();
    const { error } = await adminDb()
      .from("site_settings")
      .upsert({
        id: 1,
        ...data,
        announcement_link: data.announcement_link || null,
        whatsapp_number: data.whatsapp_number || null,
        contact_email: data.contact_email || null,
      });
    if (error) throw new Error(error.message);
    const { clearSettingsMemo } = await import("./site-settings.server");
    clearSettingsMemo();
    return { ok: true };
  });

export type CrawlerStatus = {
  entries: { query: string; count: number; updated_at: string }[];
};

export const adminCrawlerStatus = createServerFn({ method: "POST" }).handler(
  async (): Promise<CrawlerStatus> => {
    const { requireAdmin, adminDb } = await import("./admin.server");
    await requireAdmin();
    const { data, error } = await adminDb()
      .from("event_submissions")
      .select("source, source_last_seen_at, status")
      .not("source", "is", null)
      .order("source_last_seen_at", { ascending: false })
      .limit(2000);
    if (error) throw new Error(error.message);
    const groups = new Map<string, { count: number; updated_at: string }>();
    for (const row of data ?? []) {
      if (!row.source) continue;
      const group = groups.get(row.source) ?? { count: 0, updated_at: "" };
      if (row.status === "approved") group.count++;
      if (row.source_last_seen_at && row.source_last_seen_at > group.updated_at) {
        group.updated_at = row.source_last_seen_at;
      }
      groups.set(row.source, group);
    }
    return {
      entries: [...groups.entries()].map(([query, value]) => ({ query, ...value })),
    };
  },
);

/** Refresh the configured public event sources. */
export const adminRunCrawl = createServerFn({ method: "POST" }).handler(
  async (): Promise<{ results: { query: string; count: number; error?: string }[] }> => {
    const { requireAdmin } = await import("./admin.server");
    await requireAdmin();
    const { readSiteSettings } = await import("./site-settings.server");
    if (!(await readSiteSettings({ fresh: true })).live_crawl_enabled) {
      throw new Error(
        "External event sources are disabled. Enable them in Site controls before syncing.",
      );
    }
    const { refreshExternalEvents } = await import("./external-events.server");
    return { results: await refreshExternalEvents() };
  },
);
