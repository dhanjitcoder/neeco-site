import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
export async function POST(req: Request) {
  let b: any = {};
  try { b = await req.json(); } catch { return NextResponse.json({ error: 'Bad request' }, { status: 400 }); }
  if (b.company_website) return NextResponse.json({ ok: true }); // honeypot
  const name = String(b.name || '').trim().slice(0, 120);
  const message = String(b.message || '').trim().slice(0, 4000);
  const email = String(b.email || '').trim().slice(0, 160);
  const phone = String(b.phone || '').trim().slice(0, 30);
  if (!name || !message) return NextResponse.json({ error: 'Please add your name and a message.' }, { status: 400 });
  if (!email && !phone) return NextResponse.json({ error: 'Please add a phone number or email so we can reply.' }, { status: 400 });
  const { error } = await createAdminClient().from('messages').insert({ name, email: email || null, phone: phone || null, subject: String(b.subject || '').slice(0, 120) || null, message, page: String(b.page || '').slice(0, 200) });
  if (error) return NextResponse.json({ error: 'Could not send right now. Please call or WhatsApp us.' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
