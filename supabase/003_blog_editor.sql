alter table public.posts add column if not exists format text not null default 'markdown';
alter table public.posts add column if not exists seo_title text;
alter table public.posts add column if not exists seo_description text;
alter table public.posts add column if not exists featured boolean not null default false;
alter table public.posts add column if not exists reading_minutes int;
