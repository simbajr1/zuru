-- Site-wide controls managed from /admin -> "Site controls".
-- A single row (id = 1). Everything in it is safe to show publicly (banner text,
-- maintenance message, contact details); only the service role can change it.

create table public.site_settings (
  id integer primary key default 1 check (id = 1),
  announcement_enabled boolean not null default false,
  announcement_text text not null default '',
  announcement_link text,
  maintenance_mode boolean not null default false,
  maintenance_message text not null default 'VibeScout is getting a quick update. We will be back shortly.',
  live_crawl_enabled boolean not null default true,
  whatsapp_number text,
  contact_email text,
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id) values (1) on conflict do nothing;

alter table public.site_settings enable row level security;
grant select on public.site_settings to anon, authenticated;
grant all on public.site_settings to service_role;

create policy "Site settings are publicly readable"
  on public.site_settings for select to anon, authenticated
  using (true);

create trigger update_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.update_updated_at_column();
