DROP POLICY IF EXISTS "Anyone can submit an event for review" ON public.event_submissions;

CREATE POLICY "Authenticated users can submit an event for review"
  ON public.event_submissions FOR INSERT TO authenticated
  WITH CHECK (status = 'pending');

REVOKE INSERT ON public.event_submissions FROM anon;
GRANT INSERT ON public.event_submissions TO authenticated;
