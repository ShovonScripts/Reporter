'use client';

import { useEffect, useMemo } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import LinkExtension from '@tiptap/extension-link';
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  RemoveFormatting,
  Undo2,
  Unlink,
} from 'lucide-react';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackProvider';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = 'Write your article content...',
}: RichTextEditorProps) {
  const { promptInput } = useAdminFeedback();

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
      }),
      LinkExtension.configure({
        openOnClick: false,
        HTMLAttributes: {
          rel: 'noopener noreferrer',
          target: '_blank',
        },
      }),
    ],
    content: value || '',
    editorProps: {
      attributes: {
        class:
          'min-h-[360px] p-5 font-serif text-ink leading-relaxed focus:outline-none max-w-none',
        'aria-label': placeholder,
      },
    },
    onUpdate: ({ editor: current }) => {
      onChange(current.getHTML());
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (value !== editor.getHTML()) {
      editor.commands.setContent(value || '', { emitUpdate: false });
    }
  }, [editor, value]);

  const stats = useMemo(() => {
    const plain = (value || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const words = plain ? plain.split(' ').length : 0;
    const chars = plain.length;
    const minutes = words > 0 ? Math.max(1, Math.ceil(words / 200)) : 0;
    return { words, chars, minutes };
  }, [value]);

  if (!editor) {
    return (
      <div className="rounded-xl border border-hairline bg-white min-h-[430px] p-5 text-sm text-muted font-sans">
        Loading editor...
      </div>
    );
  }

  const handleSetLink = async () => {
    const previousUrl = editor.getAttributes('link').href as string | undefined;
    const url = await promptInput({
      title: 'Insert link',
      label: 'URL',
      defaultValue: previousUrl || 'https://',
      placeholder: 'https://example.com',
      confirmLabel: 'Apply',
    });

    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  const toolBtn = (active: boolean) =>
    `p-2 rounded-lg transition-colors cursor-pointer inline-flex items-center justify-center ${
      active
        ? 'bg-ink text-paper'
        : 'text-muted hover:text-ink hover:bg-manila'
    }`;

  return (
    <div className="rounded-xl border border-hairline bg-white overflow-hidden transition-all focus-within:border-ink focus-within:ring-2 focus-within:ring-accent/15">
      {/* Toolbar */}
      <div
        role="toolbar"
        aria-label="Formatting"
        className="flex flex-wrap items-center gap-1 px-3 py-2 border-b border-hairline bg-manila/50"
      >
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={toolBtn(editor.isActive('heading', { level: 2 }))}
          title="Heading 2"
          aria-label="Heading 2"
        >
          <Heading2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          className={toolBtn(editor.isActive('heading', { level: 3 }))}
          title="Heading 3"
          aria-label="Heading 3"
        >
          <Heading3 className="w-4 h-4" />
        </button>

        <span className="w-px h-5 bg-hairline mx-1" aria-hidden="true" />

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={toolBtn(editor.isActive('bold'))}
          title="Bold"
          aria-label="Bold"
        >
          <Bold className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={toolBtn(editor.isActive('italic'))}
          title="Italic"
          aria-label="Italic"
        >
          <Italic className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleSetLink}
          className={toolBtn(editor.isActive('link'))}
          title="Insert or edit link"
          aria-label="Insert or edit link"
        >
          <Link2 className="w-4 h-4" />
        </button>
        {editor.isActive('link') && (
          <button
            type="button"
            onClick={() => editor.chain().focus().unsetLink().run()}
            className={toolBtn(false)}
            title="Remove link"
            aria-label="Remove link"
          >
            <Unlink className="w-4 h-4" />
          </button>
        )}

        <span className="w-px h-5 bg-hairline mx-1" aria-hidden="true" />

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={toolBtn(editor.isActive('bulletList'))}
          title="Bullet list"
          aria-label="Bullet list"
        >
          <List className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={toolBtn(editor.isActive('orderedList'))}
          title="Numbered list"
          aria-label="Numbered list"
        >
          <ListOrdered className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          className={toolBtn(editor.isActive('blockquote'))}
          title="Blockquote"
          aria-label="Blockquote"
        >
          <Quote className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          className={toolBtn(false)}
          title="Horizontal divider"
          aria-label="Horizontal divider"
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}
          className={toolBtn(false)}
          title="Clear formatting"
          aria-label="Clear formatting"
        >
          <RemoveFormatting className="w-4 h-4" />
        </button>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            className={`${toolBtn(false)} disabled:opacity-35`}
            title="Undo"
            aria-label="Undo"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            className={`${toolBtn(false)} disabled:opacity-35`}
            title="Redo"
            aria-label="Redo"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Editor Canvas */}
      <div
        className="tiptap-editor relative cursor-text bg-paper/40"
        onClick={() => editor.chain().focus().run()}
      >
        {editor.isEmpty && (
          <p className="pointer-events-none absolute top-5 left-5 font-serif text-base text-muted/75 select-none">
            {placeholder}
          </p>
        )}
        <EditorContent editor={editor} />
      </div>

      {/* Status Footer */}
      <div className="px-4 py-2 border-t border-hairline bg-manila/40 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted font-sans">
        <div className="flex items-center gap-3">
          <span>{stats.words.toLocaleString()} words</span>
          <span>·</span>
          <span>{stats.chars.toLocaleString()} characters</span>
        </div>
        {stats.minutes > 0 && <span>~{stats.minutes} min read</span>}
      </div>
    </div>
  );
}
