import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|curl|wget|python|axios|node-fetch/i;
const isUuid = (v: string) => /^[0-9a-f-]{36}$/i.test(v);
const CHANNELS = ['native', 'whatsapp', 'facebook', 'x', 'linkedin', 'telegram', 'email', 'copy', 'reddit'];

async function react(id: string, visitor: string, action: string, channel?: string) {
  const { data, error } = await createAdminClient().rpc('post_react', { p_post: id, p_visitor: visitor, p_action: action, p_channel: channel || null });
  if (error) return NextResponse.json({ error: 'not found' }, { status: 404 });
  return NextResponse.json(data, { headers: { 'cache-control': 'no-store' } });
}

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const v = new URL(req.url).searchParams.get('v') || 'anon';
  if (!isUuid(params.id)) return NextResponse.json({ error: 'bad id' }, { status: 400 });
  return react(params.id, v.slice(0, 64), 'get');
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const ua = req.headers.get('user-agent') || '';
  if (!ua || BOT.test(ua) || !isUuid(params.id)) return NextResponse.json({ error: 'not allowed' }, { status: 400 });
  let b: any = {};
  try { b = await req.json(); } catch {}
  const visitor = String(b.visitor || '').slice(0, 64);
  if (visitor.length < 8) return NextResponse.json({ error: 'missing visitor' }, { status: 400 });
  const action = ['like', 'unlike', 'share'].includes(b.action) ? b.action : null;
  if (!action) return NextResponse.json({ error: 'bad action' }, { status: 400 });
  const channel = action === 'share' ? (CHANNELS.includes(b.channel) ? b.channel : 'other') : undefined;
  return react(params.id, visitor, action, channel);
}
