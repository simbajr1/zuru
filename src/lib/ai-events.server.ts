// Live event radar: crawls the web directly via Firecrawl and extracts
// structured events directly via the Google Gemini API (free tier, no card
// required - see https://ai.google.dev). Results are cached in a Supabase
// table (`event_radar_cache`) so the cache survives across serverless
// invocations (Vercel spins up a fresh instance per request, so an
// in-memory-only cache would "forget" everything between requests). An
// in-memory layer sits in front of Supabase for near-instant repeat reads
// within the same warm instance.

const FIRECRAWL_SEARCH_URL = "https://api.firecrawl.dev/v2/search";
const GEMINI_MODEL = process.env["AI_MODEL"] || "gemini-3.5-flash";
const GEMINI_URL = (model: string) => `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

export interface RadarEvent {
  title: string;
  date: string;
  location: string;
  category: string;
  description: string;
  priceLabel: string;
  sourceUrl: string;
  /** Set for admin-added events (row id in the `events` table). */
  id?: string;
  managed?: boolean;
  /** Ticket price in KSh for admin-added events. */
  priceKes?: number;
  coverImageUrl?: string;
}

type SearchResult = { url?: string; title?: string; description?: string; markdown?: string };
type CachedRadar = { at: number; events: RadarEvent[] };

// Fast in-memory layer (per warm instance). Backed by the Supabase table below.
const memCache = new Map<string, CachedRadar>();
const CACHE_TTL = 30 * 60 * 1000; // serve as "fresh" for 30 minutes
const STALE_TTL = 24 * 60 * 60 * 1000; // serve as "stale but usable" for 24 hours
let firecrawlCooldownUntil = 0;

function friendlyError(status: number, code?: string) {
  if (code === "NOT_CONFIGURED_FIRECRAWL")
    return "Live event search isn't set up yet: FIRECRAWL_API_KEY is missing from this deployment's environment variables.";
  if (code === "NOT_CONFIGURED_AI")
    return "Live event analysis isn't set up yet: GEMINI_API_KEY is missing from this deployment's environment variables.";
  if (status === 429) return "Live sources are busy. Showing the most recently saved events; try again shortly.";
  return "Live event search is temporarily unavailable. Please try again shortly.";
}

const SOCIAL_SITES = "site:instagram.com OR site:facebook.com OR site:tiktok.com OR site:x.com";
const TICKETING_SITES =
  "site:eventbrite.com OR site:ticketsasa.com OR site:mookh.com OR site:egotickets.com OR site:ticketmojo.co.ke";

/* ---------------- persistent cache (Supabase-backed) ---------------- */

async function getAdminDb() {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Touching a property forces the lazy client to initialise; if the
    // service-role env vars are missing this throws and we fall back to the
    // in-memory-only cache below instead of crashing the request.
    void supabaseAdmin.from;
    return supabaseAdmin;
  } catch {
    return null;
  }
}

async function readPersistentCache(cacheKey: string): Promise<CachedRadar | null> {
  const db = await getAdminDb();
  if (!db) return null;
  try {
    const { data, error } = await db
      .from("event_radar_cache")
      .select("events, updated_at")
      .eq("query_key", cacheKey)
      .maybeSingle();
    if (error || !data) return null;
    const at = new Date(data.updated_at as string).getTime();
    const events = (data.events as unknown as RadarEvent[]) ?? [];
    if (!Array.isArray(events) || !events.length) return null;
    return { at, events };
  } catch {
    return null;
  }
}

async function writePersistentCache(cacheKey: string, query: string, events: RadarEvent[]) {
  const db = await getAdminDb();
  if (!db) return;
  try {
    await db.from("event_radar_cache").upsert(
      { query_key: cacheKey, query, events: events as unknown as never, updated_at: new Date().toISOString() },
      { onConflict: "query_key" },
    );
  } catch {
    /* cache is best-effort; a write failure should never break the response */
  }
}

async function getCached(cacheKey: string): Promise<CachedRadar | null> {
  const hit = memCache.get(cacheKey);
  if (hit) return hit;
  const persisted = await readPersistentCache(cacheKey);
  if (persisted) memCache.set(cacheKey, persisted);
  return persisted;
}

function setCached(cacheKey: string, query: string, events: RadarEvent[]) {
  const entry = { at: Date.now(), events };
  memCache.set(cacheKey, entry);
  void writePersistentCache(cacheKey, query, events);
}

/* ---------------- live crawl (Firecrawl direct) ---------------- */

async function firecrawlSearch(
  query: string,
  timeoutMs = 15000,
  limit = 8,
): Promise<SearchResult[]> {
  if (Date.now() < firecrawlCooldownUntil) throw new Error("FIRECRAWL_COOLDOWN");

  const firecrawlKey = process.env["FIRECRAWL_API_KEY"];
  if (!firecrawlKey) throw new Error("NOT_CONFIGURED_FIRECRAWL");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(FIRECRAWL_SEARCH_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${firecrawlKey}`,
      },
      body: JSON.stringify({ query, limit, tbs: "qdr:m" }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        const retryAfter = Number(response.headers.get("retry-after") ?? "20");
        firecrawlCooldownUntil = Date.now() + Math.max(20, retryAfter) * 1000;
      }
      const bodyText = await response.text().catch(() => "");
      console.error(`[VibeScout] Firecrawl search failed (${response.status}): ${bodyText.slice(0, 500)}`);
      throw new Error(`FIRECRAWL_${response.status}`);
    }

    const json = (await response.json()) as {
      data?: SearchResult[] | { web?: SearchResult[]; news?: SearchResult[] };
      web?: SearchResult[];
    };
    const bucket = json.data ?? json.web ?? [];
    if (Array.isArray(bucket)) return bucket;
    return [...(bucket.web ?? []), ...(bucket.news ?? [])];
  } catch (error) {
    if (error instanceof Error && /^FIRECRAWL_\d/.test(error.message)) throw error;
    console.error(
      `[VibeScout] Firecrawl request errored: ${error instanceof Error ? `${error.name}: ${error.message}` : String(error)}`,
    );
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

// Social + ticketing lanes run in parallel so Instagram/Facebook/TikTok posts are
// always represented, without serialising two round trips.
async function radarSearch(query: string): Promise<SearchResult[]> {
  const lanes = [
    `${query} Kenya event date time venue tickets (${SOCIAL_SITES})`,
    `${query} Kenya event date time venue tickets (${TICKETING_SITES})`,
  ];
  const settled = await Promise.allSettled(lanes.map((lane) => firecrawlSearch(lane)));
  const merged: SearchResult[] = [];
  const seen = new Set<string>();
  for (const outcome of settled) {
    if (outcome.status !== "fulfilled") continue;
    for (const result of outcome.value) {
      const key = result.url ?? result.title ?? "";
      if (!key || seen.has(key)) continue;
      seen.add(key);
      merged.push(result);
    }
  }
  if (!merged.length) {
    const firstError = settled.find((outcome) => outcome.status === "rejected");
    throw firstError && firstError.status === "rejected" ? (firstError.reason as Error) : new Error("FIRECRAWL_0");
  }
  return merged;
}

/* ---------------- extraction (Google Gemini direct) ---------------- */

function stripJsonFences(text: string): string {
  return text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
}

async function callGeminiJson(system: string, user: string): Promise<string> {
  const key = process.env["GEMINI_API_KEY"];
  if (!key) throw new Error("NOT_CONFIGURED_AI");
  const response = await fetch(GEMINI_URL(GEMINI_MODEL), {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: system }] },
      contents: [{ role: "user", parts: [{ text: user }] }],
      generationConfig: { responseMimeType: "application/json", maxOutputTokens: 4000 },
    }),
  });
  if (!response.ok) {
    const bodyText = await response.text().catch(() => "");
    console.error(`[VibeScout] Gemini API call failed (${response.status}, model=${GEMINI_MODEL}): ${bodyText.slice(0, 500)}`);
    throw new Error(`AI_${response.status}`);
  }
  const json = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = json.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
  return stripJsonFences(text);
}

const inflight = new Map<string, Promise<RadarEvent[]>>();

async function crawlAndExtract(query: string, cacheKey: string): Promise<RadarEvent[]> {
  const existing = inflight.get(cacheKey);
  if (existing) return existing;

  const job = (async () => {
    const results = await radarSearch(query);
    const snippets = results
      .slice(0, 16)
      .map(
        (result, index) =>
          `SOURCE ${index + 1}: ${result.url ?? ""}\nTITLE: ${result.title ?? ""}\nSNIPPET: ${(result.description ?? result.markdown ?? "").slice(0, 240)}\n---`,
      )
      .join("\n");

    const today = new Date().toISOString().slice(0, 10);
    const system = `You are a live event radar focused on Kenya. Today is ${today}, timezone Africa/Nairobi. Extract only real current or upcoming events from the supplied web signals, including Instagram, Facebook and TikTok posts. Cover every Kenyan town and all event types, including concerts, sports, business, faith, family, food, arts, beach parties, pool parties, club nights, raves, DJ sets, brunches and festivals. Deduplicate results. Respond with ONLY raw JSON, no markdown fences, no commentary, in this exact shape: {"events":[{"title":string,"date":string,"location":string,"category":string,"description":string,"priceLabel":string,"sourceUrl":string}]}. Category must be music, food, business, sports, arts, family, faith, or nightlife. Date must be an exact calendar date and time formatted like "Sat, 8 Aug 2026 · 7:00 PM". Location must be "Venue, Town". Price is "FREE", "KSh <amount>", or "Paid". Description must be at most 200 characters. Exclude past, vague, or unverified items. Return at most 10 events.`;
    const content = await callGeminiJson(system, `User query: "${query}"\n\nLive web signals:\n${snippets}`);
    let parsed: { events?: RadarEvent[] } = {};
    try {
      parsed = JSON.parse(content) as { events?: RadarEvent[] };
    } catch {
      const match = content.match(/\{[\s\S]*\}/);
      if (match) parsed = JSON.parse(match[0]) as { events?: RadarEvent[] };
    }
    const events = Array.isArray(parsed.events) ? parsed.events : [];
    if (events.length) setCached(cacheKey, query, events);
    return events;
  })().finally(() => inflight.delete(cacheKey));

  inflight.set(cacheKey, job);
  return job;
}

export async function executeDiscover(data: {
  query: string;
  fresh?: boolean;
}): Promise<{ events: RadarEvent[]; error?: string; cached?: boolean }> {
  const cacheKey = data.query.trim().toLowerCase();
  const hit = await getCached(cacheKey);
  const age = hit ? Date.now() - hit.at : Infinity;

  // Admin switched live crawling off: only ever serve what is already saved.
  const { readSiteSettings } = await import("./site-settings.server");
  if (!(await readSiteSettings()).live_crawl_enabled) {
    return { events: hit?.events ?? [], cached: true };
  }

  if (!data.fresh && hit && age < CACHE_TTL) {
    return { events: hit.events, cached: true };
  }

  // Stale-while-revalidate: return saved events instantly and refresh in the background.
  if (!data.fresh && hit && age < STALE_TTL) {
    void crawlAndExtract(data.query, cacheKey).catch(() => undefined);
    return { events: hit.events, cached: true };
  }

  try {
    const events = await crawlAndExtract(data.query, cacheKey);
    return { events };
  } catch (error) {
    if (hit && age < STALE_TTL) {
      return { events: hit.events, cached: true, error: "Live sources are busy, so these are the latest saved results." };
    }
    const message = error instanceof Error ? error.message : "";
    if (message === "NOT_CONFIGURED_FIRECRAWL" || message === "NOT_CONFIGURED_AI") {
      return { events: [], error: friendlyError(0, message) };
    }
    const status = Number(message.match(/(?:FIRECRAWL_|AI_)(\d+)/)?.[1] ?? 0);
    return { events: [], error: friendlyError(status) };
  }
}

/** Crawls and caches a batch of queries. Used by the scheduled refresh route so
 *  fresh events are already sitting in cache before anyone loads the page. */
export async function refreshQueries(queries: string[]): Promise<{ query: string; count: number; error?: string }[]> {
  const results = await Promise.allSettled(
    queries.map(async (query) => {
      const cacheKey = query.trim().toLowerCase();
      const events = await crawlAndExtract(query, cacheKey);
      return { query, count: events.length };
    }),
  );
  return results.map((outcome, i) =>
    outcome.status === "fulfilled"
      ? outcome.value
      : { query: queries[i]!, count: 0, error: outcome.reason instanceof Error ? outcome.reason.message : "failed" },
  );
}

export async function executeChat(data: {
  messages: Array<{ role: "user" | "assistant"; content: string }>;
}): Promise<{ reply: string; error?: string }> {
  try {
    const key = process.env["GEMINI_API_KEY"];
    if (!key) throw new Error("GEMINI_API_KEY is missing from this deployment's environment variables.");
    const lastUser = [...data.messages].reverse().find((message) => message.role === "user");
    let webContext = "";
    if (lastUser) {
      try {
        const results = await firecrawlSearch(`${lastUser.content} Kenya events`);
        webContext = results
          .slice(0, 5)
          .map((result) => `- ${result.title ?? ""} (${result.url ?? ""}): ${(result.description ?? result.markdown ?? "").slice(0, 400)}`)
          .join("\n");
      } catch {
        webContext = "";
      }
    }
    const today = new Date().toISOString().slice(0, 10);
    const response = await fetch(GEMINI_URL(GEMINI_MODEL), {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        system_instruction: {
          parts: [
            {
              text: `You are Zuru Assistant. Today is ${today}. Give concise, useful answers about events across Kenya using this live context when available:\n${webContext || "No live results currently available."}`,
            },
          ],
        },
        contents: data.messages.map((message) => ({
          role: message.role === "assistant" ? "model" : "user",
          parts: [{ text: message.content }],
        })),
        generationConfig: { maxOutputTokens: 800 },
      }),
    });
    if (!response.ok) {
      const bodyText = await response.text().catch(() => "");
      console.error(`[VibeScout] Gemini chat call failed (${response.status}, model=${GEMINI_MODEL}): ${bodyText.slice(0, 500)}`);
      return {
        reply: "",
        error: response.status === 429 ? "The assistant is busy. Please try again shortly." : "The assistant is temporarily unavailable.",
      };
    }
    const json = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const reply = json.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
    return { reply };
  } catch (error) {
    console.error(`[VibeScout] executeChat errored: ${error instanceof Error ? `${error.name}: ${error.message}` : String(error)}`);
    return { reply: "", error: error instanceof Error ? error.message : "The assistant is temporarily unavailable." };
  }
}
