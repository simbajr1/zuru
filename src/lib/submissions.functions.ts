import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { RadarEvent } from "./ai-events.server";

const eventDateTime = z.string().datetime({ offset: true });

export const submissionSchema = z
  .object({
    title: z.string().trim().min(3).max(160),
    description: z.string().trim().min(10).max(2000),
    starts_at: eventDateTime,
    ends_at: eventDateTime.optional(),
    category: z.enum([
      "music",
      "food",
      "business",
      "sports",
      "arts",
      "family",
      "faith",
      "nightlife",
    ]),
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
  )
  .refine((v) => new Date(v.starts_at).getTime() > Date.now(), {
    message: "Only upcoming events can be published.",
    path: ["starts_at"],
  })
  .refine((v) => !v.ends_at || new Date(v.ends_at) > new Date(v.starts_at), {
    message: "The end time must be after the start time.",
    path: ["ends_at"],
  })
  .refine((v) => v.price_max == null || v.price_min == null || v.price_max >= v.price_min, {
    message: "The highest ticket price must be at least the lowest price.",
    path: ["price_max"],
  });

export type SubmissionInput = z.infer<typeof submissionSchema>;

export const submitEvent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((input: unknown) => submissionSchema.parse(input))
  .handler(async ({ data }): Promise<{ ok: boolean; error?: string }> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const duplicate = await supabaseAdmin
      .from("event_submissions")
      .select("id")
      .eq("title", data.title)
      .eq("starts_at", data.starts_at)
      .eq("city", data.city)
      .neq("status", "rejected")
      .limit(1)
      .maybeSingle();
    if (duplicate.error) {
      console.error(`[Submissions] Duplicate check failed: ${duplicate.error.message}`);
      return { ok: false, error: "We could not verify this event. Please try again." };
    }
    if (duplicate.data) {
      return { ok: false, error: "This event has already been submitted." };
    }

    const { error } = await supabaseAdmin.from("event_submissions").insert({
      ...data,
      ends_at: data.ends_at || null,
      price_min: data.price_min ?? null,
      price_max: data.price_max ?? null,
      ticket_url: data.ticket_url ?? null,
      cover_image_url: data.cover_image_url ?? null,
      status: "approved",
    });
    if (error) {
      console.error(`[Submissions] Auto-publish failed: ${error.message}`);
      return { ok: false, error: "We could not publish your event. Please try again." };
    }
    return { ok: true };
  });

/** A published event by id (used when a detail page is opened directly). */
export const getManagedEvent = createServerFn({ method: "POST" })
  .validator((input: unknown) => z.object({ id: z.string().trim().min(1).max(160) }).parse(input))
  .handler(async ({ data }): Promise<{ event: RadarEvent | null }> => {
    const { getPublishedEventById } = await import("./published-events.server");
    return { event: await getPublishedEventById(data.id) };
  });

/** Admin-added events plus approved community submissions, shaped like radar events. */
export const listApprovedEvents = createServerFn({ method: "GET" }).handler(
  async (): Promise<{ events: RadarEvent[] }> => {
    const { listPublishedEvents } = await import("./published-events.server");
    return { events: await listPublishedEvents() };
  },
);
