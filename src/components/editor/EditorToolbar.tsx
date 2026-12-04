/**
 * Editor Toolbar
 * Fixed toolbar with all formatting options
 */

'use client';

import React from 'react';
import { Editor } from '@tiptap/react';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Code,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  CheckSquare,
  Quote,
  CodeIcon,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Link as LinkIcon,
  Image as ImageIcon,
  Video,
  Package,
  Minus,
  Undo,
  Redo,
  Highlighter,
  Info,
  AlertTriangle,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';

interface EditorToolbarProps {
  editor: Editor | null;
  onImageUpload?: () => void;
  onVideoEmbed?: () => void;
  onLinkInsert?: () => void;
  onProductBox?: () => void;
}

interface ToolbarButtonProps {
  onClick: () => void;
  isActive?: boolean;
  disabled?: boolean;
  title: string;
  children: React.ReactNode;
  'data-link-button'?: string;
  'data-video-button'?: string;
  'data-product-button'?: string;
}

function ToolbarButton({ onClick, isActive, disabled, title, children, ...props }: ToolbarButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      {...props}
      className={`
        flex items-center justify-center w-9 h-9 rounded-xl transition-all duration-150
        disabled:opacity-30 disabled:cursor-not-allowed
        ${isActive
          ? 'bg-pgreen text-white shadow-sm'
          : 'text-gray-600 hover:bg-pgreen/10 hover:text-pgreen'
        }
      `}
    >
      {children}
    </button>
  );
}

function ToolbarDivider() {
  return <div className="w-px h-6 bg-pgreen/10 mx-1" />;
}

function ToolbarGroup({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center gap-1">{children}</div>;
}

export function EditorToolbar({ editor, onImageUpload, onVideoEmbed, onLinkInsert, onProductBox }: EditorToolbarProps) {
  if (!editor) return null;

  return (
    <div className="sticky top-0 z-10 bg-cream/40 backdrop-blur-md border-b border-pgreen/10 shadow-sm">
      <div className="hidden md:flex flex-wrap items-center gap-1.5 px-4 py-2.5">
        <ToolbarGroup>
          <ToolbarButton onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} title="Undo (Ctrl+Z)"><Undo size={16} /></ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} title="Redo (Ctrl+Shift+Z)"><Redo size={16} /></ToolbarButton>
        </ToolbarGroup>
        <ToolbarDivider />
        <ToolbarGroup>
          <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} isActive={editor.isActive('heading', { level: 1 })} title="Heading 1"><Heading1 size={16} /></ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} isActive={editor.isActive('heading', { level: 2 })} title="Heading 2"><Heading2 size={16} /></ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} isActive={editor.isActive('heading', { level: 3 })} title="Heading 3"><Heading3 size={16} /></ToolbarButton>
        </ToolbarGroup>
        <ToolbarDivider />
        <ToolbarGroup>
          <ToolbarButton onClick={() => editor.chain().focus().toggleBold().run()} isActive={editor.isActive('bold')} title="Bold (Ctrl+B)"><Bold size={16} /></ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleItalic().run()} isActive={editor.isActive('italic')} title="Italic (Ctrl+I)"><Italic size={16} /></ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleUnderline().run()} isActive={editor.isActive('underline')} title="Underline (Ctrl+U)"><UnderlineIcon size={16} /></ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleStrike().run()} isActive={editor.isActive('strike')} title="Strikethrough"><Strikethrough size={16} /></ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleCode().run()} isActive={editor.isActive('code')} title="Code (Ctrl+E)"><Code size={16} /></ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleHighlight().run()} isActive={editor.isActive('highlight')} title="Highlight"><Highlighter size={16} /></ToolbarButton>
        </ToolbarGroup>
        <ToolbarDivider />
        <ToolbarGroup>
          <ToolbarButton onClick={() => editor.chain().focus().toggleBulletList().run()} isActive={editor.isActive('bulletList')} title="Bulleted list"><List size={16} /></ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleOrderedList().run()} isActive={editor.isActive('orderedList')} title="Numbered list"><ListOrdered size={16} /></ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleTaskList().run()} isActive={editor.isActive('taskList')} title="Checklist"><CheckSquare size={16} /></ToolbarButton>
        </ToolbarGroup>
        <ToolbarDivider />
        <ToolbarGroup>
          <ToolbarButton onClick={() => editor.chain().focus().toggleBlockquote().run()} isActive={editor.isActive('blockquote')} title="Quote"><Quote size={16} /></ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleCodeBlock().run()} isActive={editor.isActive('codeBlock')} title="Code block"><CodeIcon size={16} /></ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().setHorizontalRule().run()} title="Horizontal line"><Minus size={16} /></ToolbarButton>
        </ToolbarGroup>
        <ToolbarDivider />
        <ToolbarGroup>
          <ToolbarButton onClick={() => editor.chain().focus().setTextAlign('left').run()} isActive={editor.isActive({ textAlign: 'left' })} title="Align left"><AlignLeft size={16} /></ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().setTextAlign('center').run()} isActive={editor.isActive({ textAlign: 'center' })} title="Align center"><AlignCenter size={16} /></ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().setTextAlign('right').run()} isActive={editor.isActive({ textAlign: 'right' })} title="Align right"><AlignRight size={16} /></ToolbarButton>
        </ToolbarGroup>
        <ToolbarDivider />
        <ToolbarGroup>
          <ToolbarButton onClick={onLinkInsert || (() => { })} data-link-button="true" isActive={editor.isActive('link')} title="Insert link (Ctrl+K)"><LinkIcon size={16} /></ToolbarButton>
          <ToolbarButton onClick={onImageUpload || (() => { })} title="Insert image"><ImageIcon size={16} /></ToolbarButton>
          <ToolbarButton onClick={onVideoEmbed || (() => { })} data-video-button="true" title="Insert video"><Video size={16} /></ToolbarButton>
          <ToolbarButton onClick={onProductBox || (() => { })} data-product-button="true" title="Insert a product box into the post"><Package size={16} /></ToolbarButton>
        </ToolbarGroup>
        <ToolbarDivider />
        <ToolbarGroup>
          <ToolbarButton onClick={() => editor.chain().focus().toggleCallout('info').run()} isActive={editor.isActive('callout', { variant: 'info' })} title="Insert note box"><Info size={16} /></ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleCallout('warning').run()} isActive={editor.isActive('callout', { variant: 'warning' })} title="Insert warning box"><AlertTriangle size={16} /></ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleCallout('success').run()} isActive={editor.isActive('callout', { variant: 'success' })} title="Insert success box"><CheckCircle size={16} /></ToolbarButton>
          <ToolbarButton onClick={() => editor.chain().focus().toggleCallout('danger').run()} isActive={editor.isActive('callout', { variant: 'danger' })} title="Insert important box"><AlertCircle size={16} /></ToolbarButton>
        </ToolbarGroup>
      </div>

      <div className="flex md:hidden items-center gap-2 px-3 py-2.5 overflow-x-auto hide-scrollbar">
        <ToolbarButton onClick={() => editor.chain().focus().toggleBold().run()} isActive={editor.isActive('bold')} title="Bold"><Bold size={16} /></ToolbarButton>
        <ToolbarButton onClick={() => editor.chain().focus().toggleItalic().run()} isActive={editor.isActive('italic')} title="Italic"><Italic size={16} /></ToolbarButton>
        <ToolbarButton onClick={onLinkInsert || (() => { })} isActive={editor.isActive('link')} title="Link"><LinkIcon size={16} /></ToolbarButton>
        <ToolbarDivider />
        <ToolbarButton onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} isActive={editor.isActive('heading', { level: 2 })} title="Heading"><Heading2 size={16} /></ToolbarButton>
        <ToolbarButton onClick={() => editor.chain().focus().toggleBulletList().run()} isActive={editor.isActive('bulletList')} title="List"><List size={16} /></ToolbarButton>
        <ToolbarButton onClick={() => editor.chain().focus().toggleBlockquote().run()} isActive={editor.isActive('blockquote')} title="Quote"><Quote size={16} /></ToolbarButton>
        <ToolbarDivider />
        <ToolbarButton onClick={onImageUpload || (() => { })} title="Image"><ImageIcon size={16} /></ToolbarButton>
        <ToolbarButton onClick={onProductBox || (() => { })} data-product-button="true" title="Product"><Package size={16} /></ToolbarButton>
        <ToolbarButton onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} title="Undo"><Undo size={16} /></ToolbarButton>
        <ToolbarButton onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} title="Redo"><Redo size={16} /></ToolbarButton>
      </div>
    </div>
  );
}
