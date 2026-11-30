CREATE TABLE public.event_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz,
  category text NOT NULL,
  format text NOT NULL DEFAULT 'in-person',
  venue text NOT NULL,
  city text NOT NULL,
  price_type text NOT NULL DEFAULT 'free',
  price_min integer,
  price_max integer,
  ticket_url text,
  cover_image_url text,
  organizer_name text NOT NULL,
  contact_email text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  review_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT event_submissions_status_check CHECK (status IN ('pending','approved','rejected')),
  CONSTRAINT event_submissions_price_type_check CHECK (price_type IN ('free','paid')),
  CONSTRAINT event_submissions_paid_needs_price CHECK (price_type <> 'paid' OR price_min IS NOT NULL OR ticket_url IS NOT NULL)
);

GRANT INSERT ON public.event_submissions TO anon, authenticated;
GRANT SELECT ON public.event_submissions TO anon, authenticated;
GRANT ALL ON public.event_submissions TO service_role;

ALTER TABLE public.event_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit an event for review"
  ON public.event_submissions FOR INSERT TO anon, authenticated
  WITH CHECK (status = 'pending');

CREATE POLICY "Approved events are publicly readable"
  ON public.event_submissions FOR SELECT TO anon, authenticated
  USING (status = 'approved');

CREATE TRIGGER update_event_submissions_updated_at
  BEFORE UPDATE ON public.event_submissions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX event_submissions_status_created_idx ON public.event_submissions (status, created_at DESC);