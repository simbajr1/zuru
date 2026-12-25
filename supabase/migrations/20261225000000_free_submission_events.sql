ALTER TABLE public.site_settings
  ALTER COLUMN live_crawl_enabled SET DEFAULT true;

UPDATE public.site_settings
SET live_crawl_enabled = true
WHERE id = 1;

ALTER TABLE public.event_submissions
  ADD COLUMN IF NOT EXISTS source text,
  ADD COLUMN IF NOT EXISTS source_event_id text,
  ADD COLUMN IF NOT EXISTS source_last_seen_at timestamptz;

CREATE UNIQUE INDEX IF NOT EXISTS event_submissions_source_event_id_idx
  ON public.event_submissions (source, source_event_id);
