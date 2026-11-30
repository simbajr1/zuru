-- Persistent cache for the live event radar (src/lib/ai-events.server.ts).
-- Serverless deploys (Vercel etc.) spin up a fresh, memoryless instance per
-- request, so an in-memory-only cache "forgets" everything between requests.
-- This table lets every instance share the same cached crawl results, so
-- events appear instantly after the first crawl instead of re-crawling on
-- every cold start.

CREATE TABLE public.event_radar_cache (
  query_key TEXT NOT NULL PRIMARY KEY,
  query TEXT NOT NULL,
  events JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX event_radar_cache_updated_at_idx ON public.event_radar_cache (updated_at DESC);

-- Only the server (service role key) reads/writes this table; it holds no
-- per-user data, just crawl results, so it is locked down from client access.
ALTER TABLE public.event_radar_cache ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.event_radar_cache TO service_role;
