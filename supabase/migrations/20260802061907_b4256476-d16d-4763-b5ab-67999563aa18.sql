CREATE TABLE public.saved_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  title TEXT NOT NULL,
  event_date TEXT,
  location TEXT,
  category TEXT,
  description TEXT,
  price_label TEXT,
  source_url TEXT,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX saved_events_user_id_idx ON public.saved_events (user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_events TO authenticated;
GRANT ALL ON public.saved_events TO service_role;

ALTER TABLE public.saved_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own saved events"
  ON public.saved_events FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_saved_events_updated_at
BEFORE UPDATE ON public.saved_events
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();