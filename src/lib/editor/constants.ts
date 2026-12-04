/**
 * Editor Constants
 * Centralized configuration for the rich text editor
 */

import { CalloutVariant } from '@/types/editor';

export const EDITOR_LIMITS = {
  MAX_CONTENT_LENGTH: 50000,
  MAX_IMAGE_SIZE: 5 * 1024 * 1024,
  MAX_IMAGES_PER_DOCUMENT: 50,
  AUTOSAVE_DELAY: 2000,
  DEBOUNCE_DELAY: 300,
} as const;

export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/gif',
  'image/webp',
] as const;

export const ALLOWED_VIDEO_DOMAINS = [
  'youtube.com',
  'www.youtube.com',
  'youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'vimeo.com',
  'www.vimeo.com',
  'player.vimeo.com',
] as const;

export const ALLOWED_HTML_TAGS = [
  'p', 'br', 'strong', 'em', 'u', 's', 'strike', 'del', 'code',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'ul', 'ol', 'li',
  'blockquote', 'pre',
  'a', 'img', 'iframe',
  'div', 'span', 'mark',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'hr', 'figcaption', 'figure',
] as const;

export const ALLOWED_HTML_ATTRIBUTES: Record<string, string[]> = {
  a: ['href', 'title', 'target', 'rel'],
  img: ['src', 'alt', 'title', 'width', 'height', 'data-alignment', 'data-caption'],
  iframe: ['src', 'width', 'height', 'frameborder', 'allowfullscreen', 'allow', 'data-provider'],
  div: ['class', 'data-type', 'data-variant', 'data-payload', 'data-slot', 'data-src', 'data-provider', 'data-width', 'data-height', 'data-reward-id', 'data-title', 'data-price', 'data-image-url', 'data-link-url', 'data-campaign-id', 'data-is-preorder', 'data-delivery-date'],
  span: ['class'],
  mark: ['class'],
  code: ['class'],
  pre: ['class'],
  td: ['colspan', 'rowspan'],
  th: ['colspan', 'rowspan'],
  li: ['data-type', 'data-checked'],
  ul: ['data-type'],
  h1: ['id'],
  h2: ['id'],
  h3: ['id'],
};

export const ALLOWED_URL_SCHEMES = ['http', 'https', 'mailto'] as const;

export const CALLOUT_STYLES: Record<CalloutVariant, {
  container: string;
  icon: string;
  iconColor: string;
}> = {
  info: {
    container: 'bg-blue-50 border-blue-200 text-blue-900',
    icon: 'ℹ️',
    iconColor: 'text-blue-600',
  },
  warning: {
    container: 'bg-amber-50 border-amber-200 text-amber-900',
    icon: '⚠️',
    iconColor: 'text-amber-600',
  },
  success: {
    container: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    icon: '✓',
    iconColor: 'text-emerald-600',
  },
  danger: {
    container: 'bg-red-50 border-red-200 text-red-900',
    icon: '⚠',
    iconColor: 'text-red-600',
  },
};

export const KEYBOARD_SHORTCUTS = {
  BOLD: 'Mod-b',
  ITALIC: 'Mod-i',
  UNDERLINE: 'Mod-u',
  STRIKE: 'Mod-Shift-x',
  CODE: 'Mod-e',
  LINK: 'Mod-k',
  BULLET_LIST: 'Mod-Shift-8',
  ORDERED_LIST: 'Mod-Shift-7',
  TASK_LIST: 'Mod-Shift-9',
  BLOCKQUOTE: 'Mod-Shift-b',
  CODE_BLOCK: 'Mod-Alt-c',
  HEADING_1: 'Mod-Alt-1',
  HEADING_2: 'Mod-Alt-2',
  HEADING_3: 'Mod-Alt-3',
  UNDO: 'Mod-z',
  REDO: 'Mod-Shift-z',
  HARD_BREAK: 'Shift-Enter',
} as const;

export const EDITOR_PLACEHOLDERS = {
  CAMPAIGN_DESCRIPTION: 'Tell your campaign story... Supporters want to know what this project is about, why it matters, and how you will use the funds.',
  UPDATE_POST: 'Share the latest campaign progress...',
  FAQ: 'Enter an answer for this question...',
  REWARD_DESCRIPTION: 'Detailed description of this reward...',
  CREATOR_BIO: 'Introduce yourself and your team...',
  DEFAULT: 'Start writing...',
} as const;

export const ERROR_MESSAGES = {
  UPLOAD_FAILED: 'Could not upload the image. Please try again.',
  FILE_TOO_LARGE: 'File size exceeds the allowed limit.',
  INVALID_FILE_TYPE: 'File format is not supported.',
  INVALID_URL: 'Invalid URL.',
  CONTENT_TOO_LONG: 'Content exceeds the allowed character limit.',
  SAVE_FAILED: 'Could not save the content. Please try again.',
  NETWORK_ERROR: 'Network error. Please check your connection and try again.',
} as const;

export const URL_REGEX = /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/;

export const YOUTUBE_REGEX = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;

export const VIMEO_REGEX = /(?:vimeo\.com\/)(\d+)/;

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
