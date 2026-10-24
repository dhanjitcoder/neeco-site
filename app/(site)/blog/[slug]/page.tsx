/* eslint-disable @next/next/no-img-element */
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { marked } from 'marked';
import { ArrowLeft } from 'lucide-react';
import { getPost, getPosts } from '@/lib/content';
import { PostCard } from '@/components/site/Sections';
import PostActions from '@/components/site/PostActions';
export const revalidate = 3600;
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await getPost(params.slug);
  if (!p) return {};
  const d = p.seo_description || p.excerpt || undefined;
  return { title: p.seo_title || p.title, description: d, openGraph: { type: 'article', title: p.seo_title || p.title, description: d, publishedTime: p.published_at || undefined, modifiedTime: p.updated_at, authors: p.author ? [p.author] : undefined, tags: p.tags, images: p.cover_url ? [p.cover_url] : undefined }, alternates: { canonical: `/blog/${p.slug}` } };
}
function renderBody(p: { content: string; format?: string }) {
  const raw = p.format === 'html' ? p.content || '' : (marked.parse(p.content || '', { async: false }) as string);
  const used = new Set<string>();
  return raw.replace(/<(h[234])([^>]*)>([\s\S]*?)<\/\1>/g, (m, tag, attrs, inner) => {
    if (/\sid=/.test(attrs)) return m;
    let id = inner.replace(/<[^>]+>/g, '').toLowerCase().replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'section';
    while (used.has(id)) id += '-';
    used.add(id);
    return `<${tag}${attrs} id="${id}">${inner}</${tag}>`;
  }).replace(/<img(?![^>]*loading=)/g, '<img loading="lazy" decoding="async"');
}

export default async function PostPage({ params }: { params: { slug: string } }) {
  const p = await getPost(params.slug);
  if (!p) notFound();
  const url = `https://www.neeco.live/blog/${p.slug}`;
  const more = (await getPosts(4)).filter((x) => x.id !== p.id).slice(0, 3);
  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.seo_description || p.excerpt || undefined, image: p.cover_url || undefined, datePublished: p.published_at, dateModified: p.updated_at, author: { '@type': 'Organization', name: p.author || 'NeecoTech' }, mainEntityOfPage: `https://www.neeco.live/blog/${p.slug}` }) }} />
      <header className="relative overflow-hidden bg-night py-16 text-white sm:py-24">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[50rem] -translate-x-1/2 rounded-full bg-primary/30 blur-3xl" />
        <div className="container-x relative max-w-3xl">
          <Link href="/blog" className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white"><ArrowLeft className="h-4 w-4" />All posts</Link>
          <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-white/60">
            {p.tags?.map((t) => <span key={t} className="rounded-full bg-white/10 px-3 py-1 text-white">{t}</span>)}
            {p.published_at ? <time>{new Date(p.published_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</time> : null}
            {p.author ? <span>· {p.author}</span> : null}
            {p.reading_minutes ? <span>· {p.reading_minutes} min read</span> : null}
          </div>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-5xl">{p.title}</h1>
          {p.excerpt ? <p className="mt-5 text-lg text-white/70">{p.excerpt}</p> : null}
        </div>
      </header>
      <div className="container-x max-w-3xl py-14">
        {p.cover_url ? <img src={p.cover_url} alt={p.title} className="mb-10 w-full rounded-theme shadow-xl" /> : null}
        <div className="mb-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-6"><PostActions postId={p.id} title={p.title} url={url} /></div>
        <div className="prose-site" dangerouslySetInnerHTML={{ __html: renderBody(p) }} />
        <PostActions postId={p.id} title={p.title} url={url} variant="end" />
      </div>
      {more.length ? (
        <section className="bg-slate-50 py-16"><div className="container-x"><h2 className="mb-8 text-2xl font-extrabold">More from the blog</h2><div className="grid gap-7 md:grid-cols-3">{more.map((m) => <PostCard key={m.id} p={m} />)}</div></div></section>
      ) : null}
    </article>
  );
}
