-- Admin-managed events + M-Pesa (Daraja STK push) payments.
--
-- events          : events the admin adds/removes by hand from /admin. These are
--                   the "trusted" events - their price is read from this table
--                   when a buyer pays, so it can't be tampered with in the browser.
-- event_payments  : one row per M-Pesa payment attempt. Only the server
--                   (service role) ever reads/writes it; buyers' phone numbers
--                   are never exposed to the public.

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  starts_at timestamptz not null,
  ends_at timestamptz,
  category text not null default 'music',
  venue text not null,
  city text not null,
  price_kes integer not null default 0 check (price_kes >= 0),
  cover_image_url text,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant select on public.events to anon, authenticated;
grant all on public.events to service_role;
alter table public.events enable row level security;

create policy "Published events are publicly readable"
  on public.events for select to anon, authenticated
  using (is_published = true);

create trigger update_events_updated_at
  before update on public.events
  for each row execute function public.update_updated_at_column();

create index events_starts_at_idx on public.events (starts_at);

create table public.event_payments (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.events(id) on delete set null,
  event_title text not null,
  source text not null default 'managed' check (source in ('managed', 'external')),
  buyer_name text,
  phone text not null,
  quantity integer not null default 1 check (quantity between 1 and 10),
  amount integer not null check (amount > 0),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'cancelled')),
  checkout_request_id text unique,
  merchant_request_id text,
  mpesa_receipt text,
  result_desc text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- No policies on purpose: RLS blocks anon/authenticated entirely; the server
-- uses the service role key, which bypasses RLS.
alter table public.event_payments enable row level security;
grant all on public.event_payments to service_role;

create trigger update_event_payments_updated_at
  before update on public.event_payments
  for each row execute function public.update_updated_at_column();

create index event_payments_created_idx on public.event_payments (created_at desc);
create index event_payments_phone_idx on public.event_payments (phone, created_at desc);
