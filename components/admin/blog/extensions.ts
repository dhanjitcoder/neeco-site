import { Node, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import TextAlign from '@tiptap/extension-text-align';
import Highlight from '@tiptap/extension-highlight';
import { TableKit } from '@tiptap/extension-table';
import { TaskList, TaskItem } from '@tiptap/extension-list';
import { Placeholder, CharacterCount, Focus } from '@tiptap/extensions';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import Youtube from '@tiptap/extension-youtube';
import Typography from '@tiptap/extension-typography';
import { TextStyle, Color } from '@tiptap/extension-text-style';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import { createLowlight, common } from 'lowlight';

const lowlight = createLowlight(common);

export const CALLOUTS = {
  info: { label: 'Info', emoji: 'ℹ️' },
  tip: { label: 'Tip', emoji: '💡' },
  success: { label: 'Success', emoji: '✅' },
  warning: { label: 'Warning', emoji: '⚠️' },
  danger: { label: 'Important', emoji: '🚨' },
} as const;

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    callout: { setCallout: (type?: string) => ReturnType; toggleCallout: (type?: string) => ReturnType };
  }
}

export const Callout = Node.create({
  name: 'callout',
  group: 'block',
  content: 'block+',
  defining: true,
  addAttributes() {
    return { type: { default: 'info', parseHTML: (el) => el.getAttribute('data-callout') || 'info', renderHTML: (a) => ({ 'data-callout': a.type }) } };
  },
  parseHTML() { return [{ tag: 'div[data-callout]' }]; },
  renderHTML({ HTMLAttributes }) { return ['div', mergeAttributes(HTMLAttributes, { class: 'callout' }), 0]; },
  addCommands() {
    return {
      setCallout: (type = 'info') => ({ commands }) => commands.wrapIn(this.name, { type }),
      toggleCallout: (type = 'info') => ({ commands, editor }) => editor.isActive(this.name) ? commands.lift(this.name) : commands.wrapIn(this.name, { type }),
    };
  },
});

export function buildExtensions() {
  return [
    StarterKit.configure({
      codeBlock: false,
      heading: { levels: [1, 2, 3, 4] },
      link: { openOnClick: false, autolink: true, linkOnPaste: true, defaultProtocol: 'https', HTMLAttributes: { rel: 'noopener noreferrer' } },
      dropcursor: { color: 'rgb(var(--primary))', width: 3 },
    }),
    CodeBlockLowlight.configure({ lowlight, defaultLanguage: 'plaintext' }),
    Image.configure({ allowBase64: false, resize: { enabled: true, alwaysPreserveAspectRatio: true, minWidth: 80, minHeight: 40 } }),
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Highlight.configure({ multicolor: true }),
    TextStyle,
    Color,
    Subscript,
    Superscript,
    TableKit.configure({ table: { resizable: true } }),
    TaskList,
    TaskItem.configure({ nested: true }),
    Youtube.configure({ nocookie: true, modestBranding: true, width: 760, height: 428 }),
    Typography,
    Callout,
    CharacterCount,
    Focus.configure({ className: 'has-focus', mode: 'deepest' }),
    Placeholder.configure({
      includeChildren: false,
      placeholder: ({ node, editor }) => {
        if (node.type.name === 'heading') return `Heading ${node.attrs.level}`;
        if (editor.isEmpty) return "Start writing… type  /  for blocks, or paste Markdown";
        return "Type '/' for commands";
      },
    }),
  ];
}
