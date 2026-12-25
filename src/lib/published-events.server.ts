import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { RadarEvent } from "./ai-events.server";
import { getExternalEventListings, type SourceListing } from "./external-events.server";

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

type SubmissionRow = {
  id: string;
  title: string;
  description: string;
  starts_at: string;
  venue: string;
  city: string;
  category: string;
  price_type: string;
  price_min: number | null;
  ticket_url: string | null;
  cover_image_url: string | null;
  source: string | null;
};

const MANAGED_COLUMNS =
  "id, title, description, starts_at, venue, city, category, price_kes, cover_image_url";
const SUBMISSION_COLUMNS =
  "id, title, description, starts_at, venue, city, category, price_type, price_min, ticket_url, cover_image_url, source";

function makePublicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) {
    throw new Error(
      "SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are required to load published events.",
    );
  }
  return createClient<Database>(url, key, {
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

function formatDate(iso: string): string {
  const date = new Date(iso);
  const day = date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Nairobi",
  });
  const time = date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Africa/Nairobi",
  });
  return `${day} \u00b7 ${time}`;
}

function managedToEvent(row: ManagedRow): RadarEvent {
  return {
    id: row.id,
    managed: true,
    title: row.title,
    date: formatDate(row.starts_at),
    location: `${row.venue}, ${row.city}`,
    category: row.category || "music",
    description: row.description || "",
    priceLabel: row.price_kes > 0 ? `KSh ${row.price_kes.toLocaleString("en-US")}` : "Free",
    priceKes: row.price_kes,
    sourceUrl: "",
    coverImageUrl: row.cover_image_url ?? undefined,
  };
}

function submissionToEvent(row: SubmissionRow): RadarEvent {
  return {
    id: row.id,
    title: row.title,
    date: formatDate(row.starts_at),
    location: `${row.venue}, ${row.city}`,
    category: row.category || "music",
    description: row.description || "",
    priceLabel:
      row.price_type === "paid"
        ? row.price_min != null
          ? `KSh ${Number(row.price_min).toLocaleString("en-US")}`
          : "Paid"
        : "Free",
    sourceUrl: row.ticket_url ?? "",
    coverImageUrl: row.cover_image_url ?? undefined,
    sourceLabel: row.source ?? undefined,
  };
}

function externalToEvent(row: SourceListing): RadarEvent {
  return {
    id: `external:${row.source.toLowerCase()}:${row.source_event_id}`,
    title: row.title,
    date: formatDate(row.starts_at),
    location: `${row.venue}, ${row.city}`,
    category: row.category,
    description: row.description,
    priceLabel:
      row.price_type === "paid"
        ? row.price_min != null
          ? `KSh ${row.price_min.toLocaleString("en-US")}`
          : "Paid"
        : "Free",
    sourceUrl: row.ticket_url,
    sourceLabel: row.source,
  };
}

export async function listPublishedEvents(): Promise<RadarEvent[]> {
  let db: ReturnType<typeof makePublicClient>;
  try {
    db = makePublicClient();
  } catch (error) {
    console.error(
      `[Published events] Database client unavailable: ${error instanceof Error ? error.message : String(error)}`,
    );
    return (await getExternalEventListings()).map(externalToEvent);
  }
  const now = new Date().toISOString();
  const [{ data: submissions, error: submissionsError }, { data: managed, error: managedError }] =
    await Promise.all([
      db
        .from("event_submissions")
        .select(SUBMISSION_COLUMNS)
        .eq("status", "approved")
        .or(`starts_at.gt.${now},ends_at.gt.${now}`)
        .order("starts_at", { ascending: true })
        .limit(200),
      db
        .from("events")
        .select(MANAGED_COLUMNS)
        .eq("is_published", true)
        .gt("starts_at", now)
        .order("starts_at", { ascending: true })
        .limit(100),
    ]);

  if (submissionsError) {
    console.error(`[Published events] Submission listings failed: ${submissionsError.message}`);
  }
  if (managedError) {
    console.error(`[Published events] Managed listings failed: ${managedError.message}`);
  }

  const managedEvents = ((managed ?? []) as ManagedRow[]).map(managedToEvent);
  const submittedEvents = ((submissions ?? []) as SubmissionRow[]).map(submissionToEvent);
  const publishedEvents = [...managedEvents, ...submittedEvents];
  if (publishedEvents.length > 0) return publishedEvents;

  const externalEvents = await getExternalEventListings();
  return externalEvents.map(externalToEvent);
}

export async function getPublishedEventById(id: string): Promise<RadarEvent | null> {
  const externalId = id.match(/^external:(mookh|ticketsasa):(.+)$/);
  if (externalId) {
    const source = externalId[1] === "mookh" ? "Mookh" : "TicketSasa";
    const listing = (await getExternalEventListings()).find(
      (event) => event.source === source && event.source_event_id === externalId[2],
    );
    return listing ? externalToEvent(listing) : null;
  }

  const db = makePublicClient();
  const { data: managed, error: managedError } = await db
    .from("events")
    .select(MANAGED_COLUMNS)
    .eq("id", id)
    .eq("is_published", true)
    .maybeSingle();
  if (managedError) throw new Error(`Could not load the event: ${managedError.message}`);
  if (managed) return managedToEvent(managed as ManagedRow);

  const { data: submission, error: submissionError } = await db
    .from("event_submissions")
    .select(SUBMISSION_COLUMNS)
    .eq("id", id)
    .eq("status", "approved")
    .maybeSingle();
  if (submissionError) throw new Error(`Could not load the event: ${submissionError.message}`);
  return submission ? submissionToEvent(submission as SubmissionRow) : null;
}
