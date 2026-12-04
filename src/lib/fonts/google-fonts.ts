/**
 * Google Fonts Helper & Catalog
 * -----------------------------------------------------------------------------
 * Provides popular Google Fonts options, URL generation, input parsing,
 * and client-side dynamic font loading for both Admin and User Profile themes.
 */

export interface GoogleFontOption {
  name: string;
  category: 'sans-serif' | 'serif' | 'display' | 'handwriting' | 'monospace';
  label?: string;
  popular?: boolean;
}

export const POPULAR_GOOGLE_FONTS: GoogleFontOption[] = [
  // Sans-serif
  { name: 'Roboto', category: 'sans-serif', popular: true },
  { name: 'Open Sans', category: 'sans-serif', popular: true },
  { name: 'Montserrat', category: 'sans-serif', popular: true },
  { name: 'Be Vietnam Pro', category: 'sans-serif', popular: true },
  { name: 'Inter', category: 'sans-serif', popular: true },
  { name: 'Nunito', category: 'sans-serif', popular: true },
  { name: 'Quicksand', category: 'sans-serif', popular: true },
  { name: 'Oswald', category: 'sans-serif', popular: true },
  { name: 'Comfortaa', category: 'sans-serif', popular: true },

  // Serif
  { name: 'Playfair Display', category: 'serif', popular: true },
  { name: 'Lora', category: 'serif', popular: true },
  { name: 'Merriweather', category: 'serif', popular: true },
  { name: 'Cinzel', category: 'serif', popular: true },

  // Handwriting & Display
  { name: 'Dancing Script', category: 'handwriting', popular: true },
  { name: 'Caveat', category: 'handwriting', popular: true },
  { name: 'Pacifico', category: 'handwriting', popular: true },
  { name: 'Great Vibes', category: 'handwriting', popular: true },

  // Monospace & Tech
  { name: 'Space Grotesk', category: 'sans-serif', popular: true },
  { name: 'Fira Code', category: 'monospace', popular: true },
];

/**
 * Validates whether a font name is clean and safe for Google Fonts API.
 */
export function isValidGoogleFontName(name: string): boolean {
  if (!name || typeof name !== 'string') return false;
  const trimmed = name.trim();
  if (trimmed.length < 2 || trimmed.length > 60) return false;
  // Disallow angle brackets, semicolons, quotes or dangerous CSS injection
  return /^[a-zA-Z0-9\s\-&']+$/.test(trimmed);
}

/**
 * Checks whether an ID represents a Google Font identifier (e.g. "google:Dancing Script")
 */
export function isGoogleFontId(id: string): boolean {
  if (!id || typeof id !== 'string') return false;
  if (!id.startsWith('google:')) return false;
  const name = id.replace(/^google:/, '').trim();
  return isValidGoogleFontName(name);
}

/**
 * Extracts a clean font name from raw text, "google:FontName", or a pasted Google Fonts URL.
 * e.g. "https://fonts.google.com/specimen/Dancing+Script" -> "Dancing Script"
 * e.g. "https://fonts.googleapis.com/css2?family=Dancing+Script:wght@400... " -> "Dancing Script"
 */
export function extractGoogleFontName(input: string): string | null {
  if (!input || typeof input !== 'string') return null;
  let raw = input.trim();

  // Strip prefix if present
  if (raw.startsWith('google:')) {
    raw = raw.replace(/^google:/, '').trim();
  }

  // Handle Google Fonts specimen or embed URL
  if (raw.includes('fonts.google.com') || raw.includes('fonts.googleapis.com')) {
    const familyMatch = raw.match(/[?&]family=([^&:]+)/);
    if (familyMatch && familyMatch[1]) {
      raw = decodeURIComponent(familyMatch[1].replace(/\+/g, ' ')).trim();
    } else {
      const specimenMatch = raw.match(/specimen\/([^/?#]+)/);
      if (specimenMatch && specimenMatch[1]) {
        raw = decodeURIComponent(specimenMatch[1].replace(/\+/g, ' ')).trim();
      }
    }
  }

  // Strip enclosing quotes if any
  raw = raw.replace(/^["']|["']$/g, '').trim();

  return isValidGoogleFontName(raw) ? raw : null;
}

/**
 * Builds Google Fonts stylesheet URL
 */
export function getGoogleFontEmbedUrl(fontName: string): string {
  const cleanName = fontName.replace(/^google:/, '').trim();
  const encoded = encodeURIComponent(cleanName).replace(/%20/g, '+');
  return `https://fonts.googleapis.com/css2?family=${encoded}:ital,wght@0,400;0,600;0,700;1,400&display=swap`;
}

/**
 * Returns CSS font-family string with safe fallbacks
 */
export function getGoogleFontFamilyCss(fontName: string, category: string = 'sans-serif'): string {
  const cleanName = fontName.replace(/^google:/, '').trim();
  const fallback =
    category === 'serif'
      ? 'Georgia, serif'
      : category === 'monospace'
        ? 'ui-monospace, monospace'
        : category === 'handwriting'
          ? 'cursive, sans-serif'
          : 'system-ui, -apple-system, sans-serif';
  return `"${cleanName}", ${fallback}`;
}

/**
 * Injects a Google Font link tag in browser dynamically for live preview
 */
export function loadGoogleFontInBrowser(fontName: string): void {
  if (typeof document === 'undefined' || !fontName) return;
  const clean = fontName.replace(/^google:/, '').trim();
  if (!isValidGoogleFontName(clean)) return;

  const slug = clean.toLowerCase().replace(/[^a-z0-9]/g, '-');
  const elementId = `google-font-embed-${slug}`;
  if (document.getElementById(elementId)) return;

  const link = document.createElement('link');
  link.id = elementId;
  link.rel = 'stylesheet';
  link.href = getGoogleFontEmbedUrl(clean);
  document.head.appendChild(link);
}
