import { getNavPages, getSettings } from '@/lib/content';
import Header from '@/components/site/Header';
import Footer from '@/components/site/Footer';
import Tracker from '@/components/site/Tracker';
import Reveal from '@/components/site/Reveal';
import { MessageCircle } from 'lucide-react';
import SiteButton from '@/components/site/Button';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [s, pages] = await Promise.all([getSettings(), getNavPages()]);
  const nav = pages.filter((p) => p.show_in_nav).map((p) => ({ label: p.nav_label || p.title, href: '/' + p.slug }));
  const c = s.contact || {};
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'LocalBusiness', name: s.brand?.name, url: s.seo?.site_url, telephone: c.phone, email: c.email,
    image: s.seo?.og_image || undefined, description: s.seo?.description, address: { '@type': 'PostalAddress', streetAddress: c.address, addressCountry: 'IN' },
  };
  return (
    <>
      {s.advanced?.head_html ? <div hidden dangerouslySetInnerHTML={{ __html: s.advanced.head_html }} /> : null}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Header settings={s} nav={nav} cta={s.header?.cta?.label ? <SiteButton b={{ size: 'md', ...s.header.cta }} /> : null} ctaMobile={s.header?.cta?.label ? <SiteButton b={{ size: 'md', ...s.header.cta }} /> : null} />
      <main>{children}</main>
      <Footer settings={s} nav={nav} />
      {c.whatsapp_button && c.whatsapp ? (
        <a href={`https://wa.me/${String(c.whatsapp).replace(/\D/g, '')}`} target="_blank" rel="noopener" aria-label="Chat on WhatsApp"
          className="fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-xl shadow-black/20 transition hover:scale-110">
          <MessageCircle className="h-7 w-7" />
        </a>
      ) : null}
      <Tracker trackAdmins={!!s.advanced?.track_admins} />
      <Reveal />
    </>
  );
}
