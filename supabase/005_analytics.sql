-- 005: World-class analytics: engagement, events, channels, filters, realtime.
alter table public.page_views add column if not exists view_id uuid;
alter table public.page_views add column if not exists duration_ms integer;
alter table public.page_views add column if not exists scroll smallint;
alter table public.page_views add column if not exists country_code text;
alter table public.page_views add column if not exists title text;
alter table public.page_views add column if not exists utm_medium text;
alter table public.page_views add column if not exists utm_campaign text;
alter table public.page_views add column if not exists lang text;
alter table public.page_views add column if not exists screen text;
create unique index if not exists page_views_view_id_idx on public.page_views(view_id) where view_id is not null;
create index if not exists page_views_session_idx on public.page_views(session, created_at);
create index if not exists page_views_visitor_idx on public.page_views(visitor, created_at);

-- backfill country codes for existing rows
update public.page_views set country_code = case country
  when 'India' then 'IN' when 'Germany' then 'DE' when 'Poland' then 'PL' when 'United States' then 'US'
  when 'United Kingdom' then 'GB' when 'Bangladesh' then 'BD' when 'Singapore' then 'SG' when 'Netherlands' then 'NL'
  when 'France' then 'FR' when 'Canada' then 'CA' when 'Japan' then 'JP' when 'Ireland' then 'IE' when 'Nepal' then 'NP' end
where country_code is null and country is not null;

create table if not exists public.track_events (
  id bigint generated always as identity primary key,
  name text not null,
  label text,
  path text,
  visitor text not null,
  session text,
  created_at timestamptz not null default now()
);
create index if not exists track_events_created_idx on public.track_events(created_at desc);
alter table public.track_events enable row level security;
drop policy if exists events_admin on public.track_events;
create policy events_admin on public.track_events for select to authenticated using ((select public.is_admin()));

create or replace function public.channel_of(h text, medium text) returns text language sql immutable as $$
  select case
    when lower(coalesce(medium,'')) in ('cpc','ppc','paid','paidsearch','paid_social','ads','display') then 'Paid'
    when lower(coalesce(medium,'')) in ('email','newsletter','e-mail') or h ~* '(mail\.|outlook|newsletter)' then 'Email'
    when h is null or h = '' then 'Direct'
    when h ~* '(^|\.)(google|bing|duckduckgo|yahoo|yandex|baidu|ecosia|brave|startpage|qwant|naver|search)\.' then 'Search'
    when h ~* '(facebook|fb\.|instagram|t\.co$|twitter|x\.com|linkedin|lnkd|youtube|youtu\.be|whatsapp|wa\.me|reddit|pinterest|telegram|t\.me|quora|threads|snapchat|tiktok|sharechat|koo)' then 'Social'
    when h ~* '(chatgpt|openai|perplexity|claude|gemini|copilot)' then 'AI'
    else 'Referral' end
$$;

create or replace function public.analytics_report(p_from timestamptz, p_to timestamptz, p_filters jsonb default '{}'::jsonb, p_bucket text default 'day')
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb; span interval := p_to - p_from; f jsonb := coalesce(p_filters, '{}'::jsonb);
  b text := case when p_bucket in ('hour','day','week','month') then p_bucket else 'day' end;
  tz text := 'Asia/Kolkata';
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  with base as (
    select pv.*, coalesce(pv.session, pv.visitor) as sid, public.channel_of(pv.ref_host, pv.utm_medium) as channel
    from page_views pv where pv.created_at >= p_from - span and pv.created_at < p_to
  ),
  fl as (
    select * from base where
      (f->>'page' is null or path = f->>'page') and
      (f->>'source' is null or coalesce(nullif(ref_host,''),'Direct') = f->>'source') and
      (f->>'channel' is null or channel = f->>'channel') and
      (f->>'campaign' is null or utm_campaign = f->>'campaign') and
      (f->>'country' is null or coalesce(country,'Unknown') = f->>'country') and
      (f->>'region' is null or region = f->>'region') and
      (f->>'city' is null or city = f->>'city') and
      (f->>'device' is null or device = f->>'device') and
      (f->>'browser' is null or browser = f->>'browser') and
      (f->>'os' is null or os = f->>'os') and
      (f->>'lang' is null or lang = f->>'lang')
  ),
  v as (select * from fl where created_at >= p_from),
  pv as (select * from fl where created_at < p_from),
  ss as (  -- session rollups (current + previous) from the filtered views
    select sid, min(created_at) st, count(*) n, sum(duration_ms) dur, bool_or(duration_ms is not null) has_dur,
      (array_agg(path order by created_at))[1] entry, (array_agg(path order by created_at desc))[1] exit_page,
      min(created_at) >= p_from as cur
    from fl group by sid
  ),
  firsts as (select visitor, min(created_at) first_seen from page_views where visitor in (select distinct visitor from v) group by visitor),
  tot as (
    select
      (select count(*) from v) views, (select count(distinct visitor) from v) visitors, (select count(*) from ss where cur) sessions,
      (select count(*) from pv) p_views, (select count(distinct visitor) from pv) p_visitors, (select count(*) from ss where not cur) p_sessions,
      (select round(100.0 * count(*) filter (where n = 1) / nullif(count(*),0)) from ss where cur) bounce,
      (select round(100.0 * count(*) filter (where n = 1) / nullif(count(*),0)) from ss where not cur) p_bounce,
      (select round(avg(dur) / 1000.0) from ss where cur and has_dur) duration,
      (select round(avg(dur) / 1000.0) from ss where not cur and has_dur) p_duration
  ),
  grid as (
    select g as t, row_number() over (order by g) i from generate_series(date_trunc(b, p_from at time zone tz), date_trunc(b, (p_to - interval '1 second') at time zone tz), ('1 ' || b)::interval) g
  ),
  pgrid as (
    select g as t, row_number() over (order by g) i from generate_series(date_trunc(b, (p_from - span) at time zone tz), date_trunc(b, (p_from - interval '1 second') at time zone tz), ('1 ' || b)::interval) g
  ),
  vb as (select date_trunc(b, created_at at time zone tz) t, count(*) views, count(distinct visitor) visitors from fl group by 1),
  sb as (select date_trunc(b, st at time zone tz) t, count(*) sessions, round(100.0 * count(*) filter (where n = 1) / nullif(count(*),0)) bounce, round(avg(dur) filter (where has_dur) / 1000.0) duration from ss group by 1),
  series as (
    select jsonb_agg(jsonb_build_object('t', to_char(grid.t, 'YYYY-MM-DD"T"HH24:MI'),
      'views', coalesce(vb.views,0), 'visitors', coalesce(vb.visitors,0), 'sessions', coalesce(sb.sessions,0), 'bounce', sb.bounce, 'duration', sb.duration,
      'p_t', to_char(pgrid.t, 'YYYY-MM-DD"T"HH24:MI'), 'p_views', coalesce(pvb.views,0), 'p_visitors', coalesce(pvb.visitors,0), 'p_sessions', coalesce(psb.sessions,0), 'p_bounce', psb.bounce, 'p_duration', psb.duration
    ) order by grid.i) j
    from grid left join vb on vb.t = grid.t left join sb on sb.t = grid.t
      left join pgrid on pgrid.i = grid.i left join vb pvb on pvb.t = pgrid.t left join sb psb on psb.t = pgrid.t
  )
  select jsonb_build_object(
    'totals', (select to_jsonb(tot) from tot),
    'series', coalesce((select j from series), '[]'::jsonb),
    'new_visitors', (select count(*) from firsts where first_seen >= p_from),
    'returning_visitors', (select count(*) from firsts where first_seen < p_from),
    'pages', coalesce((select jsonb_agg(x order by x.views desc) from (
        select path k, max(title) title, count(*) views, count(distinct visitor) visitors,
          round(avg(duration_ms) / 1000.0) time, round(avg(scroll)) scroll
        from v group by path order by count(*) desc limit 100) x), '[]'::jsonb),
    'entry', coalesce((select jsonb_agg(x order by x.views desc) from (
        select entry k, count(*) views, round(100.0 * count(*) filter (where n = 1) / count(*)) bounce from ss where cur group by entry order by count(*) desc limit 50) x), '[]'::jsonb),
    'exit', coalesce((select jsonb_agg(x order by x.views desc) from (
        select exit_page k, count(*) views from ss where cur group by exit_page order by count(*) desc limit 50) x), '[]'::jsonb),
    'channels', coalesce((select jsonb_agg(x order by x.views desc) from (
        select channel k, count(distinct visitor) views, count(*) pageviews from v group by 1) x), '[]'::jsonb),
    'sources', coalesce((select jsonb_agg(x order by x.views desc) from (
        select coalesce(nullif(ref_host,''),'Direct') k, max(channel) channel, count(distinct visitor) views, count(*) pageviews from v group by 1 order by 3 desc limit 50) x), '[]'::jsonb),
    'campaigns', coalesce((select jsonb_agg(x order by x.views desc) from (
        select utm_campaign k, count(distinct visitor) views from v where utm_campaign is not null group by 1 order by 2 desc limit 50) x), '[]'::jsonb),
    'countries', coalesce((select jsonb_agg(x order by x.views desc) from (
        select coalesce(country,'Unknown') k, max(country_code) cc, count(distinct visitor) views from v group by 1 order by 3 desc limit 60) x), '[]'::jsonb),
    'regions', coalesce((select jsonb_agg(x order by x.views desc) from (
        select region k, max(country_code) cc, count(distinct visitor) views from v where region is not null group by 1 order by 3 desc limit 50) x), '[]'::jsonb),
    'cities', coalesce((select jsonb_agg(x order by x.views desc) from (
        select city k, max(region) region, max(country_code) cc, count(distinct visitor) views from v where city is not null group by 1 order by 4 desc limit 50) x), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(x order by x.views desc) from (select coalesce(device,'Unknown') k, count(distinct visitor) views from v group by 1) x), '[]'::jsonb),
    'browsers', coalesce((select jsonb_agg(x order by x.views desc) from (select coalesce(browser,'Unknown') k, count(distinct visitor) views from v group by 1) x), '[]'::jsonb),
    'os', coalesce((select jsonb_agg(x order by x.views desc) from (select coalesce(os,'Unknown') k, count(distinct visitor) views from v group by 1) x), '[]'::jsonb),
    'screens', coalesce((select jsonb_agg(x order by x.views desc) from (select screen k, count(distinct visitor) views from v where screen is not null group by 1 order by 2 desc limit 20) x), '[]'::jsonb),
    'langs', coalesce((select jsonb_agg(x order by x.views desc) from (select lang k, count(distinct visitor) views from v where lang is not null group by 1 order by 2 desc limit 20) x), '[]'::jsonb),
    'heatmap', coalesce((select jsonb_agg(jsonb_build_array(d, h, c)) from (
        select extract(isodow from created_at at time zone tz)::int d, extract(hour from created_at at time zone tz)::int h, count(*) c from v group by 1, 2) x), '[]'::jsonb),
    'events', coalesce((select jsonb_agg(x order by x.count desc) from (
        select e.name, count(*) count, count(distinct e.visitor) visitors from track_events e
        where e.created_at >= p_from and e.created_at < p_to and (f->>'page' is null or e.path = f->>'page')
          and (f = '{}'::jsonb or f ?& array['page'] and (select count(*) from jsonb_object_keys(f)) = 1 or e.session in (select sid from v))
        group by e.name order by 2 desc limit 30) x), '[]'::jsonb),
    'event_labels', coalesce((select jsonb_agg(x order by x.count desc) from (
        select e.name, e.label k, count(*) count, count(distinct e.visitor) visitors from track_events e
        where e.created_at >= p_from and e.created_at < p_to and e.label is not null and (f->>'page' is null or e.path = f->>'page')
          and (f = '{}'::jsonb or f ?& array['page'] and (select count(*) from jsonb_object_keys(f)) = 1 or e.session in (select sid from v))
        group by 1, 2 order by 3 desc limit 100) x), '[]'::jsonb),
    'forms', coalesce((select jsonb_agg(x order by x.count desc) from (
        select coalesce(form_name, 'Contact form') k, count(*) count from messages where created_at >= p_from and created_at < p_to group by 1) x), '[]'::jsonb)
  ) into r;
  return r;
end $$;
grant execute on function public.analytics_report(timestamptz, timestamptz, jsonb, text) to authenticated;

create or replace function public.analytics_live()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  with recent as (select *, coalesce(session, visitor) sid from page_views where created_at > now() - interval '30 minutes'),
  live as (select * from recent where created_at > now() - interval '5 minutes'),
  sess as (
    select coalesce(p.session, p.visitor) sid, min(p.visitor) visitor, min(p.created_at) st, max(p.created_at) last_at, count(*) n, sum(p.duration_ms) dur,
      jsonb_agg(jsonb_build_object('path', p.path, 'at', p.created_at, 'd', p.duration_ms) order by p.created_at) steps,
      (array_agg(coalesce(nullif(p.ref_host,''),'Direct') order by p.created_at))[1] source,
      (array_agg(p.city order by p.created_at))[1] city, (array_agg(p.country order by p.created_at))[1] country, (array_agg(p.country_code order by p.created_at))[1] cc,
      (array_agg(p.device order by p.created_at))[1] device, (array_agg(p.browser order by p.created_at))[1] browser, (array_agg(p.os order by p.created_at))[1] os
    from page_views p where p.created_at > now() - interval '48 hours' group by 1 order by max(p.created_at) desc limit 30
  )
  select jsonb_build_object(
    'now', now(),
    'live', (select count(distinct visitor) from live),
    'views_30', (select count(*) from recent),
    'visitors_30', (select count(distinct visitor) from recent),
    'minutes', coalesce((select jsonb_agg(jsonb_build_object('m', m, 'views', c)) from (
        select floor(extract(epoch from now() - created_at) / 60)::int m, count(*) c from recent group by 1) x), '[]'::jsonb),
    'pages', coalesce((select jsonb_agg(x order by x.views desc) from (select path k, count(distinct visitor) views from live group by 1 order by 2 desc limit 10) x), '[]'::jsonb),
    'places', coalesce((select jsonb_agg(x order by x.views desc) from (select coalesce(city, country, 'Unknown') k, max(country_code) cc, count(distinct visitor) views from live group by 1 order by 3 desc limit 10) x), '[]'::jsonb),
    'sessions', coalesce((select jsonb_agg(to_jsonb(s) || jsonb_build_object('is_new', not exists (select 1 from page_views o where o.visitor = s.visitor and o.created_at < s.st)) order by s.last_at desc) from sess s), '[]'::jsonb),
    'events', coalesce((select jsonb_agg(x order by x.created_at desc) from (select name, label, path, created_at from track_events order by created_at desc limit 15) x), '[]'::jsonb)
  ) into r;
  return r;
end $$;
grant execute on function public.analytics_live() to authenticated;
