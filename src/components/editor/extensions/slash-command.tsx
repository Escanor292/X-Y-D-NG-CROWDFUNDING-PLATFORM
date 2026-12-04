/**
 * Slash Command Extension
 * Type "/" to show block insertion menu
 */

import { Extension } from '@tiptap/core';
import { ReactRenderer } from '@tiptap/react';
import { Editor } from '@tiptap/core';
import Suggestion, { SuggestionOptions } from '@tiptap/suggestion';
import tippy, { Instance as TippyInstance } from 'tippy.js';
import { SlashCommandItem, SlashCommandGroup } from '@/types/editor';
import {
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  CheckSquare,
  Quote,
  Code,
  Minus,
  Info,
  Image as ImageIcon,
  Video,
  AlertCircle,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';

export const SlashCommand = Extension.create({
  name: 'slashCommand',

  addOptions() {
    return {
      suggestion: {
        char: '/',
        startOfLine: false,
        command: ({ editor, range, props }: { editor: Editor; range: any; props: any }) => {
          props.command({ editor, range });
        },
      } as Partial<SuggestionOptions>,
    };
  },

  addProseMirrorPlugins() {
    return [
      Suggestion({
        editor: this.editor,
        ...this.options.suggestion,
      }),
    ];
  },
});

// Command groups
export function getSlashCommandGroups(editor: Editor): SlashCommandGroup[] {
  return [
    {
      name: 'Basic format',
      items: [
        {
          title: 'Heading 1',
          description: 'Large heading',
          icon: 'H1',
          command: (editor) => {
            editor.chain().focus().toggleHeading({ level: 1 }).run();
          },
          keywords: ['heading', 'h1', 'title'],
        },
        {
          title: 'Heading 2',
          description: 'Medium heading',
          icon: 'H2',
          command: (editor) => {
            editor.chain().focus().toggleHeading({ level: 2 }).run();
          },
          keywords: ['heading', 'h2', 'subtitle'],
        },
        {
          title: 'Heading 3',
          description: 'Small heading',
          icon: 'H3',
          command: (editor) => {
            editor.chain().focus().toggleHeading({ level: 3 }).run();
          },
          keywords: ['heading', 'h3'],
        },
        {
          title: 'Bulleted list',
          description: 'Create a bulleted list',
          icon: 'list',
          command: (editor) => {
            editor.chain().focus().toggleBulletList().run();
          },
          keywords: ['bullet', 'list', 'ul'],
        },
        {
          title: 'Numbered list',
          description: 'Create a numbered list',
          icon: 'ordered-list',
          command: (editor) => {
            editor.chain().focus().toggleOrderedList().run();
          },
          keywords: ['numbered', 'list', 'ol'],
        },
        {
          title: 'Checklist',
          description: 'Task list',
          icon: 'check-square',
          command: (editor) => {
            editor.chain().focus().toggleTaskList().run();
          },
          keywords: ['todo', 'task', 'checkbox'],
        },
      ],
    },
    {
      name: 'Content',
      items: [
        {
          title: 'Quote',
          description: 'Quote block',
          icon: 'quote',
          command: (editor) => {
            editor.chain().focus().toggleBlockquote().run();
          },
          keywords: ['quote', 'blockquote'],
        },
        {
          title: 'Code',
          description: 'Source code block',
          icon: 'code',
          command: (editor) => {
            editor.chain().focus().toggleCodeBlock().run();
          },
          keywords: ['code', 'codeblock', 'pre'],
        },
        {
          title: 'Horizontal line',
          description: 'Content divider',
          icon: 'minus',
          command: (editor) => {
            editor.chain().focus().setHorizontalRule().run();
          },
          keywords: ['hr', 'divider', 'line'],
        },
      ],
    },
    {
      name: 'Callout',
      items: [
        {
          title: 'Info Box',
          description: 'Info box',
          icon: 'info',
          command: (editor) => {
            editor.chain().focus().setCallout('info').run();
          },
          keywords: ['callout', 'info', 'note'],
        },
        {
          title: 'Warning Box',
          description: 'Warning box',
          icon: 'alert-triangle',
          command: (editor) => {
            editor.chain().focus().setCallout('warning').run();
          },
          keywords: ['callout', 'warning', 'caution'],
        },
        {
          title: 'Success Box',
          description: 'Success box',
          icon: 'check-circle',
          command: (editor) => {
            editor.chain().focus().setCallout('success').run();
          },
          keywords: ['callout', 'success', 'tip'],
        },
        {
          title: 'Danger Box',
          description: 'Danger box',
          icon: 'alert-circle',
          command: (editor) => {
            editor.chain().focus().setCallout('danger').run();
          },
          keywords: ['callout', 'danger', 'error'],
        },
      ],
    },
  ];
}
