import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { RadarEvent } from "./ai-events.server";

export const submissionSchema = z
  .object({
    title: z.string().trim().min(3).max(160),
    description: z.string().trim().min(10).max(2000),
    starts_at: z.string().min(4),
    ends_at: z.string().optional(),
    category: z.string().trim().min(1).max(40),
    format: z.enum(["in-person", "virtual", "hybrid"]),
    venue: z.string().trim().min(2).max(160),
    city: z.string().trim().min(2).max(80),
    price_type: z.enum(["free", "paid"]),
    price_min: z.number().int().min(0).max(10_000_000).nullable().optional(),
    price_max: z.number().int().min(0).max(10_000_000).nullable().optional(),
    ticket_url: z.string().trim().url().max(500).nullable().optional(),
    cover_image_url: z.string().trim().url().max(500).nullable().optional(),
    organizer_name: z.string().trim().min(2).max(120),
    contact_email: z.string().trim().email().max(200),
  })
  .refine(
    (v) =>
      v.price_type === "free" ||
      (v.price_min !== null && v.price_min !== undefined) ||
      !!v.ticket_url,
    { message: "Paid events need a ticket price or a ticket link.", path: ["price_min"] },
  );

export type SubmissionInput = z.infer<typeof submissionSchema>;

function publicDb() {
  const url = process.env["SUPABASE_URL"]!;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return { url, key };
}

async function makeClient() {
  const { createClient } = await import("@supabase/supabase-js");
  const { url, key } = publicDb();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
    global: {
      fetch: (input: RequestInfo | URL, init?: RequestInit) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

export const submitEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => submissionSchema.parse(input))
  .handler(async ({ data, context }): Promise<{ ok: boolean; error?: string }> => {
    const { error } = await context.supabase.from("event_submissions").insert({
      ...data,
      ends_at: data.ends_at || null,
      price_min: data.price_min ?? null,
      price_max: data.price_max ?? null,
      ticket_url: data.ticket_url ?? null,
      cover_image_url: data.cover_image_url ?? null,
      status: "pending",
    });
    if (error) return { ok: false, error: "We could not save your event. Please try again." };
    return { ok: true };
  });

/** Formats a stored timestamp the same way live results read, in Nairobi time. */
function formatSubmissionDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const day = d.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Nairobi",
  });
  const time = d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Africa/Nairobi",
  });
  return `${day} \u00b7 ${time}`;
}

type ManagedRow = {
  id: string;
  title: string;
  description: string;
  starts_at: string;
  venue: string;
  city: string;
  category: string;
  price_kes: number;
  cover_image_url: string | null;
};

function managedRowToEvent(r: ManagedRow): RadarEvent {
  return {
    id: r.id,
    managed: true,
    title: r.title,
    date: formatSubmissionDate(r.starts_at),
    location: `${r.venue}, ${r.city}`,
    category: r.category ?? "music",
    description: r.description ?? "",
    priceLabel: r.price_kes > 0 ? `KSh ${r.price_kes.toLocaleString("en-US")}` : "Free",
    priceKes: r.price_kes,
    sourceUrl: "",
    coverImageUrl: r.cover_image_url ?? undefined,
  };
}

const MANAGED_COLUMNS = "id, title, description, starts_at, venue, city, category, price_kes, cover_image_url";

/** A single admin-added event by id (used when a detail page is opened directly). */
export const getManagedEvent = createServerFn({ method: "POST" })
  .validator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data }): Promise<{ event: RadarEvent | null }> => {
    const db = await makeClient();
    const { data: row } = await db
      .from("events")
      .select(MANAGED_COLUMNS)
      .eq("id", data.id)
      .eq("is_published", true)
      .maybeSingle();
    return { event: row ? managedRowToEvent(row as ManagedRow) : null };
  });

/** Admin-added events plus approved community submissions, shaped like radar events. */
export const listApprovedEvents = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ events: RadarEvent[] }> => {
    const db = await makeClient();
    const [{ data, error }, { data: managed }] = await Promise.all([
      db
        .from("event_submissions")
        .select(
          "title, description, starts_at, venue, city, category, price_type, price_min, ticket_url",
        )
        .eq("status", "approved")
        .order("starts_at", { ascending: true })
        .limit(60),
      db
        .from("events")
        .select(MANAGED_COLUMNS)
        .eq("is_published", true)
        .order("starts_at", { ascending: true })
        .limit(100),
    ]);

    const managedEvents = ((managed ?? []) as ManagedRow[]).map(managedRowToEvent);
    if (error || !data) return { events: managedEvents };

    const submitted = data.map((r) => ({
      title: r.title as string,
      date: formatSubmissionDate(r.starts_at as string),
      location: `${r.venue}, ${r.city}`,
      category: (r.category as string) ?? "music",
      description: (r.description as string) ?? "",
      priceLabel:
        r.price_type === "paid"
          ? r.price_min
            ? `KSh ${Number(r.price_min).toLocaleString()}`
            : "Paid"
          : "Free",
      sourceUrl: (r.ticket_url as string) ?? "",
    }));

    // Admin-added events first so they lead the grid.
    return { events: [...managedEvents, ...submitted] };
  },
);
