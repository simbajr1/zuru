import { useCallback, useEffect, useRef, useState } from "react";
import { discoverEvents, type DiscoveredEvent } from "./ai-events.functions";
import eventMusic from "@/assets/event-music.jpg";
import eventFood from "@/assets/event-food.jpg";
import eventSports from "@/assets/event-sports.jpg";
import eventArts from "@/assets/event-arts.jpg";
import eventBusiness from "@/assets/event-business.jpg";
import eventNightlife from "@/assets/event-nightlife.jpg";
import type { CategorySlug } from "./events-data";

export interface LiveEvent extends DiscoveredEvent {
  id: string;
  coverImage: string;
  categorySlug: CategorySlug;
  categoryLabel: string;
}

const CATEGORY_IMAGES: Record<CategorySlug, string> = {
  music: eventMusic,
  food: eventFood,
  sports: eventSports,
  arts: eventArts,
  business: eventBusiness,
  nightlife: eventNightlife,
  family: eventFood,
  faith: eventArts,
};

const LABELS: Record<CategorySlug, string> = {
  music: "Music",
  food: "Food",
  sports: "Sports",
  arts: "Arts",
  business: "Business",
  nightlife: "Nightlife",
  family: "Family",
  faith: "Faith",
};

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function normalizeCategory(c: string): CategorySlug {
  const v = (c ?? "").toLowerCase();
  if (v in LABELS) return v as CategorySlug;
  if (/party|club|beach|rave|dj|night/.test(v)) return "nightlife";
  if (/concert|gig|festival/.test(v)) return "music";
  return "music";
}

export function toLiveEvent(e: DiscoveredEvent): LiveEvent {
  const categorySlug = normalizeCategory(e.category);
  return {
    ...e,
    category: categorySlug,
    categorySlug,
    categoryLabel: LABELS[categorySlug],
    coverImage: e.coverImageUrl || CATEGORY_IMAGES[categorySlug],
    id: e.id || slugify(`${e.title}-${e.date}`) || slugify(e.title) || "event",
  };
}

/* ---------------- browser cache (instant loads) ---------------- */

const CACHE_PREFIX = "vibescout:radar:v2:";
const INDEX_KEY = "vibescout:radar:v2:index";
export const STALE_AFTER = 20 * 60 * 1000; // 20 minutes

type CacheEntry = { at: number; events: LiveEvent[] };

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function readCache(query: string): CacheEntry | null {
  if (typeof window === "undefined") return null;
  return safeParse<CacheEntry>(localStorage.getItem(CACHE_PREFIX + slugify(query)));
}

export function writeCache(query: string, events: LiveEvent[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      CACHE_PREFIX + slugify(query),
      JSON.stringify({ at: Date.now(), events } satisfies CacheEntry),
    );
    // keep a flat index so detail pages can resolve any event by id
    const index = safeParse<Record<string, LiveEvent>>(localStorage.getItem(INDEX_KEY)) ?? {};
    for (const e of events) index[e.id] = e;
    const trimmed = Object.fromEntries(Object.entries(index).slice(-120));
    localStorage.setItem(INDEX_KEY, JSON.stringify(trimmed));
  } catch {
    /* storage full or unavailable - ignore */
  }
}

/** Adds events to the local index so detail pages can resolve them by id. */
export function indexEvents(events: LiveEvent[]) {
  if (typeof window === "undefined" || !events.length) return;
  try {
    const index = safeParse<Record<string, LiveEvent>>(localStorage.getItem(INDEX_KEY)) ?? {};
    for (const e of events) index[e.id] = e;
    localStorage.setItem(INDEX_KEY, JSON.stringify(index));
  } catch {
    /* storage unavailable */
  }
}

export function getCachedEvent(id: string): LiveEvent | null {
  if (typeof window === "undefined") return null;
  const index = safeParse<Record<string, LiveEvent>>(localStorage.getItem(INDEX_KEY)) ?? {};
  return index[id] ?? null;
}


export function getCachedEvents(): LiveEvent[] {
  if (typeof window === "undefined") return [];
  const index = safeParse<Record<string, LiveEvent>>(localStorage.getItem(INDEX_KEY)) ?? {};
  return Object.values(index);
}

/* ---------------- hook ---------------- */

export const DEFAULT_QUERY =
  "events, parties, beach parties, club nights, concerts and festivals this weekend across Kenya - Nairobi, Kisumu, Mombasa, Diani, Nakuru, Eldoret";

export function useLiveEvents(
  initialQuery: string = DEFAULT_QUERY,
  opts?: { seed?: LiveEvent[] },
) {
  const [query, setQuery] = useState(initialQuery);
  const [events, setEvents] = useState<LiveEvent[]>(opts?.seed ?? []);
  // If we were handed seed events (e.g. approved submissions loaded on the
  // server before this component ever rendered), there's nothing to spin on -
  // show them immediately instead of a skeleton.
  const [loading, setLoading] = useState(!opts?.seed?.length);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const inflight = useRef<string | null>(null);
  const lastRequestAt = useRef(0);

  const fetchEvents = useCallback(async (q: string, opts?: { fresh?: boolean }) => {
    if (inflight.current === q) return;
    if (opts?.fresh && Date.now() - lastRequestAt.current < 20_000) {
      setError("Events were just checked. Please wait a few seconds before refreshing again.");
      setRefreshing(false);
      return;
    }
    inflight.current = q;
    lastRequestAt.current = Date.now();
    setError(null);
    try {
      const res = await discoverEvents({ data: { query: q, fresh: opts?.fresh ?? false } });
      const list = (res.events ?? []).map(toLiveEvent);
      if (list.length) {
        // Merge rather than replace, so seeded/approved events already on
        // screen don't disappear the moment the live crawl resolves.
        setEvents((prev) => {
          const merged = [...list];
          const seen = new Set(merged.map((e) => e.id));
          for (const e of prev) {
            if (!seen.has(e.id)) {
              merged.push(e);
              seen.add(e.id);
            }
          }
          return merged;
        });
        setUpdatedAt(Date.now());
        writeCache(q, list);
      }
      if (res.error) setError(res.error);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      inflight.current = null;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // initial load: serve cache (or server-provided seed) instantly, and
  // quietly top it up with a live crawl in the background.
  useEffect(() => {
    const cached = readCache(query);
    if (cached?.events?.length) {
      setEvents((prev) => {
        const merged = [...cached.events];
        const seen = new Set(merged.map((e) => e.id));
        for (const e of prev) {
          if (!seen.has(e.id)) {
            merged.push(e);
            seen.add(e.id);
          }
        }
        return merged;
      });
      setUpdatedAt(cached.at);
      setLoading(false);
      if (Date.now() - cached.at > STALE_AFTER) {
        setRefreshing(true);
        void fetchEvents(query);
      }
      return;
    }
    setLoading(!opts?.seed?.length);
    void fetchEvents(query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const search = useCallback((q: string) => {
    const next = q.trim();
    if (!next) return;
    setQuery(next);
  }, []);

  const refresh = useCallback(() => {
    setRefreshing(true);
    void fetchEvents(query, { fresh: true });
  }, [fetchEvents, query]);

  return { query, events, loading, refreshing, error, updatedAt, search, refresh };
}
