import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { marked } from 'marked';
import { ArrowLeft, Briefcase, Clock, MapPin, Wallet, CalendarDays, Building2 } from 'lucide-react';
import { getForm, getJob, getSettings } from '@/lib/content';
import DynamicForm from '@/components/site/DynamicForm';
import { Icon } from '@/lib/icons';

export const revalidate = 3600;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const j = await getJob(params.slug);
  if (!j) return {};
  return { title: `${j.title} — Careers`, description: j.summary || undefined, alternates: { canonical: `/careers/${j.slug}` } };
}

export default async function JobPage({ params }: { params: { slug: string } }) {
  const [job, s] = await Promise.all([getJob(params.slug), getSettings()]);
  if (!job) notFound();
  const form = await getForm(job.form_id || s.careers?.default_form || '');
  const closed = job.closes_on ? new Date(job.closes_on + 'T23:59:59+05:30') < new Date() : false;
  const meta = [
    job.department && { i: Building2, t: job.department }, job.location && { i: MapPin, t: job.location }, job.employment_type && { i: Briefcase, t: job.employment_type },
    job.experience && { i: Clock, t: job.experience }, job.salary && { i: Wallet, t: job.salary },
    job.closes_on && { i: CalendarDays, t: `Apply by ${new Date(job.closes_on).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}` },
  ].filter(Boolean) as { i: any; t: string }[];
  const ld = {
    '@context': 'https://schema.org', '@type': 'JobPosting', title: job.title, description: marked.parse(job.description || job.summary || '', { async: false }),
    datePosted: job.created_at, validThrough: job.closes_on || undefined, employmentType: (job.employment_type || '').toUpperCase().replace(/[^A-Z]/g, '_') || undefined,
    hiringOrganization: { '@type': 'Organization', name: s.brand?.name, sameAs: s.seo?.site_url },
    jobLocation: { '@type': 'Place', address: { '@type': 'PostalAddress', streetAddress: s.contact?.address, addressRegion: 'Assam', addressCountry: 'IN' } },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <section className="sec relative overflow-hidden bg-night py-16 text-white sm:py-20">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-[50rem] -translate-x-1/2 rounded-full bg-primary/30 blur-3xl" />
        <div className="container-x relative">
          <Link href="/careers" className="inline-flex items-center gap-2 text-sm font-medium text-white/70 hover:text-white"><ArrowLeft className="h-4 w-4" />All openings</Link>
          <h1 className="mt-5 max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl">{job.title}</h1>
          {job.summary ? <p className="mt-4 max-w-2xl text-lg text-white/70">{job.summary}</p> : null}
          <div className="mt-6 flex flex-wrap gap-2">{meta.map((m, k) => <span key={k} className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-sm"><m.i className="h-4 w-4 text-accent" />{m.t}</span>)}</div>
          {!closed ? <a href="#apply" className="btn-light mt-8">Apply now<Icon name="ArrowDown" className="h-4 w-4" /></a> : null}
        </div>
      </section>
      <section className="sec bg-white py-16 sm:py-20">
        <div className="container-x grid gap-12 lg:grid-cols-[1.1fr_0.9fr]">
          <article className="prose-site" dangerouslySetInnerHTML={{ __html: marked.parse(job.description || '', { async: false }) as string }} />
          <aside id="apply" className="scroll-mt-28 lg:sticky lg:top-28 lg:self-start">
            <h2 className="text-2xl font-extrabold text-ink">{s.careers?.apply_heading || 'Apply for this role'}</h2>
            {s.careers?.apply_text ? <p className="mt-2 text-slate-600">{s.careers.apply_text}</p> : null}
            <div className="mt-6">
              {closed ? <p className="card p-6 text-slate-600">Applications for this role have closed.</p>
                : form ? <DynamicForm form={form} extra={{ job: job.title }} submitIcon={form.settings?.submit?.icon ? <Icon name={form.settings.submit.icon} className="h-4 w-4" /> : undefined} />
                : <p className="card p-6 text-slate-600">Email your CV to <a className="font-semibold text-primary" href={`mailto:${s.contact?.email}?subject=${encodeURIComponent('Application: ' + job.title)}`}>{s.contact?.email}</a>.</p>}
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
