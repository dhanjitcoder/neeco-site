import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

const BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|telegrambot|preview|headless|lighthouse|pingdom|uptime|curl|wget|python|axios|node-fetch|vercel|semrush|ahrefs|mj12|petal|bytespider|gptbot|claudebot|dataforseo/i;

function parseUA(ua: string, w?: number) {
  const device = /ipad|tablet/i.test(ua) || (/android/i.test(ua) && !/mobile/i.test(ua)) ? 'Tablet' : /mobi|iphone|android/i.test(ua) ? 'Mobile' : 'Desktop';
  const browser = /edg\//i.test(ua) ? 'Edge' : /opr\/|opera/i.test(ua) ? 'Opera' : /samsungbrowser/i.test(ua) ? 'Samsung Internet' : /ucbrowser/i.test(ua) ? 'UC Browser' : /firefox|fxios/i.test(ua) ? 'Firefox' : /chrome|crios/i.test(ua) ? 'Chrome' : /safari/i.test(ua) ? 'Safari' : 'Other';
  const os = /windows/i.test(ua) ? 'Windows' : /android/i.test(ua) ? 'Android' : /iphone|ipad|ios/i.test(ua) ? 'iOS' : /mac os/i.test(ua) ? 'macOS' : /cros/i.test(ua) ? 'ChromeOS' : /linux/i.test(ua) ? 'Linux' : 'Other';
  return { device: w && w < 640 && device === 'Desktop' ? 'Mobile' : device, browser, os };
}

// In-app browsers announce themselves in the user agent, even when they hide the referrer.
function inApp(ua: string): string | null {
  if (/Instagram/i.test(ua)) return 'Instagram';
  if (/FB_IAB\/MESSENGER|MessengerForiOS|MessengerLite/i.test(ua)) return 'Messenger';
  if (/FBAN|FBAV|FB_IAB|FBIOS|FB4A/i.test(ua)) return 'Facebook';
  if (/Threads/i.test(ua)) return 'Threads';
  if (/LinkedInApp/i.test(ua)) return 'LinkedIn';
  if (/Twitter(Android)?/i.test(ua)) return 'X (Twitter)';
  if (/musical_ly|TikTok|BytedanceWebview|trill_/i.test(ua)) return 'TikTok';
  if (/Snapchat/i.test(ua)) return 'Snapchat';
  if (/Pinterest/i.test(ua)) return 'Pinterest';
  if (/WhatsApp/i.test(ua)) return 'WhatsApp';
  if (/Telegram/i.test(ua)) return 'Telegram';
  if (/\bLine\//.test(ua)) return 'LINE';
  if (/YouTube|com\.google\.android\.youtube/i.test(ua)) return 'YouTube';
  if (/\bGSA\//.test(ua)) return 'Google';
  if (/ShareChat|Moj/i.test(ua)) return 'ShareChat';
  if (/Android.*; wv\)/i.test(ua)) return 'Android WebView';
  return null;
}
const CLICKS = new Set(['gclid', 'gbraid', 'wbraid', 'dclid', 'msclkid', 'fbclid', 'igshid', 'ttclid', 'twclid', 'li_fat_id', 'sccid', 'epik', 'rdt_cid', 'yclid', 'srsltid', 'mc_cid']);

const COUNTRY = new Intl.DisplayNames(['en'], { type: 'region' });
const LANG = new Intl.DisplayNames(['en'], { type: 'language' });
const s = (v: unknown, n: number) => (v ? String(v).slice(0, n) : null);
const isUuid = (v: unknown) => typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v);

export async function POST(req: Request) {
  try {
    const ua = req.headers.get('user-agent') || '';
    if (!ua || BOT.test(ua) || /^WhatsApp\//i.test(ua)) return new NextResponse(null, { status: 204 });
    const b = JSON.parse(await req.text());
    const db = createAdminClient();

    if (b.t === 'l') { // leave: engaged time + scroll depth for a view
      if (!isUuid(b.id)) return new NextResponse(null, { status: 204 });
      const d = Math.max(0, Math.min(Number(b.d) || 0, 30 * 60e3));
      const sc = Math.max(0, Math.min(Number(b.s) || 0, 100));
      await db.from('page_views').update({ duration_ms: Math.round(d), scroll: Math.round(sc) }).eq('view_id', b.id).gte('created_at', new Date(Date.now() - 864e5).toISOString());
      return new NextResponse(null, { status: 204 });
    }
    if (b.t === 'e') { // custom event
      const name = s(b.name, 60); if (!name) return new NextResponse(null, { status: 204 });
      const path = String(b.path || '/').slice(0, 300);
      if (path.startsWith('/admin') || path.startsWith('/editor-preview')) return new NextResponse(null, { status: 204 });
      await db.from('track_events').insert({ name, label: s(b.label, 300), path, visitor: String(b.visitor || 'anon').slice(0, 64), session: s(b.session, 64) });
      return new NextResponse(null, { status: 204 });
    }

    const path = String(b.path || '/').slice(0, 300);
    if (path.startsWith('/admin') || path.startsWith('/editor-preview')) return new NextResponse(null, { status: 204 });
    let refHost: string | null = null;
    const host = req.headers.get('host') || '';
    if (b.referrer) { try { const u = new URL(b.referrer); refHost = u.hostname.replace(/^www\./, '').slice(0, 120) || null; if (u.host === host || u.hostname.replace(/^www\./, '') === host.replace(/^www\./, '')) refHost = null; } catch {} }
    const cc = req.headers.get('x-vercel-ip-country');
    let country: string | null = null;
    try { country = cc ? COUNTRY.of(cc) || cc : null; } catch { country = cc; }
    const dec = (v: string | null) => { try { return v ? decodeURIComponent(v) : null; } catch { return v; } };
    const { device, browser, os } = parseUA(ua, Number(b.w) || undefined);
    let lang: string | null = null;
    try { const base = String(b.lang || '').split('-')[0]; lang = base ? LANG.of(base) || base : null; } catch { lang = null; }
    const sw = Number(b.sw), sh = Number(b.sh);
    await db.from('page_views').insert({
      view_id: isUuid(b.id) ? b.id : null,
      path, title: s(b.title, 150), referrer: s(b.referrer, 500), ref_host: refHost, visitor: String(b.visitor || 'anon').slice(0, 64), session: s(b.session, 64),
      country, country_code: cc ? cc.slice(0, 2) : null, region: dec(req.headers.get('x-vercel-ip-country-region')), city: dec(req.headers.get('x-vercel-ip-city')),
      device, browser, os, utm_source: s(b.utm, 80), utm_medium: s(b.medium, 60), utm_campaign: s(b.campaign, 100), utm_content: s(b.content, 100), utm_term: s(b.term, 100),
      click_id: CLICKS.has(b.click) ? b.click : null, in_app: inApp(ua), lang,
      screen: sw > 0 && sh > 0 ? `${Math.round(sw)}×${Math.round(sh)}` : null,
    });
  } catch {}
  return new NextResponse(null, { status: 204 });
}
