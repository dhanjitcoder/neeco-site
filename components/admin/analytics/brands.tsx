/* eslint-disable @next/next/no-img-element */
'use client';
import {
  siWhatsapp, siFacebook, siMessenger, siInstagram, siThreads, siX, siYoutube, siTelegram, siTiktok, siSnapchat, siPinterest, siReddit, siQuora,
  siDiscord, siGoogle, siGmail, siGooglemaps, siDuckduckgo, siBaidu, siEcosia, siBrave, siNaver, siPerplexity, siGooglegemini, siClaude, siGithub,
  siLine, siMedium, siQwant, siStartpage, siDeepseek, siMailchimp, siSignal,
} from 'simple-icons';
import { ArrowUpRight, QrCode, MessageSquare, Mail, Smartphone, Link2, Share2, Copy } from 'lucide-react';
import { favicon } from './util';

type Brand = { color: string; path?: string; domain?: string; icon?: any };
const LINKEDIN = 'M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z';
const si = (x: { hex: string; path: string }, color?: string): Brand => ({ color: color || `#${x.hex}`, path: x.path });

export const BRANDS: Record<string, Brand> = {
  WhatsApp: si(siWhatsapp),
  Facebook: si(siFacebook),
  Messenger: si(siMessenger, '#0866FF'),
  Instagram: si(siInstagram, '#E4405F'),
  Threads: si(siThreads, '#000000'),
  'X (Twitter)': si(siX, '#000000'),
  YouTube: si(siYoutube),
  LinkedIn: { color: '#0A66C2', path: LINKEDIN },
  Telegram: si(siTelegram),
  TikTok: si(siTiktok, '#000000'),
  Snapchat: si(siSnapchat, '#F5C400'),
  Pinterest: si(siPinterest),
  Reddit: si(siReddit),
  Quora: si(siQuora),
  ShareChat: { color: '#7B3FE4', domain: 'sharechat.com' },
  Discord: si(siDiscord),
  Slack: { color: '#4A154B', domain: 'slack.com' },
  'Microsoft Teams': { color: '#4B53BC', domain: 'teams.microsoft.com' },
  Gmail: si(siGmail),
  Outlook: { color: '#0078D4', domain: 'outlook.live.com' },
  'Yahoo Mail': { color: '#6001D2', domain: 'mail.yahoo.com' },
  ChatGPT: { color: '#10A37F', domain: 'chatgpt.com' },
  Perplexity: si(siPerplexity, '#1FB8CD'),
  Gemini: si(siGooglegemini, '#8E75B2'),
  Copilot: { color: '#0078D4', domain: 'copilot.microsoft.com' },
  Claude: si(siClaude),
  DeepSeek: si(siDeepseek),
  'Google Maps': si(siGooglemaps, '#34A853'),
  'Google Business Profile': { color: '#4285F4', domain: 'business.google.com' },
  Google: si(siGoogle),
  Bing: { color: '#008373', domain: 'bing.com' },
  DuckDuckGo: si(siDuckduckgo),
  Yahoo: { color: '#6001D2', domain: 'yahoo.com' },
  Yandex: { color: '#FC3F1D', domain: 'yandex.com' },
  Baidu: si(siBaidu),
  Ecosia: si(siEcosia),
  'Brave Search': si(siBrave),
  Naver: si(siNaver),
  Startpage: si(siStartpage),
  Qwant: si(siQwant),
  GitHub: si(siGithub, '#181717'),
  Medium: si(siMedium, '#000000'),
  LINE: si(siLine),
  Signal: si(siSignal),
  SMS: { color: '#22C55E', icon: MessageSquare },
  'QR code': { color: '#0F172A', icon: QrCode },
  Newsletter: si(siMailchimp, '#64748B'),
  Email: { color: '#64748B', icon: Mail },
  'Copied link': { color: '#64748B', icon: Copy },
  'Phone share sheet': { color: '#64748B', icon: Share2 },
  Direct: { color: '#94A3B8', icon: ArrowUpRight },
};
export const brandColor = (name: string) => BRANDS[name]?.color || colorFor(name);
const PALETTE = ['#0060F8', '#F59E0B', '#10B981', '#8B5CF6', '#EF4444', '#06B6D4', '#EC4899', '#84CC16'];
export function colorFor(s: string) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return PALETTE[h % PALETTE.length]; }

/** Platform logo: brand tile with the white glyph, a favicon for unknown sites, or an icon. */
export function BrandIcon({ name, size = 20, className = '' }: { name: string; size?: number; className?: string }) {
  const b = BRANDS[name];
  const box = { width: size, height: size };
  if (b?.path) return (
    <span className={`grid shrink-0 place-items-center rounded-md ${className}`} style={{ ...box, background: b.color }}>
      <svg viewBox="0 0 24 24" fill="#fff" style={{ width: size * 0.62, height: size * 0.62 }}><path d={b.path} /></svg>
    </span>
  );
  if (b?.icon) { const I = b.icon; return <span className={`grid shrink-0 place-items-center rounded-md text-white ${className}`} style={{ ...box, background: b.color }}><I style={{ width: size * 0.6, height: size * 0.6 }} /></span>; }
  const host = b?.domain || (/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(name) ? name : '');
  if (host) return <span className={`grid shrink-0 place-items-center overflow-hidden rounded-md bg-white ring-1 ring-slate-200 ${className}`} style={box}><img src={favicon(host)} alt="" style={{ width: size * 0.7, height: size * 0.7 }} loading="lazy" onError={(e) => ((e.currentTarget.style.visibility = 'hidden'))} /></span>;
  if (/^Android app/.test(name)) return <span className={`grid shrink-0 place-items-center rounded-md bg-slate-500 text-white ${className}`} style={box}><Smartphone style={{ width: size * 0.6, height: size * 0.6 }} /></span>;
  return <span className={`grid shrink-0 place-items-center rounded-md text-white ${className}`} style={{ ...box, background: colorFor(name) }}>{/mail/i.test(name) ? <Mail style={{ width: size * 0.6, height: size * 0.6 }} /> : <Link2 style={{ width: size * 0.6, height: size * 0.6 }} />}</span>;
}
