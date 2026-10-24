create table if not exists public.page_drafts (
  page_id uuid primary key references public.pages(id) on delete cascade,
  page jsonb not null default '{}',
  sections jsonb not null default '[]',
  updated_at timestamptz not null default now()
);
alter table public.page_drafts enable row level security;
drop policy if exists page_drafts_admin on public.page_drafts;
create policy page_drafts_admin on public.page_drafts for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
