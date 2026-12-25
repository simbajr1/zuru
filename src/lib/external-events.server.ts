import { supabaseAdmin } from "@/integrations/supabase/client.server";

const MOOKH_CALENDAR_URL = "https://mookh.com/calendar/";
const TICKET_SASA_API_URL = "https://ticketsasa.com/api/events/request/all";
const SOURCE_TIMEOUT_MS = 15_000;
const MAX_RESPONSE_BYTES = 2_000_000;
const CATEGORY_SLUGS = [
  "music",
  "food",
  "business",
  "sports",
  "arts",
  "family",
  "faith",
  "nightlife",
] as const;
type EventCategory = (typeof CATEGORY_SLUGS)[number];

export type SourceListing = {
  source: "Mookh" | "TicketSasa";
  source_event_id: string;
  title: string;
  description: string;
  starts_at: string;
  ends_at: string | null;
  category: EventCategory;
  venue: string;
  city: string;
  price_type: "free" | "paid";
  price_min: number | null;
  price_max: number | null;
  ticket_url: string;
};

type SourceResult = { query: string; count: number; error?: string };

type UnknownRecord = Record<string, unknown>;

let cachedListings: { expiresAt: number; events: SourceListing[] } | null = null;
let listingsRequest: Promise<SourceListing[]> | null = null;

const CITY_NAMES = [
  "Nairobi",
  "Mombasa",
  "Kisumu",
  "Nakuru",
  "Eldoret",
  "Diani",
  "Malindi",
  "Mtwapa",
  "Kilifi",
  "Nanyuki",
  "Naivasha",
  "Kisii",
  "Nyeri",
  "Machakos",
  "Thika",
  "Watamu",
  "Garissa",
  "Kitale",
  "Kericho",
  "Lamu",
  "Bungoma",
  "Meru",
  "Embu",
  "Kakamega",
  "Narok",
  "Voi",
  "Kajiado",
  "Isiolo",
  "Nyahururu",
] as const;
const NAIROBI_VENUES = ["sarit", "kicc", "village market", "two rivers", "westgate"];

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function numberValue(value: unknown): number | null {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isInteger(n) && n >= 0 && n <= 10_000_000 ? n : null;
}

function categoryFor(title: string): EventCategory {
  const value = title.toLowerCase();
  if (/party|club|rave|dj|nightlife|foam|pool|all white|nye|night/.test(value)) return "nightlife";
  if (
    /football|rugby|basketball|marathon|race|running|sports|fitness|boxing|tournament/.test(value)
  ) {
    return "sports";
  }
  if (/food|dinner|brunch|cook|culinary|restaurant|wine|coffee/.test(value)) return "food";
  if (/conference|business|network|summit|startup|career|expo/.test(value)) return "business";
  if (/church|worship|gospel|prayer|faith/.test(value)) return "faith";
  if (/family|kids|children|school|christmas|easter/.test(value)) return "family";
  if (/\barts?\b|artist|theatre|theater|film|fashion|comedy|museum|poetry|exhibition/.test(value))
    return "arts";
  if (/concert|music|live band|festival|afro|soul|jazz|reggae|r&b|hip.hop/.test(value))
    return "music";
  return "music";
}

function inferCity(location: string): string {
  if (NAIROBI_VENUES.some((venue) => location.toLowerCase().includes(venue))) return "Nairobi";
  const parts = location
    .replace(/\bKenya\b/gi, "")
    .split(/[,/|]/)
    .map((part) => part.trim())
    .filter(Boolean);
  const match = [...CITY_NAMES]
    .reverse()
    .find((city) => parts.some((part) => part.toLowerCase() === city.toLowerCase()));
  return match ?? (parts.length > 1 ? parts[parts.length - 1]! : "Kenya");
}

function isKenyanLocation(location: string): boolean {
  const lower = location.toLowerCase();
  return (
    /\bKenya\b/i.test(location) ||
    CITY_NAMES.some((city) => lower.includes(city.toLowerCase())) ||
    NAIROBI_VENUES.some((venue) => lower.includes(venue))
  );
}

function ticketUrl(source: SourceListing["source"], slug: string): string {
  const safeSlug = slug.trim();
  if (!safeSlug || !/^[a-z0-9-]+$/i.test(safeSlug)) {
    throw new Error(`${source} listing has an invalid event slug.`);
  }
  return source === "Mookh"
    ? `https://mookh.com/${safeSlug}/`
    : `https://ticketsasa.com/events/${safeSlug}`;
}

function priceRange(values: unknown[]): { min: number | null; max: number | null } {
  const prices = values.map(numberValue).filter((value): value is number => value !== null);
  return prices.length
    ? { min: Math.min(...prices), max: Math.max(...prices) }
    : { min: null, max: null };
}

function parseMookhCalendar(html: string, now: number): SourceListing[] {
  // The rendered calendar carries its structured event records in Next Flight payloads.
  const chunks = [...html.matchAll(/self\.__next_f\.push\(\[1,("(?:\\.|[^"\\])*")\]\)/g)].map(
    (match) => JSON.parse(match[1]!) as string,
  );
  const flight = chunks.join("");
  const listings: SourceListing[] = [];
  const seen = new Set<string>();
  let cursor = 0;

  while ((cursor = flight.indexOf('"startDate":', cursor)) >= 0) {
    const start = flight.lastIndexOf('{"id":', cursor);
    if (start < 0) {
      cursor += 12;
      continue;
    }
    const end = findJsonObjectEnd(flight, start);
    if (end < 0) throw new Error("Mookh calendar contains an incomplete event record.");
    const event = JSON.parse(flight.slice(start, end + 1)) as UnknownRecord;
    cursor = end + 1;

    const id = text(event["id"]);
    const slug = text(event["slug"]);
    const title = text(event["title"]);
    const startsAt = text(event["startDate"]);
    const endsAt = text(event["endDate"]);
    const venue = text(event["venueName"]);
    const address = text(event["venueAddress"]);
    const country = text(event["venueCountry"]);
    const startTime = Date.parse(startsAt);
    const endTime = Date.parse(endsAt);
    const city = inferCity(address);

    if (
      !id ||
      seen.has(id) ||
      title.length < 3 ||
      title.length > 160 ||
      !/^[a-z0-9-]+$/i.test(slug) ||
      !venue ||
      venue.length > 160 ||
      !Number.isFinite(startTime) ||
      !Number.isFinite(endTime) ||
      startTime <= now ||
      city.length > 80 ||
      (country.toLowerCase() !== "kenya" && !isKenyanLocation(address))
    ) {
      continue;
    }

    const types = Array.isArray(event["ticketTypes"]) ? event["ticketTypes"] : [];
    const prices = types
      .filter(isRecord)
      .map((type) => type["price"])
      .filter((price) => numberValue(price) !== null);
    const range = priceRange(prices);

    listings.push({
      source: "Mookh",
      source_event_id: id,
      title,
      description: "Event details and tickets are listed on Mookh.",
      starts_at: new Date(startTime).toISOString(),
      ends_at: new Date(endTime).toISOString(),
      category: categoryFor(title),
      venue,
      city,
      price_type: range.min === 0 ? "free" : "paid",
      price_min: range.min,
      price_max: range.max,
      ticket_url: ticketUrl("Mookh", slug),
    });
    seen.add(id);
  }

  if (!listings.length)
    throw new Error("No Kenyan event listings were found in the Mookh calendar.");
  return listings;
}

function findJsonObjectEnd(value: string, start: number): number {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < value.length; i++) {
    const char = value[i]!;
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') inString = true;
    else if (char === "{") depth++;
    else if (char === "}" && --depth === 0) return i;
  }
  return -1;
}

function parseTicketSasaStart(value: string): string | null {
  const match = value.match(
    /^(?:[A-Za-z]{3}\s+)?(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})\s+(\d{1,2}):(\d{2})\s*(AM|PM)$/i,
  );
  if (!match) return null;
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const month = months.findIndex((item) => item.toLowerCase() === match[2]!.toLowerCase());
  if (month < 0) return null;
  const year = Number(match[3]);
  const day = Number(match[1]);
  let hours = Number(match[4]) % 12;
  if (match[6]!.toUpperCase() === "PM") hours += 12;
  const minutes = Number(match[5]);
  const calendarDate = new Date(Date.UTC(year, month, day));
  if (
    calendarDate.getUTCFullYear() !== year ||
    calendarDate.getUTCMonth() !== month ||
    calendarDate.getUTCDate() !== day ||
    Number(match[4]) > 12 ||
    minutes > 59
  ) {
    return null;
  }
  return new Date(Date.UTC(year, month, day, hours - 3, minutes)).toISOString();
}

function parseTicketSasaEvents(value: unknown, now: number): SourceListing[] {
  if (!Array.isArray(value))
    throw new Error("TicketSasa returned an unexpected event-feed format.");
  const listings: SourceListing[] = [];

  for (const candidate of value) {
    if (!isRecord(candidate)) continue;
    const id = candidate["id"];
    const title = text(candidate["name"]);
    const venue = text(candidate["loc"]);
    const slug = text(candidate["slug_name"]);
    const startsAt = parseTicketSasaStart(text(candidate["start_at"]));
    const startTime = startsAt ? Date.parse(startsAt) : NaN;
    if (
      (typeof id !== "number" && typeof id !== "string") ||
      title.length < 3 ||
      title.length > 160 ||
      !/^[a-z0-9-]+$/i.test(slug) ||
      !venue ||
      venue.length > 160 ||
      inferCity(venue).length > 80 ||
      !startsAt ||
      !Number.isFinite(startTime) ||
      startTime <= now ||
      !isKenyanLocation(venue)
    ) {
      continue;
    }

    const tickets = Array.isArray(candidate["ticket_types"]) ? candidate["ticket_types"] : [];
    const range = priceRange(tickets.filter(isRecord).map((ticket) => ticket["price"]));
    const isFree = candidate["is_free"] === 1 || candidate["is_free"] === true || range.min === 0;
    listings.push({
      source: "TicketSasa",
      source_event_id: String(id),
      title,
      description: "Event details and tickets are listed on TicketSasa.",
      starts_at: startsAt,
      ends_at: null,
      category: categoryFor(title),
      venue,
      city: inferCity(venue),
      price_type: isFree ? "free" : "paid",
      price_min: range.min,
      price_max: range.max,
      ticket_url: ticketUrl("TicketSasa", slug),
    });
  }
  return listings;
}

async function fetchText(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SOURCE_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        Accept: "text/html,application/json",
        "User-Agent": "ZuruEventIndexer/1.0",
      },
    });
    if (!response.ok) throw new Error(`Source returned HTTP ${response.status}.`);
    const length = Number(response.headers.get("content-length"));
    if (Number.isFinite(length) && length > MAX_RESPONSE_BYTES) {
      throw new Error("Source response exceeded the 2 MB limit.");
    }
    const body = await response.text();
    if (new TextEncoder().encode(body).byteLength > MAX_RESPONSE_BYTES) {
      throw new Error("Source response exceeded the 2 MB limit.");
    }
    return body;
  } finally {
    clearTimeout(timer);
  }
}

function toSubmissionRow(event: SourceListing, seenAt: string) {
  return {
    ...event,
    format: "in-person",
    organizer_name: `${event.source} listing`,
    contact_email: "",
    cover_image_url: null,
    status: "approved",
    source_last_seen_at: seenAt,
  };
}

function duplicateKey(title: string, startsAt: string): string {
  const nairobiDate = new Date(new Date(startsAt).getTime() + 3 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  return `${title.toLowerCase().replace(/[^a-z0-9]+/g, "")}|${nairobiDate}`;
}

async function importListings(events: SourceListing[], seenAt: string): Promise<number> {
  const ids = events.map((event) => event.source_event_id);
  const { data: existing, error: existingError } = await supabaseAdmin
    .from("event_submissions")
    .select("source_event_id, status")
    .eq("source", events[0]!.source)
    .in("source_event_id", ids);
  if (existingError)
    throw new Error(`Could not check existing event imports: ${existingError.message}`);

  const rejected = new Set(
    (existing ?? [])
      .filter((row) => row.status === "rejected")
      .map((row) => row.source_event_id)
      .filter((id): id is string => !!id),
  );

  const { data: current, error: currentError } = await supabaseAdmin
    .from("event_submissions")
    .select("title, starts_at, source, source_event_id")
    .eq("status", "approved")
    .limit(5000);
  if (currentError)
    throw new Error(`Could not check for duplicate events: ${currentError.message}`);

  const knownEvents = new Map(
    (current ?? []).map((row) => [
      duplicateKey(row.title, row.starts_at),
      { source: row.source, sourceEventId: row.source_event_id },
    ]),
  );
  const rows = events
    .filter((event) => {
      if (rejected.has(event.source_event_id)) return false;
      const key = duplicateKey(event.title, event.starts_at);
      const existing = knownEvents.get(key);
      if (existing) {
        return existing.source === event.source && existing.sourceEventId === event.source_event_id;
      }
      knownEvents.set(key, { source: event.source, sourceEventId: event.source_event_id });
      return true;
    })
    .map((event) => toSubmissionRow(event, seenAt));

  if (!rows.length) return 0;
  const { data, error } = await supabaseAdmin
    .from("event_submissions")
    .upsert(rows, { onConflict: "source,source_event_id" })
    .select("source_event_id");
  if (error) throw new Error(`Could not import event listings: ${error.message}`);
  return data?.length ?? 0;
}

async function loadMookh(now: number): Promise<SourceListing[]> {
  const html = await fetchText(MOOKH_CALENDAR_URL);
  return parseMookhCalendar(html, now);
}

async function loadTicketSasa(now: number): Promise<SourceListing[]> {
  const body = await fetchText(TICKET_SASA_API_URL);
  const events = parseTicketSasaEvents(JSON.parse(body) as unknown, now);
  if (!events.length)
    throw new Error("No upcoming Kenyan events were found in the TicketSasa feed.");
  return events;
}

export async function getExternalEventListings(): Promise<SourceListing[]> {
  if (cachedListings && cachedListings.expiresAt > Date.now()) return cachedListings.events;
  if (listingsRequest) return listingsRequest;

  const request = (async () => {
    const now = Date.now();
    const results = await Promise.allSettled([loadMookh(now), loadTicketSasa(now)]);
    const events: SourceListing[] = [];
    for (const [index, result] of results.entries()) {
      if (result.status === "fulfilled") {
        events.push(...result.value);
      } else {
        const source = index === 0 ? "Mookh" : "TicketSasa";
        console.error(
          `[Event sources] ${source} read failed: ${result.reason instanceof Error ? result.reason.message : String(result.reason)}`,
        );
      }
    }
    cachedListings = { expiresAt: Date.now() + (events.length ? 10 : 1) * 60_000, events };
    return events;
  })();
  listingsRequest = request;

  try {
    return await request;
  } finally {
    if (listingsRequest === request) listingsRequest = null;
  }
}

export async function refreshExternalEvents(): Promise<SourceResult[]> {
  const now = Date.now();
  const seenAt = new Date(now).toISOString();
  const loaded = await Promise.allSettled([loadMookh(now), loadTicketSasa(now)]);
  const results: SourceResult[] = [];
  for (const [index, result] of loaded.entries()) {
    const source = index === 0 ? "Mookh" : "TicketSasa";
    if (result.status === "rejected") {
      const error =
        result.reason instanceof Error
          ? result.reason.message
          : "The source could not be refreshed.";
      console.error(`[Event sources] ${source} sync failed: ${error}`);
      results.push({ query: source, count: 0, error });
      continue;
    }
    try {
      results.push({
        query: source,
        count: await importListings(result.value, seenAt),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "The source could not be imported.";
      console.error(`[Event sources] ${source} import failed: ${message}`);
      results.push({ query: source, count: 0, error: message });
    }
  }
  return results;
}
