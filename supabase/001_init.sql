-- NeecoTech CMS schema
create extension if not exists pgcrypto;

create table if not exists public.admins (
  email text primary key,
  created_at timestamptz not null default now()
);

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where lower(email) = lower(coalesce(auth.jwt() ->> 'email','')));
$$;

create table if not exists public.site_settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,           -- '' = home
  title text not null,
  nav_label text,
  show_in_nav boolean not null default true,
  published boolean not null default true,
  position int not null default 0,
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sections (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.pages(id) on delete cascade,
  type text not null,
  position int not null default 0,
  visible boolean not null default true,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create index if not exists sections_page_idx on public.sections(page_id, position);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text,
  content text not null default '',
  cover_url text,
  author text,
  tags text[] not null default '{}',
  published boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text,
  phone text,
  subject text,
  message text not null,
  page text,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  path text not null,
  referrer text,
  ref_host text,
  visitor text not null,
  session text,
  country text,
  region text,
  city text,
  device text,
  browser text,
  os text,
  utm_source text,
  created_at timestamptz not null default now()
);
create index if not exists page_views_created_idx on public.page_views(created_at desc);
create index if not exists page_views_path_idx on public.page_views(path, created_at desc);

alter table public.admins enable row level security;
alter table public.site_settings enable row level security;
alter table public.pages enable row level security;
alter table public.sections enable row level security;
alter table public.posts enable row level security;
alter table public.messages enable row level security;
alter table public.page_views enable row level security;

drop policy if exists admins_admin on public.admins;
create policy admins_admin on public.admins for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists settings_read on public.site_settings;
create policy settings_read on public.site_settings for select using (true);
drop policy if exists settings_write on public.site_settings;
create policy settings_write on public.site_settings for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists pages_read on public.pages;
create policy pages_read on public.pages for select using (published or (select public.is_admin()));
drop policy if exists pages_write on public.pages;
create policy pages_write on public.pages for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists sections_read on public.sections;
create policy sections_read on public.sections for select using (visible or (select public.is_admin()));
drop policy if exists sections_write on public.sections;
create policy sections_write on public.sections for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists posts_read on public.posts;
create policy posts_read on public.posts for select using (published or (select public.is_admin()));
drop policy if exists posts_write on public.posts;
create policy posts_write on public.posts for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists messages_admin on public.messages;
create policy messages_admin on public.messages for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists views_admin on public.page_views;
create policy views_admin on public.page_views for select to authenticated using ((select public.is_admin()));

-- Analytics RPC (admin only)
create or replace function public.traffic_stats(p_from timestamptz, p_to timestamptz)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb; span interval := p_to - p_from;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  with v as (select * from page_views where created_at >= p_from and created_at < p_to),
  prev as (select * from page_views where created_at >= p_from - span and created_at < p_from)
  select jsonb_build_object(
    'views', (select count(*) from v),
    'visitors', (select count(distinct visitor) from v),
    'sessions', (select count(distinct session) from v),
    'prev_views', (select count(*) from prev),
    'prev_visitors', (select count(distinct visitor) from prev),
    'live', (select count(distinct visitor) from page_views where created_at > now() - interval '5 minutes'),
    'daily', coalesce((select jsonb_agg(d order by d->>'day') from (
        select jsonb_build_object('day', to_char(g.day,'YYYY-MM-DD'),
          'views', (select count(*) from v where (v.created_at at time zone 'Asia/Kolkata')::date = g.day),
          'visitors', (select count(distinct visitor) from v where (v.created_at at time zone 'Asia/Kolkata')::date = g.day)) d
        from generate_series((p_from at time zone 'Asia/Kolkata')::date, ((p_to - interval '1 second') at time zone 'Asia/Kolkata')::date, interval '1 day') as g(day)) x), '[]'::jsonb),
    'hourly', coalesce((select jsonb_agg(jsonb_build_object('hour', h, 'views', c) order by h) from (
        select extract(hour from created_at at time zone 'Asia/Kolkata')::int h, count(*) c from v group by 1) x), '[]'::jsonb),
    'pages', coalesce((select jsonb_agg(jsonb_build_object('k', path, 'views', c, 'visitors', u)) from (
        select path, count(*) c, count(distinct visitor) u from v group by path order by c desc limit 15) x), '[]'::jsonb),
    'referrers', coalesce((select jsonb_agg(jsonb_build_object('k', k, 'views', c)) from (
        select coalesce(nullif(ref_host,''),'Direct') k, count(*) c from v group by 1 order by c desc limit 10) x), '[]'::jsonb),
    'countries', coalesce((select jsonb_agg(jsonb_build_object('k', k, 'views', c)) from (
        select coalesce(country,'Unknown') k, count(distinct visitor) c from v group by 1 order by c desc limit 10) x), '[]'::jsonb),
    'cities', coalesce((select jsonb_agg(jsonb_build_object('k', k, 'views', c)) from (
        select coalesce(city,'Unknown') || coalesce(', ' || region,'') k, count(distinct visitor) c from v group by 1 order by c desc limit 10) x), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(jsonb_build_object('k', k, 'views', c)) from (
        select coalesce(device,'Unknown') k, count(distinct visitor) c from v group by 1 order by c desc) x), '[]'::jsonb),
    'browsers', coalesce((select jsonb_agg(jsonb_build_object('k', k, 'views', c)) from (
        select coalesce(browser,'Unknown') k, count(distinct visitor) c from v group by 1 order by c desc limit 8) x), '[]'::jsonb),
    'os', coalesce((select jsonb_agg(jsonb_build_object('k', k, 'views', c)) from (
        select coalesce(os,'Unknown') k, count(distinct visitor) c from v group by 1 order by c desc limit 8) x), '[]'::jsonb),
    'recent', coalesce((select jsonb_agg(row_to_json(x)) from (
        select path, ref_host, country, city, device, browser, created_at from page_views order by created_at desc limit 25) x), '[]'::jsonb)
  ) into r;
  return r;
end $$;
grant execute on function public.traffic_stats(timestamptz, timestamptz) to authenticated;

-- Storage bucket for media
insert into storage.buckets (id, name, public, file_size_limit)
values ('media','media', true, 10485760) on conflict (id) do nothing;
drop policy if exists media_read on storage.objects;
create policy media_read on storage.objects for select using (bucket_id = 'media');
drop policy if exists media_write on storage.objects;
create policy media_write on storage.objects for insert to authenticated with check (bucket_id = 'media' and (select public.is_admin()));
drop policy if exists media_update on storage.objects;
create policy media_update on storage.objects for update to authenticated using (bucket_id = 'media' and (select public.is_admin()));
drop policy if exists media_delete on storage.objects;
create policy media_delete on storage.objects for delete to authenticated using (bucket_id = 'media' and (select public.is_admin()));

insert into public.admins(email) values ('idhanjitchowdhury@gmail.com'), ('dhanjitchowdhury32@gmail.com') on conflict do nothing;
