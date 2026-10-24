-- 007: detailed traffic-source attribution (WhatsApp, Facebook, Instagram, X, YouTube, ...)
alter table public.page_views add column if not exists source text;
alter table public.page_views add column if not exists channel text;
alter table public.page_views add column if not exists source_via text;
alter table public.page_views add column if not exists utm_content text;
alter table public.page_views add column if not exists utm_term text;
alter table public.page_views add column if not exists click_id text;
alter table public.page_views add column if not exists in_app text;
create index if not exists page_views_source_idx on public.page_views(source, created_at);

-- Known platforms. `t` is a host, an android-app package, a utm_source token or an in-app name.
create or replace function public.platform_of(t text, out name text, out kind text)
language plpgsql immutable as $$
declare x text := lower(trim(coalesce(t, '')));
begin
  x := regexp_replace(x, '^([a-z][a-z0-9+.-]*://)?(www\.|m\.|l\.|lm\.|mobile\.|web\.)?', '');
  x := regexp_replace(x, '[/?#].*$', '');
  name := null; kind := null;
  if x = '' then return; end if;
  select p.n, p.k into name, kind from (values
    (1,  'WhatsApp',      'messaging', '^(wa|whatsapp|whatsapp[ _-]?business|whatsapp[ _-]?(status|group|channel)|wa\.me|com\.whatsapp(\.w4b)?)$|(^|\.)whatsapp\.(com|net)$'),
    (2,  'Messenger',     'messaging', '^(messenger|fb[ _-]?messenger|com\.facebook\.orca|com\.facebook\.mlite)$|(^|\.)messenger\.com$'),
    (3,  'Facebook',      'social',    '^(fb|facebook|fb\.me|fb\.com|fb\.watch|com\.facebook\.(katana|lite))$|(^|\.)facebook\.com$'),
    (4,  'Instagram',     'social',    '^(ig|insta|instagram|instagram[ _-]?(bio|story|stories|reel|reels|post|dm)|com\.instagram\.android)$|(^|\.)instagram\.com$'),
    (5,  'Threads',       'social',    '^(threads|com\.instagram\.barcelona)$|(^|\.)threads\.(net|com)$'),
    (6,  'X (Twitter)',   'social',    '^(x|tw|twitter|t\.co|com\.twitter\.android)$|(^|\.)(twitter|x)\.com$'),
    (7,  'YouTube',       'video',     '^(yt|youtube|youtu\.be|youtube[ _-]?(shorts|video|description|channel)|com\.google\.android\.youtube)$|(^|\.)youtube\.com$'),
    (8,  'LinkedIn',      'social',    '^(li|linkedin|lnkd\.in|com\.linkedin\.android)$|(^|\.)linkedin\.com$'),
    (9,  'Telegram',      'messaging', '^(tg|telegram|t\.me|org\.telegram\.messenger(\.web)?|org\.thunderdog\.challegram)$|(^|\.)(telegram\.org|t\.me)$'),
    (10, 'TikTok',        'video',     '^(tiktok|tt|com\.zhiliaoapp\.musically|com\.ss\.android\.ugc\.trill)$|(^|\.)tiktok\.com$'),
    (11, 'Snapchat',      'social',    '^(snapchat|snap|com\.snapchat\.android)$|(^|\.)snapchat\.com$'),
    (12, 'Pinterest',     'social',    '^(pinterest|pin\.it|com\.pinterest)$|(^|\.)pinterest\.[a-z.]+$'),
    (13, 'Reddit',        'social',    '^(reddit|com\.reddit\.frontpage)$|(^|\.)reddit\.com$|^redd\.it$'),
    (14, 'Quora',         'social',    '^(quora|com\.quora\.android)$|(^|\.)quora\.com$'),
    (15, 'ShareChat',     'social',    '^(sharechat|moj|in\.mohalla\.sharechat)$|(^|\.)(sharechat|moj)\.(com|in)$'),
    (16, 'Discord',       'messaging', '^(discord|com\.discord)$|(^|\.)discord(app)?\.com$'),
    (17, 'Slack',         'messaging', '^(slack|com\.slack)$|(^|\.)slack\.com$'),
    (18, 'Microsoft Teams','messaging','^(teams|com\.microsoft\.teams)$|(^|\.)teams\.(microsoft|live)\.com$'),
    (19, 'Gmail',         'email',     '^(gmail|com\.google\.android\.gm)$|^mail\.google\.com$'),
    (20, 'Outlook',       'email',     '^(outlook|com\.microsoft\.office\.outlook)$|^outlook\.(live|office|office365)\.com$'),
    (21, 'Yahoo Mail',    'email',     '^mail\.yahoo\.com$'),
    (22, 'ChatGPT',       'ai',        '^(chatgpt|chatgpt\.com|openai|com\.openai\.chatgpt)$|(^|\.)(chatgpt\.com|openai\.com)$'),
    (23, 'Perplexity',    'ai',        '^(perplexity|ai\.perplexity\.android)$|(^|\.)perplexity\.ai$'),
    (24, 'Gemini',        'ai',        '^(gemini|bard)$|^(gemini|bard)\.google\.com$'),
    (25, 'Copilot',       'ai',        '^copilot$|^copilot\.microsoft\.com$|^edgeservices\.bing\.com$'),
    (26, 'Claude',        'ai',        '^claude$|(^|\.)claude\.ai$'),
    (27, 'DeepSeek',      'ai',        '^deepseek$|(^|\.)deepseek\.com$'),
    (28, 'Google Maps',   'search',    '^(google[ _-]?maps|gmaps|maps\.app\.goo\.gl|com\.google\.android\.apps\.maps)$|^maps\.google\.[a-z.]+$'),
    (29, 'Google Business Profile', 'search', '^(gmb|gbp|google[ _-]?(my[ _-]?)?business([ _-]?profile)?)$|^business\.google\.com$'),
    (30, 'Google',        'search',    '^(google|com\.google\.android\.googlequicksearchbox|google\.android|goo\.gl)$|(^|\.)google\.[a-z]{2,3}(\.[a-z]{2})?$'),
    (31, 'Bing',          'search',    '^(bing)$|(^|\.)bing\.com$'),
    (32, 'DuckDuckGo',    'search',    '^(duckduckgo|ddg)$|(^|\.)duckduckgo\.com$'),
    (33, 'Yahoo',         'search',    '^yahoo$|(^|\.)yahoo\.(com|co\.[a-z]+)$'),
    (34, 'Yandex',        'search',    '^yandex$|(^|\.)yandex\.[a-z.]+$|^ya\.ru$'),
    (35, 'Baidu',         'search',    '^baidu$|(^|\.)baidu\.com$'),
    (36, 'Ecosia',        'search',    '^ecosia$|(^|\.)ecosia\.org$'),
    (37, 'Brave Search',  'search',    '^search\.brave\.com$'),
    (38, 'Naver',         'search',    '(^|\.)naver\.com$'),
    (39, 'Startpage',     'search',    '(^|\.)startpage\.com$'),
    (40, 'Qwant',         'search',    '(^|\.)qwant\.com$'),
    (41, 'GitHub',        'referral',  '^github$|(^|\.)github\.com$'),
    (42, 'Medium',        'social',    '^medium$|(^|\.)medium\.com$'),
    (43, 'LINE',          'messaging', '^(line|jp\.naver\.line\.android)$|(^|\.)line\.me$'),
    (44, 'Signal',        'messaging', '^(signal|org\.thoughtcrime\.securesms)$'),
    (45, 'SMS',           'messaging', '^(sms|text|imessage|com\.google\.android\.apps\.messaging)$'),
    (46, 'QR code',       'offline',   '^(qr|qrcode|qr[ _-]?code|poster|flyer|banner|visiting[ _-]?card|print)$'),
    (47, 'Newsletter',    'email',     '^(newsletter|mailchimp|substack)$'),
    (50, 'Email',         'email',     '^(email|e-mail|mail)$'),
    (48, 'Copied link',   'referral',  '^(copied[ _-]?link|copy[ _-]?link)$'),
    (49, 'Phone share sheet', 'referral', '^(share[ _-]?sheet|native[ _-]?share)$')
  ) as p(o, n, k, re) where x ~ p.re order by p.o limit 1;
  if name is null then
    -- unknown: keep a readable host as the name
    if x ~ '^[a-z0-9-]+(\.[a-z0-9-]+)+$' and x !~ '^(com|org|in|net)\.[a-z0-9_.]+\.[a-z0-9_]+$' then name := x; kind := 'referral';
    elsif x ~ '^[a-z][a-z0-9_]*(\.[a-z0-9_]+){2,}$' then name := 'Android app (' || x || ')'; kind := 'referral';
    else name := initcap(replace(replace(x, '_', ' '), '-', ' ')); kind := 'referral'; end if;
  end if;
end $$;

create or replace function public.classify_source(p_referrer text, p_ref_host text, p_utm text, p_medium text, p_click text, p_app text,
  out source text, out channel text, out via text)
language plpgsql immutable as $$
declare pn text; pk text; m text := lower(coalesce(p_medium, '')); paid boolean;
begin
  paid := m ~ '(cpc|ppc|paid|ads?$|display|cpm|cpv|sponsored|boost|promoted)';
  if nullif(trim(coalesce(p_utm, '')), '') is not null then
    select name, kind into pn, pk from platform_of(p_utm);
    via := case when m = 'share' then 'Share button' else 'Tagged link' end;
  elsif p_click is not null then
    pk := null;
    case p_click
      when 'gclid', 'gbraid', 'wbraid', 'dclid' then pn := 'Google'; pk := 'search'; paid := true;
      when 'msclkid' then pn := 'Bing'; pk := 'search'; paid := true;
      when 'fbclid' then
        if coalesce(p_app, '') = 'Instagram' or coalesce(p_ref_host, '') ~ 'instagram' then pn := 'Instagram'; else pn := 'Facebook'; end if; pk := 'social';
      when 'igshid' then pn := 'Instagram'; pk := 'social';
      when 'ttclid' then pn := 'TikTok'; pk := 'video'; paid := true;
      when 'twclid' then pn := 'X (Twitter)'; pk := 'social'; paid := true;
      when 'li_fat_id' then pn := 'LinkedIn'; pk := 'social'; paid := true;
      when 'sccid' then pn := 'Snapchat'; pk := 'social'; paid := true;
      when 'epik' then pn := 'Pinterest'; pk := 'social'; paid := true;
      when 'rdt_cid' then pn := 'Reddit'; pk := 'social'; paid := true;
      when 'yclid' then pn := 'Yandex'; pk := 'search'; paid := true;
      when 'srsltid' then pn := 'Google'; pk := 'search';
      when 'mc_cid' then pn := 'Newsletter'; pk := 'email';
      else pn := null;
    end case;
    via := 'Click ID';
    if pn is null and nullif(p_ref_host, '') is not null then select name, kind into pn, pk from platform_of(p_ref_host); via := 'Referrer'; end if;
  elsif nullif(p_ref_host, '') is not null then
    select name, kind into pn, pk from platform_of(p_ref_host);
    via := case when p_referrer ~* '^android-app://' then 'Android app' else 'Referrer' end;
  elsif nullif(p_app, '') is not null and p_app <> 'Android WebView' then
    select name, kind into pn, pk from platform_of(p_app);
    via := 'In-app browser';
  end if;

  if pn is null then source := 'Direct'; channel := 'Direct'; via := case when p_app = 'Android WebView' then 'Unknown app' else 'No referrer' end; return; end if;
  source := pn;
  channel := case
    when m ~ '(email|newsletter|e-mail)' or pk = 'email' then 'Email'
    when paid and pk = 'search' then 'Paid Search'
    when paid then 'Paid Social'
    when pk = 'search' then 'Organic Search'
    when pk = 'social' then 'Organic Social'
    when pk = 'video' then 'Organic Video'
    when pk = 'messaging' then 'Messaging'
    when pk = 'ai' then 'AI Assistants'
    when pk = 'offline' then 'Offline / QR'
    else 'Referral' end;
end $$;

create or replace function public.page_views_classify() returns trigger language plpgsql as $$
declare c record;
begin
  if new.source is null then
    select * into c from public.classify_source(new.referrer, new.ref_host, new.utm_source, new.utm_medium, new.click_id, new.in_app);
    new.source := c.source; new.channel := c.channel; new.source_via := c.via;
  end if;
  return new;
end $$;
drop trigger if exists page_views_classify on public.page_views;
create trigger page_views_classify before insert on public.page_views for each row execute function public.page_views_classify();

-- Backfill: classify each view, then give every view in a visit the visit's first source.
update public.page_views pv set source = c.source, channel = c.channel, source_via = c.via
from (select id, (public.classify_source(referrer, ref_host, utm_source, utm_medium, null, null)).* from public.page_views) c
where c.id = pv.id and pv.source is null;
with firsts as (
  select distinct on (coalesce(session, visitor)) coalesce(session, visitor) sid, source, channel, source_via
  from public.page_views order by coalesce(session, visitor), created_at
)
update public.page_views pv set source = f.source, channel = f.channel, source_via = f.source_via
from firsts f where coalesce(pv.session, pv.visitor) = f.sid and pv.source is distinct from f.source and pv.source = 'Direct';

-- report + live now use the stored source/channel
create or replace function public.analytics_report(p_from timestamptz, p_to timestamptz, p_filters jsonb default '{}'::jsonb, p_bucket text default 'day')
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb; span interval := p_to - p_from; f jsonb := coalesce(p_filters, '{}'::jsonb);
  b text := case when p_bucket in ('hour','day','week','month') then p_bucket else 'day' end;
  tz text := 'Asia/Kolkata';
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  with base as (
    select pv.*, coalesce(pv.session, pv.visitor) as sid
    from page_views pv where pv.created_at >= p_from - span and pv.created_at < p_to
  ),
  fl as (
    select * from base where
      (f->>'page' is null or path = f->>'page') and
      (f->>'source' is null or coalesce(source,'Direct') = f->>'source') and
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
        select coalesce(source,'Direct') k, max(channel) channel, max(ref_host) host, count(distinct visitor) views, count(*) pageviews from v group by 1 order by 4 desc limit 50) x), '[]'::jsonb),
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
      (array_agg(coalesce(p.source,'Direct') order by p.created_at))[1] source, (array_agg(p.channel order by p.created_at))[1] channel, (array_agg(p.source_via order by p.created_at))[1] via,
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

-- Detailed acquisition report: per platform, channel, campaign, referring URL and landing page.
create or replace function public.analytics_sources(p_from timestamptz, p_to timestamptz, p_filters jsonb default '{}'::jsonb, p_bucket text default 'day')
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb; span interval := p_to - p_from; f jsonb := coalesce(p_filters, '{}'::jsonb);
  b text := case when p_bucket in ('hour','day','week','month') then p_bucket else 'day' end;
  tz text := 'Asia/Kolkata';
begin
  if not public.is_admin() then raise exception 'not allowed'; end if;
  with fl as (
    select pv.*, coalesce(pv.session, pv.visitor) sid, coalesce(pv.source, 'Direct') src, coalesce(pv.channel, 'Direct') ch from page_views pv
    where pv.created_at >= p_from - span and pv.created_at < p_to and
      (f->>'page' is null or path = f->>'page') and
      (f->>'source' is null or coalesce(source,'Direct') = f->>'source') and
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
  ss as (
    select sid, min(visitor) visitor, min(created_at) st, count(*) n, sum(duration_ms) dur, bool_or(duration_ms is not null) has_dur,
      (array_agg(src order by created_at))[1] src, (array_agg(ch order by created_at))[1] ch, (array_agg(source_via order by created_at))[1] via,
      (array_agg(path order by created_at))[1] landing, (array_agg(ref_host order by created_at))[1] host, (array_agg(referrer order by created_at))[1] referrer,
      (array_agg(in_app order by created_at))[1] app, (array_agg(device order by created_at))[1] device,
      (array_agg(utm_campaign order by created_at))[1] campaign, (array_agg(utm_medium order by created_at))[1] medium,
      (array_agg(utm_content order by created_at))[1] content, (array_agg(utm_term order by created_at))[1] term,
      min(created_at) >= p_from cur
    from fl group by sid
  ),
  goals as (
    select session sid, count(*) n from track_events
    where created_at >= p_from - span and created_at < p_to and name in ('Phone call', 'WhatsApp click', 'Email click', 'Form submitted') and session is not null
    group by 1
  ),
  s as (select ss.*, coalesce(g.n, 0) > 0 conv from ss left join goals g on g.sid = ss.sid),
  plat as (
    select src k, max(ch) channel,
      count(distinct visitor) filter (where cur) visitors, count(*) filter (where cur) sessions, sum(n) filter (where cur) views,
      round(100.0 * count(*) filter (where cur and n = 1) / nullif(count(*) filter (where cur), 0)) bounce,
      round(avg(dur) filter (where cur and has_dur) / 1000.0) duration,
      round(avg(n) filter (where cur), 1) depth,
      count(*) filter (where cur and conv) conversions,
      count(distinct visitor) filter (where not cur) p_visitors, count(*) filter (where not cur) p_sessions,
      count(*) filter (where cur and device = 'Mobile') mobile
    from s group by src
  ),
  via as (select src, via, count(*) n from s where cur group by 1, 2),
  land as (select src, landing, count(*) n, row_number() over (partition by src order by count(*) desc) rk from s where cur group by 1, 2),
  top6 as (select k from plat where sessions > 0 order by sessions desc limit 6),
  grid as (select g as t from generate_series(date_trunc(b, p_from at time zone tz), date_trunc(b, (p_to - interval '1 second') at time zone tz), ('1 ' || b)::interval) g),
  sb as (select date_trunc(b, st at time zone tz) t, case when src in (select k from top6) then src else 'Other' end k, count(*) n from s where cur group by 1, 2)
  select jsonb_build_object(
    'platforms', coalesce((select jsonb_agg(to_jsonb(p) || jsonb_build_object(
        'via', coalesce((select jsonb_object_agg(coalesce(v.via, 'Unknown'), v.n) from via v where v.src = p.k), '{}'::jsonb),
        'landing', coalesce((select jsonb_agg(jsonb_build_object('k', l.landing, 'n', l.n) order by l.n desc) from land l where l.src = p.k and l.rk <= 5), '[]'::jsonb)
      ) order by p.sessions desc, p.p_sessions desc) from plat p), '[]'::jsonb),
    'channels', coalesce((select jsonb_agg(x order by x.sessions desc) from (
        select ch k, count(distinct visitor) filter (where cur) visitors, count(*) filter (where cur) sessions, count(*) filter (where not cur) p_sessions,
          count(*) filter (where cur and conv) conversions, round(100.0 * count(*) filter (where cur and n = 1) / nullif(count(*) filter (where cur), 0)) bounce
        from s group by ch) x where x.sessions > 0 or x.p_sessions > 0), '[]'::jsonb),
    'series', coalesce((select jsonb_agg(jsonb_build_object('t', to_char(grid.t, 'YYYY-MM-DD"T"HH24:MI'),
        'v', coalesce((select jsonb_object_agg(sb.k, sb.n) from sb where sb.t = grid.t), '{}'::jsonb)) order by grid.t) from grid), '[]'::jsonb),
    'top', coalesce((select jsonb_agg(k) from top6), '[]'::jsonb),
    'campaigns', coalesce((select jsonb_agg(x order by x.sessions desc) from (
        select campaign k, src source, coalesce(medium, '') medium, coalesce(content, '') content, coalesce(term, '') term,
          count(distinct visitor) visitors, count(*) sessions, sum(n) views, count(*) filter (where conv) conversions
        from s where cur and campaign is not null group by 1, 2, 3, 4, 5 order by 7 desc limit 100) x), '[]'::jsonb),
    'referrers', coalesce((select jsonb_agg(x order by x.sessions desc) from (
        select regexp_replace(regexp_replace(referrer, '^[a-z-]+://(www\.)?', ''), '[?#].*$', '') k, max(src) source,
          count(distinct visitor) visitors, count(*) sessions, count(*) filter (where conv) conversions
        from s where cur and coalesce(referrer, '') <> '' and host is not null group by 1 order by 4 desc limit 100) x), '[]'::jsonb),
    'apps', coalesce((select jsonb_agg(x order by x.sessions desc) from (
        select app k, count(*) sessions, count(distinct visitor) visitors from s where cur and app is not null group by 1) x), '[]'::jsonb),
    'landing', coalesce((select jsonb_agg(x order by x.sessions desc) from (
        select landing k, src source, count(*) sessions, count(*) filter (where conv) conversions from s where cur group by 1, 2 order by 3 desc limit 100) x), '[]'::jsonb),
    'totals', (select jsonb_build_object('sessions', count(*) filter (where cur), 'p_sessions', count(*) filter (where not cur),
        'visitors', count(distinct visitor) filter (where cur), 'conversions', count(*) filter (where cur and conv),
        'direct', count(*) filter (where cur and src = 'Direct'), 'tagged', count(*) filter (where cur and via in ('Tagged link', 'Share button'))) from s)
  ) into r;
  return r;
end $$;
grant execute on function public.analytics_sources(timestamptz, timestamptz, jsonb, text) to authenticated;
