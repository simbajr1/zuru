// Chat may optionally use Firecrawl and Gemini. Public event discovery reads
// the validated listings already imported from free source feeds.
const FIRECRAWL_SEARCH_URL = "https://api.firecrawl.dev/v2/search";
const GEMINI_MODEL = process.env["AI_MODEL"] || "gemini-3.5-flash";
const GEMINI_URL = (model: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

export interface RadarEvent {
  title: string;
  date: string;
  location: string;
  category: string;
  description: string;
  priceLabel: string;
  sourceUrl: string;
  /** Published event row ID. */
  id?: string;
  sourceLabel?: string;
  managed?: boolean;
  /** Ticket price in KSh for admin-added events. */
  priceKes?: number;
  coverImageUrl?: string;
}

type SearchResult = { url?: string; title?: string; description?: string; markdown?: string };
let firecrawlCooldownUntil = 0;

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
      console.error(
        `[VibeScout] Firecrawl search failed (${response.status}): ${bodyText.slice(0, 500)}`,
      );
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

export async function executeDiscover(_data: {
  query: string;
  fresh?: boolean;
}): Promise<{ events: RadarEvent[]; error?: string; cached?: boolean }> {
  try {
    const { listPublishedEvents } = await import("./published-events.server");
    return { events: await listPublishedEvents(), cached: true };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Published events could not be loaded.";
    console.error(`[Zuru] Published event lookup failed: ${message}`);
    return {
      events: [],
      error: "Events are temporarily unavailable. Please try again shortly.",
    };
  }
}

export async function executeChat(data: {
  messages: Array<{ role: "user" | "assistant"; content: string }>;
}): Promise<{ reply: string; error?: string }> {
  try {
    const key = process.env["GEMINI_API_KEY"];
    if (!key)
      throw new Error("GEMINI_API_KEY is missing from this deployment's environment variables.");
    const lastUser = [...data.messages].reverse().find((message) => message.role === "user");
    let webContext = "";
    const { readSiteSettings } = await import("./site-settings.server");
    if (
      lastUser &&
      process.env["FIRECRAWL_API_KEY"] &&
      (await readSiteSettings()).live_crawl_enabled
    ) {
      try {
        const results = await firecrawlSearch(`${lastUser.content} Kenya events`);
        webContext = results
          .slice(0, 5)
          .map(
            (result) =>
              `- ${result.title ?? ""} (${result.url ?? ""}): ${(result.description ?? result.markdown ?? "").slice(0, 400)}`,
          )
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
      console.error(
        `[VibeScout] Gemini chat call failed (${response.status}, model=${GEMINI_MODEL}): ${bodyText.slice(0, 500)}`,
      );
      return {
        reply: "",
        error:
          response.status === 429
            ? "The assistant is busy. Please try again shortly."
            : "The assistant is temporarily unavailable.",
      };
    }
    const json = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const reply =
      json.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
    return { reply };
  } catch (error) {
    console.error(
      `[VibeScout] executeChat errored: ${error instanceof Error ? `${error.name}: ${error.message}` : String(error)}`,
    );
    return {
      reply: "",
      error: error instanceof Error ? error.message : "The assistant is temporarily unavailable.",
    };
  }
}
