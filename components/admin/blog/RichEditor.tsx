'use client';
/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useEditor, EditorContent, useEditorState, type Editor } from '@tiptap/react';
import { BubbleMenu } from '@tiptap/react/menus';
import { marked } from 'marked';
import {
  Undo2, Redo2, Bold, Italic, Underline as UIcon, Strikethrough, Code, Highlighter, Link2, Unlink, AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, ListChecks, Quote, Code2, Minus, Image as ImageIcon, Video as Youtube, Table, Subscript, Superscript, RemoveFormatting, Palette, ChevronDown,
  Info, Trash2, Rows3, Columns3, ExternalLink, Check, X, Loader2, Images,
} from 'lucide-react';
import { buildExtensions, CALLOUTS } from './extensions';
import { filterCommands, type BlockCmd } from './commands';
import { uploadMedia, MediaPickerModal } from '@/components/admin/MediaPicker';
import { toast } from '@/components/admin/ui';

export type EditorStats = { words: number; chars: number; minutes: number };
const MD_RE = /(^|\n)(#{1,6} |\s*[-*+] |\s*\d+\. |> |```|\|.+\|)|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)/;
const COLORS = ['', '#0060F8', '#0EA5E9', '#16A34A', '#CA8A04', '#EA580C', '#DC2626', '#9333EA', '#64748B'];
const HIGHLIGHTS = ['#FEF08A', '#BBF7D0', '#BFDBFE', '#FBCFE8', '#FED7AA', '#E9D5FF'];

function Btn({ on, onClick, title, children, disabled }: { on?: boolean; onClick: () => void; title: string; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button type="button" title={title} aria-label={title} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={onClick}
      className={`grid h-8 min-w-8 place-items-center rounded-lg px-1.5 text-[13px] transition disabled:opacity-30 ${on ? 'bg-primary/15 text-primary' : 'text-slate-600 hover:bg-slate-100'}`}>{children}</button>
  );
}
const Sep = () => <span className="mx-1 h-5 w-px bg-slate-200" />;

function Pop({ label, icon, children, title }: { label?: React.ReactNode; icon?: React.ReactNode; children: (close: () => void) => React.ReactNode; title: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!open) return; const f = (e: MouseEvent) => { if (!ref.current?.contains(e.target as any)) setOpen(false); }; document.addEventListener('mousedown', f); return () => document.removeEventListener('mousedown', f); }, [open]);
  return (
    <div ref={ref} className="relative">
      <button type="button" title={title} onMouseDown={(e) => e.preventDefault()} onClick={() => setOpen(!open)} className={`flex h-8 items-center gap-1 rounded-lg px-2 text-[13px] font-medium text-slate-600 hover:bg-slate-100 ${open ? 'bg-slate-100' : ''}`}>{icon}{label}<ChevronDown className="h-3 w-3 opacity-60" /></button>
      {open ? <div className="absolute left-0 top-full z-40 mt-1 min-w-[11rem] rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">{children(() => setOpen(false))}</div> : null}
    </div>
  );
}

export default function RichEditor({ initialHTML, onChange, onStats, onEditor }: { initialHTML: string; onChange: (html: string) => void; onStats?: (s: EditorStats) => void; onEditor?: (e: Editor) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<Editor | null>(null);
  const [library, setLibrary] = useState(false);
  const [, setReady] = useState(0);
  const [uploading, setUploading] = useState(0);
  const [linkBox, setLinkBox] = useState<{ open: boolean; url: string }>({ open: false, url: '' });
  const [slash, setSlash] = useState<{ open: boolean; q: string; from: number; to: number; x: number; y: number; i: number }>({ open: false, q: '', from: 0, to: 0, x: 0, y: 0, i: 0 });
  const slashRef = useRef(slash); slashRef.current = slash;
  const items = useMemo(() => filterCommands(slash.q), [slash.q]);
  const itemsRef = useRef(items); itemsRef.current = items;

  async function uploadFiles(files: File[], pos?: number) {
    const imgs = files.filter((f) => f.type.startsWith('image/'));
    if (!imgs.length) return false;
    setUploading((n) => n + imgs.length);
    for (const f of imgs) {
      try {
        if (f.size > 8 * 1024 * 1024) { toast(`${f.name} is over 8 MB`, 'err'); continue; }
        const url = await uploadMedia(f);
        const e = editorRef.current!;
        const alt = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ');
        if (pos != null) e.chain().focus().insertContentAt(pos, { type: 'image', attrs: { src: url, alt } }).run();
        else e.chain().focus().setImage({ src: url, alt }).run();
      } catch (err: any) { toast(err.message || 'Upload failed', 'err'); } finally { setUploading((n) => n - 1); }
    }
    return true;
  }

  const helpers = {
    uploadImage: () => fileRef.current?.click(),
    pickImage: () => setLibrary(true),
    askYoutube: () => { const u = prompt('Paste a YouTube link'); if (u) editorRef.current?.chain().focus().setYoutubeVideo({ src: u }).run(); },
    askLink: () => openLink(),
  };
  const helpersRef = useRef(helpers); helpersRef.current = helpers;

  function runCmd(c: BlockCmd) {
    const e = editorRef.current!; const s = slashRef.current;
    e.chain().focus().deleteRange({ from: s.from, to: s.to }).run();
    setSlash((x) => ({ ...x, open: false }));
    c.run(e, helpersRef.current);
  }
  const runRef = useRef(runCmd); runRef.current = runCmd;

  function checkSlash(e: Editor) {
    const { selection } = e.state; const { $from, empty } = selection;
    if (!empty || $from.parent.type.name === 'codeBlock') { if (slashRef.current.open) setSlash((x) => ({ ...x, open: false })); return; }
    const before = $from.parent.textBetween(0, $from.parentOffset, undefined, '\ufffc');
    const m = before.match(/(?:^|\s)\/([\w-]{0,20})$/);
    if (!m) { if (slashRef.current.open) setSlash((x) => ({ ...x, open: false })); return; }
    const to = $from.pos; const from = to - m[1].length - 1;
    const c = e.view.coordsAtPos(to);
    const y = c.bottom + 340 > window.innerHeight ? Math.max(8, c.top - 346) : c.bottom + 6;
    setSlash((x) => ({ open: true, q: m[1], from, to, x: Math.min(c.left, window.innerWidth - 300), y, i: x.open && x.q === m[1] ? x.i : 0 }));
  }

  const extensions = useMemo(() => buildExtensions(), []);
  const editor = useEditor({
    extensions,
    content: initialHTML,
    immediatelyRender: false,
    shouldRerenderOnTransaction: false,
    editorProps: {
      attributes: { class: 'prose-site prose-editor focus:outline-none', spellcheck: 'true' },
      handleKeyDown: (_v, ev) => {
        const s = slashRef.current; if (!s.open) return false;
        const n = itemsRef.current.length;
        if (ev.key === 'ArrowDown') { setSlash((x) => ({ ...x, i: n ? (x.i + 1) % n : 0 })); return true; }
        if (ev.key === 'ArrowUp') { setSlash((x) => ({ ...x, i: n ? (x.i - 1 + n) % n : 0 })); return true; }
        if (ev.key === 'Enter' || ev.key === 'Tab') { const c = itemsRef.current[s.i]; if (c) { runRef.current(c); return true; } return false; }
        if (ev.key === 'Escape') { setSlash((x) => ({ ...x, open: false })); return true; }
        return false;
      },
      handlePaste: (view, ev) => {
        const files = Array.from(ev.clipboardData?.files || []);
        if (files.some((f) => f.type.startsWith('image/'))) { uploadFiles(files); return true; }
        const html = ev.clipboardData?.getData('text/html'); const text = ev.clipboardData?.getData('text/plain') || '';
        if (!html && text && MD_RE.test(text) && view.state.selection.$from.parent.type.name !== 'codeBlock') {
          editorRef.current?.chain().focus().insertContent(marked.parse(text, { async: false }) as string).run();
          return true;
        }
        return false;
      },
      handleDrop: (view, ev, _s, moved) => {
        if (moved) return false;
        const files = Array.from(ev.dataTransfer?.files || []);
        if (!files.some((f) => f.type.startsWith('image/'))) return false;
        ev.preventDefault();
        const pos = view.posAtCoords({ left: ev.clientX, top: ev.clientY })?.pos;
        uploadFiles(files, pos); return true;
      },
    },
    onCreate: ({ editor }) => { editorRef.current = editor as Editor; setTimeout(() => setReady((n) => n + 1), 0); onEditor?.(editor as Editor); report(editor as Editor); },
    onUpdate: ({ editor }) => { editorRef.current = editor as Editor; onChange(editor.getHTML()); report(editor as Editor); checkSlash(editor as Editor); },
    onSelectionUpdate: ({ editor }) => checkSlash(editor as Editor),
    onBlur: () => setTimeout(() => setSlash((x) => ({ ...x, open: false })), 150),
  });

  function report(e: Editor) {
    const words = e.storage.characterCount?.words?.() ?? 0;
    onStats?.({ words, chars: e.storage.characterCount?.characters?.() ?? 0, minutes: Math.max(1, Math.round(words / 200)) });
  }

  const sel = ({ editor: e }: { editor: Editor | null }) => e ? ({
      bold: e.isActive('bold'), italic: e.isActive('italic'), underline: e.isActive('underline'), strike: e.isActive('strike'), code: e.isActive('code'),
      highlight: e.isActive('highlight'), link: e.isActive('link'), sub: e.isActive('subscript'), sup: e.isActive('superscript'),
      h: [1, 2, 3, 4].find((l) => e.isActive('heading', { level: l })) || 0,
      ul: e.isActive('bulletList'), ol: e.isActive('orderedList'), task: e.isActive('taskList'), quote: e.isActive('blockquote'), codeBlock: e.isActive('codeBlock'),
      callout: e.isActive('callout'), calloutType: e.getAttributes('callout').type as string | undefined,
      table: e.isActive('table'), image: e.isActive('image'),
      align: (['left', 'center', 'right', 'justify'] as const).find((a) => e.isActive({ textAlign: a })) || 'left',
      color: e.getAttributes('textStyle').color as string | undefined,
      canUndo: e.can().undo(), canRedo: e.can().redo(), lang: e.getAttributes('codeBlock').language as string | undefined,
    }) : null;
  const live = useEditorState({ editor, selector: sel as any }) as ReturnType<typeof sel>;
  const st = live ?? (editor && !editor.isDestroyed ? sel({ editor } as any) : null);

  function openLink() {
    const e = editorRef.current; if (!e) return;
    setLinkBox({ open: true, url: e.getAttributes('link').href || '' });
  }
  function applyLink(url: string) {
    const e = editorRef.current!; setLinkBox({ open: false, url: '' });
    if (!url) { e.chain().focus().extendMarkRange('link').unsetLink().run(); return; }
    const href = /^(https?:|mailto:|tel:|\/|#)/.test(url) ? url : `https://${url}`;
    if (e.state.selection.empty && !e.isActive('link')) e.chain().focus().insertContent({ type: 'text', text: url, marks: [{ type: 'link', attrs: { href } }] }).run();
    else e.chain().focus().extendMarkRange('link').setLink({ href, target: /^https?:/.test(href) && !href.includes('neeco.live') ? '_blank' : null }).run();
  }

  useEffect(() => () => { editorRef.current = null; }, []);
  if (!editor || editor.isDestroyed) return <div className="grid min-h-[50vh] place-items-center text-sm text-slate-400"><Loader2 className="h-5 w-5 animate-spin" /></div>;
  const e = editor;
  if (!st) return <div className="grid min-h-[50vh] place-items-center text-sm text-slate-400"><Loader2 className="h-5 w-5 animate-spin" /></div>;
  const blockLabel = st.h ? `Heading ${st.h}` : st.codeBlock ? 'Code' : st.quote ? 'Quote' : 'Text';

  return (
    <div className="relative">
      {/* Toolbar */}
      <div className="relative z-30 -mx-2 mb-6 lg:sticky lg:top-[66px] flex flex-wrap items-center gap-0.5 rounded-xl border border-slate-200 bg-white/95 px-2 py-1.5 shadow-sm backdrop-blur">
        <Btn title="Undo (Ctrl+Z)" onClick={() => e.chain().focus().undo().run()} disabled={!st.canUndo}><Undo2 className="h-4 w-4" /></Btn>
        <Btn title="Redo (Ctrl+Shift+Z)" onClick={() => e.chain().focus().redo().run()} disabled={!st.canRedo}><Redo2 className="h-4 w-4" /></Btn>
        <Sep />
        <Pop title="Block type" label={<span className="w-[4.5rem] text-left">{blockLabel}</span>}>
          {(close) => (<>
            {[['Text', () => e.chain().focus().setParagraph().run(), 'text-sm'], ['Heading 1', () => e.chain().focus().setHeading({ level: 1 }).run(), 'text-xl font-extrabold'], ['Heading 2', () => e.chain().focus().setHeading({ level: 2 }).run(), 'text-lg font-bold'], ['Heading 3', () => e.chain().focus().setHeading({ level: 3 }).run(), 'text-base font-bold'], ['Heading 4', () => e.chain().focus().setHeading({ level: 4 }).run(), 'text-sm font-bold']].map(([l, f, c]: any) => (
              <button key={l} type="button" onMouseDown={(x) => x.preventDefault()} onClick={() => { f(); close(); }} className={`block w-full rounded-lg px-3 py-1.5 text-left text-ink hover:bg-slate-100 ${c}`}>{l}</button>
            ))}
          </>)}
        </Pop>
        <Sep />
        <Btn title="Bold (Ctrl+B)" on={st.bold} onClick={() => e.chain().focus().toggleBold().run()}><Bold className="h-4 w-4" /></Btn>
        <Btn title="Italic (Ctrl+I)" on={st.italic} onClick={() => e.chain().focus().toggleItalic().run()}><Italic className="h-4 w-4" /></Btn>
        <Btn title="Underline (Ctrl+U)" on={st.underline} onClick={() => e.chain().focus().toggleUnderline().run()}><UIcon className="h-4 w-4" /></Btn>
        <Btn title="Strikethrough" on={st.strike} onClick={() => e.chain().focus().toggleStrike().run()}><Strikethrough className="h-4 w-4" /></Btn>
        <Btn title="Inline code (Ctrl+E)" on={st.code} onClick={() => e.chain().focus().toggleCode().run()}><Code className="h-4 w-4" /></Btn>
        <Pop title="Text colour & highlight" icon={<Palette className="h-4 w-4" style={{ color: st.color || undefined }} />}>
          {(close) => (<div className="w-52 p-1">
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Text colour</p>
            <div className="mb-3 flex flex-wrap gap-1.5">{COLORS.map((c) => <button key={c || 'none'} type="button" title={c || 'Default'} onMouseDown={(x) => x.preventDefault()} onClick={() => { c ? e.chain().focus().setColor(c).run() : e.chain().focus().unsetColor().run(); close(); }} className="grid h-6 w-6 place-items-center rounded-full border border-slate-200" style={{ background: c || '#fff' }}>{!c ? <X className="h-3 w-3 text-slate-400" /> : null}</button>)}</div>
            <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">Highlight</p>
            <div className="flex flex-wrap gap-1.5">{HIGHLIGHTS.map((c) => <button key={c} type="button" onMouseDown={(x) => x.preventDefault()} onClick={() => { e.chain().focus().toggleHighlight({ color: c }).run(); close(); }} className="h-6 w-6 rounded-md border border-slate-200" style={{ background: c }} />)}
              <button type="button" title="Remove highlight" onMouseDown={(x) => x.preventDefault()} onClick={() => { e.chain().focus().unsetHighlight().run(); close(); }} className="grid h-6 w-6 place-items-center rounded-md border border-slate-200"><X className="h-3 w-3 text-slate-400" /></button></div>
          </div>)}
        </Pop>
        <Btn title="Link (Ctrl+K)" on={st.link} onClick={openLink}><Link2 className="h-4 w-4" /></Btn>
        <Sep />
        <Pop title="Alignment" icon={st.align === 'center' ? <AlignCenter className="h-4 w-4" /> : st.align === 'right' ? <AlignRight className="h-4 w-4" /> : st.align === 'justify' ? <AlignJustify className="h-4 w-4" /> : <AlignLeft className="h-4 w-4" />}>
          {(close) => <div className="flex gap-0.5">{([['left', AlignLeft], ['center', AlignCenter], ['right', AlignRight], ['justify', AlignJustify]] as const).map(([a, I]) => <Btn key={a} title={`Align ${a}`} on={st.align === a} onClick={() => { e.chain().focus().setTextAlign(a).run(); close(); }}><I className="h-4 w-4" /></Btn>)}</div>}
        </Pop>
        <Btn title="Bulleted list" on={st.ul} onClick={() => e.chain().focus().toggleBulletList().run()}><List className="h-4 w-4" /></Btn>
        <Btn title="Numbered list" on={st.ol} onClick={() => e.chain().focus().toggleOrderedList().run()}><ListOrdered className="h-4 w-4" /></Btn>
        <Btn title="Checklist" on={st.task} onClick={() => e.chain().focus().toggleTaskList().run()}><ListChecks className="h-4 w-4" /></Btn>
        <Btn title="Quote" on={st.quote} onClick={() => e.chain().focus().toggleBlockquote().run()}><Quote className="h-4 w-4" /></Btn>
        <Pop title="Callout box" icon={<Info className={`h-4 w-4 ${st.callout ? 'text-primary' : ''}`} />}>
          {(close) => (<>{Object.entries(CALLOUTS).map(([k, v]) => <button key={k} type="button" onMouseDown={(x) => x.preventDefault()} onClick={() => { st.callout ? e.chain().focus().updateAttributes('callout', { type: k }).run() : e.chain().focus().setCallout(k).run(); close(); }} className={`flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm text-ink hover:bg-slate-100 ${st.calloutType === k && st.callout ? 'bg-slate-100' : ''}`}><span>{v.emoji}</span>{v.label}</button>)}
            {st.callout ? <button type="button" onMouseDown={(x) => x.preventDefault()} onClick={() => { e.chain().focus().lift('callout').run(); close(); }} className="mt-1 w-full rounded-lg px-3 py-1.5 text-left text-sm text-red-600 hover:bg-red-50">Remove callout</button> : null}</>)}
        </Pop>
        <Btn title="Code block" on={st.codeBlock} onClick={() => e.chain().focus().toggleCodeBlock().run()}><Code2 className="h-4 w-4" /></Btn>
        <Sep />
        <Pop title="Insert" label="Insert" icon={<ImageIcon className="h-4 w-4" />}>
          {(close) => (<>
            {[[ImageIcon, 'Upload image', helpers.uploadImage], [Images, 'Media library', helpers.pickImage], [ImageIcon, 'Image from URL', () => { const u = prompt('Image URL'); if (u) e.chain().focus().setImage({ src: u }).run(); }], [Youtube, 'YouTube video', helpers.askYoutube], [Table, 'Table', () => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()], [Minus, 'Divider', () => e.chain().focus().setHorizontalRule().run()]].map(([I, l, f]: any) => (
              <button key={l} type="button" onMouseDown={(x) => x.preventDefault()} onClick={() => { f(); close(); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-sm text-ink hover:bg-slate-100"><I className="h-4 w-4 text-slate-500" />{l}</button>
            ))}
          </>)}
        </Pop>
        <Btn title="Subscript" on={st.sub} onClick={() => e.chain().focus().toggleSubscript().run()}><Subscript className="h-4 w-4" /></Btn>
        <Btn title="Superscript" on={st.sup} onClick={() => e.chain().focus().toggleSuperscript().run()}><Superscript className="h-4 w-4" /></Btn>
        <Btn title="Clear formatting" onClick={() => e.chain().focus().unsetAllMarks().clearNodes().run()}><RemoveFormatting className="h-4 w-4" /></Btn>
        {uploading > 0 ? <span className="ml-auto flex items-center gap-1.5 text-xs font-medium text-primary"><Loader2 className="h-3.5 w-3.5 animate-spin" />Uploading {uploading}…</span> : null}
      </div>

      {/* Contextual: table & code tools */}
      {st.table ? (
        <div className="relative z-20 lg:sticky lg:top-[116px] -mx-2 mb-3 flex flex-wrap items-center gap-1 rounded-xl border border-primary/20 bg-primary/5 px-2 py-1 text-xs">
          <span className="px-1 font-semibold text-primary">Table</span>
          {[['+ Row above', () => e.chain().focus().addRowBefore().run()], ['+ Row below', () => e.chain().focus().addRowAfter().run()], ['+ Col left', () => e.chain().focus().addColumnBefore().run()], ['+ Col right', () => e.chain().focus().addColumnAfter().run()], ['− Row', () => e.chain().focus().deleteRow().run()], ['− Col', () => e.chain().focus().deleteColumn().run()], ['Header row', () => e.chain().focus().toggleHeaderRow().run()], ['Merge/split', () => e.chain().focus().mergeOrSplit().run()]].map(([l, f]: any) => (
            <button key={l} type="button" onMouseDown={(x) => x.preventDefault()} onClick={f} className="rounded-md px-2 py-1 font-medium text-slate-600 hover:bg-white">{l}</button>
          ))}
          <button type="button" onMouseDown={(x) => x.preventDefault()} onClick={() => e.chain().focus().deleteTable().run()} className="ml-auto flex items-center gap-1 rounded-md px-2 py-1 font-medium text-red-600 hover:bg-red-50"><Trash2 className="h-3.5 w-3.5" />Delete table</button>
        </div>
      ) : null}
      {st.codeBlock ? (
        <div className="relative z-20 lg:sticky lg:top-[116px] -mx-2 mb-3 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1 text-xs">
          <span className="font-semibold text-slate-500">Language</span>
          <select value={st.lang || 'plaintext'} onChange={(x) => e.chain().focus().updateAttributes('codeBlock', { language: x.target.value }).run()} className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs">
            {['plaintext', 'javascript', 'typescript', 'python', 'java', 'kotlin', 'dart', 'php', 'html', 'xml', 'css', 'scss', 'json', 'sql', 'bash', 'shell', 'c', 'cpp', 'csharp', 'go', 'rust', 'ruby', 'swift', 'yaml', 'markdown'].map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>
      ) : null}

      {/* Selection bubble menu */}
      <BubbleMenu editor={e} options={{ placement: 'top', offset: 8 }} shouldShow={({ editor: ed, state }) => !state.selection.empty && !ed.isActive('image') && !ed.isActive('codeBlock') && !ed.isActive('youtube')}
        className="flex items-center gap-0.5 rounded-xl border border-slate-200 bg-white p-1 shadow-2xl">
        <Btn title="Heading 2" on={st.h === 2} onClick={() => e.chain().focus().toggleHeading({ level: 2 }).run()}><span className="text-xs font-bold">H2</span></Btn>
        <Btn title="Heading 3" on={st.h === 3} onClick={() => e.chain().focus().toggleHeading({ level: 3 }).run()}><span className="text-xs font-bold">H3</span></Btn>
        <Sep />
        <Btn title="Bold" on={st.bold} onClick={() => e.chain().focus().toggleBold().run()}><Bold className="h-4 w-4" /></Btn>
        <Btn title="Italic" on={st.italic} onClick={() => e.chain().focus().toggleItalic().run()}><Italic className="h-4 w-4" /></Btn>
        <Btn title="Underline" on={st.underline} onClick={() => e.chain().focus().toggleUnderline().run()}><UIcon className="h-4 w-4" /></Btn>
        <Btn title="Strike" on={st.strike} onClick={() => e.chain().focus().toggleStrike().run()}><Strikethrough className="h-4 w-4" /></Btn>
        <Btn title="Code" on={st.code} onClick={() => e.chain().focus().toggleCode().run()}><Code className="h-4 w-4" /></Btn>
        <Btn title="Highlight" on={st.highlight} onClick={() => e.chain().focus().toggleHighlight({ color: '#FEF08A' }).run()}><Highlighter className="h-4 w-4" /></Btn>
        <Btn title="Quote" on={st.quote} onClick={() => e.chain().focus().toggleBlockquote().run()}><Quote className="h-4 w-4" /></Btn>
        <Sep />
        <Btn title="Link" on={st.link} onClick={openLink}><Link2 className="h-4 w-4" /></Btn>
        {st.link ? <><Btn title="Open link" onClick={() => window.open(e.getAttributes('link').href, '_blank')}><ExternalLink className="h-4 w-4" /></Btn><Btn title="Remove link" onClick={() => e.chain().focus().extendMarkRange('link').unsetLink().run()}><Unlink className="h-4 w-4" /></Btn></> : null}
      </BubbleMenu>

      {/* Image bubble menu */}
      <BubbleMenu editor={e} options={{ placement: 'top', offset: 8 }} shouldShow={({ editor: ed }) => ed.isActive('image')} className="flex items-center gap-0.5 rounded-xl border border-slate-200 bg-white p-1 text-xs shadow-2xl">
        {[['25%', 190], ['50%', 380], ['75%', 570], ['Full', 760]].map(([l, w]: any) => <button key={l} type="button" onMouseDown={(x) => x.preventDefault()} onClick={() => e.chain().focus().updateAttributes('image', { width: w, height: null }).run()} className="rounded-md px-2 py-1.5 font-semibold text-slate-600 hover:bg-slate-100">{l}</button>)}
        <Sep />
        <button type="button" onMouseDown={(x) => x.preventDefault()} onClick={() => { const a = prompt('Alt text (describes the image for Google and screen readers)', e.getAttributes('image').alt || ''); if (a !== null) e.chain().focus().updateAttributes('image', { alt: a }).run(); }} className="rounded-md px-2 py-1.5 font-semibold text-slate-600 hover:bg-slate-100">Alt text</button>
        <button type="button" onMouseDown={(x) => x.preventDefault()} onClick={() => { const t = prompt('Caption / title', e.getAttributes('image').title || ''); if (t !== null) e.chain().focus().updateAttributes('image', { title: t }).run(); }} className="rounded-md px-2 py-1.5 font-semibold text-slate-600 hover:bg-slate-100">Title</button>
        <Btn title="Delete image" onClick={() => e.chain().focus().deleteSelection().run()}><Trash2 className="h-4 w-4 text-red-500" /></Btn>
      </BubbleMenu>

      {/* Link editor */}
      {linkBox.open ? (
        <div className="fixed inset-0 z-50 grid place-items-start justify-center bg-black/20 pt-[20vh]" onMouseDown={() => setLinkBox({ open: false, url: '' })}>
          <form onMouseDown={(x) => x.stopPropagation()} onSubmit={(x) => { x.preventDefault(); applyLink(linkBox.url.trim()); }} className="flex w-[min(32rem,92vw)] items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl">
            <Link2 className="ml-2 h-4 w-4 text-slate-400" />
            <input autoFocus value={linkBox.url} onChange={(x) => setLinkBox({ ...linkBox, url: x.target.value })} placeholder="Paste a link or type /page — Enter to apply, empty to remove" className="flex-1 bg-transparent py-2 text-sm text-ink outline-none" onKeyDown={(x) => { if (x.key === 'Escape') setLinkBox({ open: false, url: '' }); }} />
            <button className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-white"><Check className="h-4 w-4" /></button>
          </form>
        </div>
      ) : null}

      {/* Slash menu */}
      {slash.open && items.length ? (
        <div className="fixed z-50 max-h-[336px] w-72 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xl" style={{ left: slash.x, top: slash.y }} onMouseDown={(x) => x.preventDefault()}>
          {items.map((c, i) => {
            const showGroup = i === 0 || items[i - 1].group !== c.group; const I = c.icon;
            return (
              <div key={c.key}>
                {showGroup ? <p className="px-2.5 pb-1 pt-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{c.group}</p> : null}
                <button type="button" ref={(el) => { if (el && i === slash.i) el.scrollIntoView({ block: 'nearest' }); }} onMouseEnter={() => setSlash((x) => ({ ...x, i }))} onClick={() => runCmd(c)}
                  className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-1.5 text-left ${i === slash.i ? 'bg-primary/10' : ''}`}>
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border ${i === slash.i ? 'border-primary/30 bg-white text-primary' : 'border-slate-200 bg-slate-50 text-slate-600'}`}><I className="h-4 w-4" /></span>
                  <span className="min-w-0"><span className="block text-sm font-medium text-ink">{c.label}</span><span className="block truncate text-xs text-slate-400">{c.hint}</span></span>
                </button>
              </div>
            );
          })}
        </div>
      ) : null}

      <div className="keep-light-editor" onKeyDown={(x) => { if ((x.metaKey || x.ctrlKey) && x.key.toLowerCase() === 'k') { x.preventDefault(); openLink(); } }}>
        <EditorContent editor={e} />
      </div>

      <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(x) => { const f = Array.from(x.target.files || []); x.target.value = ''; uploadFiles(f); }} />
      <MediaPickerModal open={library} onClose={() => setLibrary(false)} onPick={(url) => { setLibrary(false); e.chain().focus().setImage({ src: url }).run(); }} />
    </div>
  );
}
