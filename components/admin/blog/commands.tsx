import type { Editor } from '@tiptap/core';
import { Pilcrow, Heading1, Heading2, Heading3, Heading4, List, ListOrdered, ListChecks, Quote, Code2, Minus, Image as ImageIcon, Video as Youtube, Table, Info, Lightbulb, AlertTriangle, CheckCircle2, Siren, Images, Link2 } from 'lucide-react';

export type BlockCmd = { key: string; label: string; hint: string; icon: any; group: string; keywords: string; run: (e: Editor, h: CmdHelpers) => void };
export type CmdHelpers = { uploadImage: () => void; pickImage: () => void; askYoutube: () => void; askLink: () => void };

export const BLOCK_COMMANDS: BlockCmd[] = [
  { key: 'p', label: 'Text', hint: 'Plain paragraph', icon: Pilcrow, group: 'Basic', keywords: 'paragraph text normal', run: (e) => e.chain().focus().setParagraph().run() },
  { key: 'h1', label: 'Heading 1', hint: 'Big section title', icon: Heading1, group: 'Basic', keywords: 'h1 title heading large', run: (e) => e.chain().focus().setHeading({ level: 1 }).run() },
  { key: 'h2', label: 'Heading 2', hint: 'Section heading', icon: Heading2, group: 'Basic', keywords: 'h2 heading subtitle', run: (e) => e.chain().focus().setHeading({ level: 2 }).run() },
  { key: 'h3', label: 'Heading 3', hint: 'Sub-section', icon: Heading3, group: 'Basic', keywords: 'h3 heading', run: (e) => e.chain().focus().setHeading({ level: 3 }).run() },
  { key: 'h4', label: 'Heading 4', hint: 'Small heading', icon: Heading4, group: 'Basic', keywords: 'h4 heading small', run: (e) => e.chain().focus().setHeading({ level: 4 }).run() },
  { key: 'ul', label: 'Bulleted list', hint: 'Simple bullets', icon: List, group: 'Lists', keywords: 'bullet unordered list ul', run: (e) => e.chain().focus().toggleBulletList().run() },
  { key: 'ol', label: 'Numbered list', hint: '1, 2, 3…', icon: ListOrdered, group: 'Lists', keywords: 'number ordered list ol', run: (e) => e.chain().focus().toggleOrderedList().run() },
  { key: 'todo', label: 'Checklist', hint: 'Tick-box list', icon: ListChecks, group: 'Lists', keywords: 'todo task check checklist', run: (e) => e.chain().focus().toggleTaskList().run() },
  { key: 'quote', label: 'Quote', hint: 'Pull quote', icon: Quote, group: 'Blocks', keywords: 'quote blockquote citation', run: (e) => e.chain().focus().toggleBlockquote().run() },
  { key: 'info', label: 'Info callout', hint: 'Highlighted note', icon: Info, group: 'Blocks', keywords: 'callout info note box', run: (e) => e.chain().focus().setCallout('info').run() },
  { key: 'tip', label: 'Tip callout', hint: 'Helpful tip', icon: Lightbulb, group: 'Blocks', keywords: 'callout tip idea', run: (e) => e.chain().focus().setCallout('tip').run() },
  { key: 'success', label: 'Success callout', hint: 'Positive note', icon: CheckCircle2, group: 'Blocks', keywords: 'callout success done green', run: (e) => e.chain().focus().setCallout('success').run() },
  { key: 'warn', label: 'Warning callout', hint: 'Be careful', icon: AlertTriangle, group: 'Blocks', keywords: 'callout warning caution', run: (e) => e.chain().focus().setCallout('warning').run() },
  { key: 'danger', label: 'Important callout', hint: 'Critical info', icon: Siren, group: 'Blocks', keywords: 'callout danger important red', run: (e) => e.chain().focus().setCallout('danger').run() },
  { key: 'code', label: 'Code block', hint: 'With syntax colours', icon: Code2, group: 'Blocks', keywords: 'code snippet pre programming', run: (e) => e.chain().focus().toggleCodeBlock().run() },
  { key: 'table', label: 'Table', hint: '3 × 3 table', icon: Table, group: 'Blocks', keywords: 'table grid rows columns', run: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
  { key: 'hr', label: 'Divider', hint: 'Horizontal line', icon: Minus, group: 'Blocks', keywords: 'divider hr line separator', run: (e) => e.chain().focus().setHorizontalRule().run() },
  { key: 'img', label: 'Upload image', hint: 'From your computer', icon: ImageIcon, group: 'Media', keywords: 'image photo picture upload', run: (_e, h) => h.uploadImage() },
  { key: 'lib', label: 'Image from library', hint: 'Media library', icon: Images, group: 'Media', keywords: 'image media library gallery', run: (_e, h) => h.pickImage() },
  { key: 'yt', label: 'YouTube video', hint: 'Embed a video', icon: Youtube, group: 'Media', keywords: 'youtube video embed', run: (_e, h) => h.askYoutube() },
  { key: 'link', label: 'Link', hint: 'Insert a link', icon: Link2, group: 'Media', keywords: 'link url href', run: (_e, h) => h.askLink() },
];

export function filterCommands(q: string) {
  const s = q.toLowerCase().trim();
  if (!s) return BLOCK_COMMANDS;
  return BLOCK_COMMANDS.filter((c) => c.label.toLowerCase().includes(s) || c.keywords.includes(s) || c.key === s);
}
