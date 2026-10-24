create table if not exists public.forms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  fields jsonb not null default '[]'::jsonb,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.forms enable row level security;
drop policy if exists forms_read on public.forms;
create policy forms_read on public.forms for select using (true);
drop policy if exists forms_write on public.forms;
create policy forms_write on public.forms for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

alter table public.messages alter column message drop not null;
alter table public.messages add column if not exists form_id uuid references public.forms(id) on delete set null;
alter table public.messages add column if not exists form_name text;
alter table public.messages add column if not exists data jsonb;
alter table public.messages add column if not exists files jsonb;

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  department text,
  location text,
  employment_type text,
  experience text,
  salary text,
  summary text,
  description text,
  form_id uuid references public.forms(id) on delete set null,
  closes_on date,
  published boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.jobs enable row level security;
drop policy if exists jobs_read on public.jobs;
create policy jobs_read on public.jobs for select using (published or (select public.is_admin()));
drop policy if exists jobs_write on public.jobs;
create policy jobs_write on public.jobs for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

insert into storage.buckets (id, name, public, file_size_limit) values ('submissions','submissions',false, 10485760) on conflict (id) do nothing;
drop policy if exists subs_admin_read on storage.objects;
create policy subs_admin_read on storage.objects for select to authenticated using (bucket_id = 'submissions' and (select public.is_admin()));
drop policy if exists subs_admin_delete on storage.objects;
create policy subs_admin_delete on storage.objects for delete to authenticated using (bucket_id = 'submissions' and (select public.is_admin()));
