-- 006: blog likes + shares (written only by the server with the service role)
create table if not exists public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  visitor text not null,
  created_at timestamptz not null default now(),
  primary key (post_id, visitor)
);
create table if not exists public.post_stats (
  post_id uuid primary key references public.posts(id) on delete cascade,
  likes integer not null default 0,
  shares integer not null default 0
);
create table if not exists public.post_shares (
  id bigint generated always as identity primary key,
  post_id uuid not null references public.posts(id) on delete cascade,
  channel text not null,
  visitor text,
  created_at timestamptz not null default now()
);
create index if not exists post_shares_post_idx on public.post_shares(post_id, created_at desc);
alter table public.post_likes enable row level security;
alter table public.post_stats enable row level security;
alter table public.post_shares enable row level security;
drop policy if exists post_stats_read on public.post_stats;
create policy post_stats_read on public.post_stats for select using (true);
drop policy if exists post_likes_admin on public.post_likes;
create policy post_likes_admin on public.post_likes for select to authenticated using ((select public.is_admin()));
drop policy if exists post_shares_admin on public.post_shares;
create policy post_shares_admin on public.post_shares for select to authenticated using ((select public.is_admin()));

create or replace function public.post_react(p_post uuid, p_visitor text, p_action text, p_channel text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare liked boolean; n int;
begin
  if not exists (select 1 from posts where id = p_post and published) then raise exception 'not found'; end if;
  insert into post_stats(post_id) values (p_post) on conflict do nothing;
  if p_action = 'like' then
    insert into post_likes(post_id, visitor) values (p_post, p_visitor) on conflict do nothing;
    get diagnostics n = row_count;
    if n > 0 then update post_stats set likes = likes + 1 where post_id = p_post; end if;
  elsif p_action = 'unlike' then
    delete from post_likes where post_id = p_post and visitor = p_visitor;
    get diagnostics n = row_count;
    if n > 0 then update post_stats set likes = greatest(0, likes - 1) where post_id = p_post; end if;
  elsif p_action = 'share' then
    insert into post_shares(post_id, channel, visitor) values (p_post, left(coalesce(p_channel,'other'), 30), p_visitor);
    update post_stats set shares = shares + 1 where post_id = p_post;
  end if;
  select exists (select 1 from post_likes where post_id = p_post and visitor = p_visitor) into liked;
  return (select jsonb_build_object('likes', likes, 'shares', shares, 'liked', liked) from post_stats where post_id = p_post);
end $$;
revoke execute on function public.post_react(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.post_react(uuid, text, text, text) to service_role;
