import 'server-only';
import { unstable_cache } from 'next/cache';
import { createPublicClient } from './supabase/admin';
import type { Page, Post, Section, Settings, Job, FormDef } from './types';
import { DEFAULT_SETTINGS } from './defaults';

const opts = { tags: ['site'], revalidate: 3600 };

export const getSettings = unstable_cache(async (): Promise<Settings> => {
  const { data } = await createPublicClient().from('site_settings').select('data').eq('id', 1).maybeSingle();
  return mergeDeep(DEFAULT_SETTINGS, data?.data || {});
}, ['settings'], opts);

export const getNavPages = unstable_cache(async (): Promise<Page[]> => {
  const { data } = await createPublicClient().from('pages').select('*').eq('published', true).order('position');
  return (data || []) as Page[];
}, ['nav-pages'], opts);

export const getPage = unstable_cache(async (slug: string): Promise<{ page: Page; sections: Section[] } | null> => {
  const sb = createPublicClient();
  const { data: page } = await sb.from('pages').select('*').eq('slug', slug).eq('published', true).maybeSingle();
  if (!page) return null;
  const { data: sections } = await sb.from('sections').select('*').eq('page_id', page.id).eq('visible', true).order('position');
  return { page: page as Page, sections: (sections || []) as Section[] };
}, ['page'], opts);

export const getPosts = unstable_cache(async (limit = 50): Promise<Post[]> => {
  const { data } = await createPublicClient().from('posts').select('id,slug,title,excerpt,cover_url,author,tags,published,published_at,created_at,updated_at,content,format,featured,reading_minutes').eq('published', true).lte('published_at', new Date().toISOString()).order('published_at', { ascending: false }).limit(limit);
  return (data || []) as Post[];
}, ['posts'], opts);

export const getPost = unstable_cache(async (slug: string): Promise<Post | null> => {
  const { data } = await createPublicClient().from('posts').select('*').eq('slug', slug).eq('published', true).lte('published_at', new Date().toISOString()).maybeSingle();
  return (data as Post) || null;
}, ['post'], opts);

export const getForm = unstable_cache(async (id: string): Promise<FormDef | null> => {
  if (!id) return null;
  const { data } = await createPublicClient().from('forms').select('*').eq('id', id).maybeSingle();
  return (data as FormDef) || null;
}, ['form'], opts);

export const getJobs = unstable_cache(async (): Promise<Job[]> => {
  const { data } = await createPublicClient().from('jobs').select('*').eq('published', true).order('position').order('created_at', { ascending: false });
  return (data || []) as Job[];
}, ['jobs'], opts);

export const getJob = unstable_cache(async (slug: string): Promise<Job | null> => {
  const { data } = await createPublicClient().from('jobs').select('*').eq('slug', slug).eq('published', true).maybeSingle();
  return (data as Job) || null;
}, ['job'], opts);

export function mergeDeep(a: any, b: any): any {
  if (Array.isArray(b)) return b;
  if (b && typeof b === 'object' && a && typeof a === 'object' && !Array.isArray(a)) {
    const out: any = { ...a };
    for (const k of Object.keys(b)) out[k] = mergeDeep(a[k], b[k]);
    return out;
  }
  return b === undefined ? a : b;
}
