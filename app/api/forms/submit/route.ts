import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import type { FormField } from '@/lib/types';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function POST(req: Request) {
  let fd: FormData;
  try { fd = await req.formData(); } catch { return NextResponse.json({ error: 'Upload too large or invalid. Files must be under 4 MB.' }, { status: 400 }); }
  if (fd.get('company_website')) return NextResponse.json({ ok: true }); // honeypot
  const formId = String(fd.get('_form') || '');
  const sb = createAdminClient();
  const { data: form } = await sb.from('forms').select('*').eq('id', formId).maybeSingle();
  if (!form) return NextResponse.json({ error: 'This form is no longer available.' }, { status: 404 });

  const fields: FormField[] = (form.fields || []).filter((f: FormField) => !['heading', 'paragraph'].includes(f.type));
  const data: Record<string, string> = {};
  const files: { label: string; path: string; name: string; size: number; type: string }[] = [];
  let name = '', email = '', phone = '', longText = '';

  for (const f of fields) {
    const key = 'f_' + f.id;
    if (f.type === 'file') {
      const file = fd.get(key);
      if (file && typeof file !== 'string' && file.size > 0) {
        const max = Math.min(f.max_mb || 4, 4) * 1024 * 1024;
        if (file.size > max) return NextResponse.json({ error: `"${f.label}" is too large.` }, { status: 400 });
        const safe = file.name.replace(/[^\w.\-]+/g, '_').slice(-80);
        const path = `${form.id}/${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}-${safe}`;
        const { error } = await sb.storage.from('submissions').upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type || 'application/octet-stream' });
        if (error) return NextResponse.json({ error: 'Could not upload the file. Please try again.' }, { status: 500 });
        files.push({ label: f.label, path, name: file.name, size: file.size, type: file.type });
        data[f.label] = `📎 ${file.name}`;
      } else if (f.required) return NextResponse.json({ error: `Please attach "${f.label}".` }, { status: 400 });
      continue;
    }
    const v = f.type === 'checkboxes' ? fd.getAll(key).map(String).join(', ') : String(fd.get(key) ?? '').trim();
    if (f.required && !v) return NextResponse.json({ error: `Please fill in "${f.label}".` }, { status: 400 });
    if (v && f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return NextResponse.json({ error: `"${f.label}" doesn't look like a valid email.` }, { status: 400 });
    const val = v.slice(0, 5000);
    data[f.label] = val;
    const l = f.label.toLowerCase();
    if (!email && f.type === 'email') email = val;
    if (!phone && f.type === 'tel') phone = val;
    if (!name && f.type === 'text' && /name/.test(l)) name = val;
    if (!longText && f.type === 'textarea') longText = val;
  }
  // extra context (e.g. the job being applied for)
  for (const [k, v] of fd.entries()) if (k.startsWith('_x_') && typeof v === 'string') data[k.slice(3).replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())] = v.slice(0, 300);
  if (!name) name = Object.values(data).find(Boolean)?.slice(0, 120) || 'Website visitor';

  const job = String(fd.get('_x_job') || '');
  const { error } = await sb.from('messages').insert({
    name: name.slice(0, 120), email: email || null, phone: phone || null,
    subject: job ? `Application: ${job}`.slice(0, 160) : form.name, message: longText || null,
    page: String(fd.get('_page') || '').slice(0, 200), form_id: form.id, form_name: form.name, data, files: files.length ? files : null,
  });
  if (error) return NextResponse.json({ error: 'Could not send right now. Please call or WhatsApp us.' }, { status: 500 });
  return NextResponse.json({ ok: true });
}
