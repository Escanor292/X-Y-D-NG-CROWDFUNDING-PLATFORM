import { Source_Sans_3, Playfair_Display, Nunito, Inter, Lora, Space_Grotesk } from 'next/font/google';

export const PROFILE_FONTS = [
    'system',
    'inter',
    'source-sans',
    'nunito',
    'playfair',
    'lora',
    'space-grotesk',
] as const;

export type BuiltinProfileFontId = (typeof PROFILE_FONTS)[number];
export type ProfileFontId = BuiltinProfileFontId | (string & {});

export interface FontDefinition {
    id: ProfileFontId;
    label: string;
    category: 'sans-serif' | 'serif' | 'monospace';
    previewText: string;
    cssFamily: string;
    fallback: string;
    nextFont?: any;
    wcagAA: boolean;
}

// Next.js font instances (pre-configured)
export const inter = Inter({
    subsets: ['latin', 'vietnamese'],
    display: 'swap',
    variable: '--font-inter',
    weight: ['400', '600', '700'],
});

export const sourceSans = Source_Sans_3({
    subsets: ['latin', 'vietnamese'],
    display: 'swap',
    variable: '--font-source-sans',
    weight: ['400', '600', '700'],
});

export const nunito = Nunito({
    subsets: ['latin', 'vietnamese'],
    display: 'swap',
    variable: '--font-nunito',
    weight: ['400', '600', '700'],
});

export const playfair = Playfair_Display({
    subsets: ['latin', 'vietnamese'],
    display: 'swap',
    variable: '--font-playfair',
    weight: ['400', '600', '700'],
});

export const lora = Lora({
    subsets: ['latin', 'vietnamese'],
    display: 'swap',
    variable: '--font-lora',
    weight: ['400', '600', '700'],
});

export const spaceGrotesk = Space_Grotesk({
    subsets: ['latin', 'vietnamese'],
    display: 'swap',
    variable: '--font-space-grotesk',
    weight: ['400', '600', '700'],
});

export const FONT_REGISTRY: Record<ProfileFontId, FontDefinition> = {
    'system': {
        id: 'system',
        label: 'System Default',
        category: 'sans-serif',
        previewText: 'System default - fast and familiar',
        cssFamily: 'ui-sans-serif, system-ui, sans-serif',
        fallback: 'ui-sans-serif, system-ui, sans-serif',
        wcagAA: true,
    },
    'inter': {
        id: 'inter',
        label: 'Inter',
        category: 'sans-serif',
        previewText: 'Modern and clear - optimized for screens',
        cssFamily: 'var(--font-inter)',
        fallback: 'ui-sans-serif, system-ui, sans-serif',
        nextFont: inter,
        wcagAA: true,
    },
    'source-sans': {
        id: 'source-sans',
        label: 'Source Sans 3',
        category: 'sans-serif',
        previewText: 'Professional, easy to read - Best for long content',
        cssFamily: 'var(--font-source-sans)',
        fallback: 'ui-sans-serif, system-ui, sans-serif',
        nextFont: sourceSans,
        wcagAA: true,
    },
    'nunito': {
        id: 'nunito',
        label: 'Nunito',
        category: 'sans-serif',
        previewText: 'Friendly and rounded — warm and approachable',
        cssFamily: 'var(--font-nunito)',
        fallback: 'ui-rounded, Trebuchet MS, sans-serif',
        nextFont: nunito,
        wcagAA: true,
    },
    'playfair': {
        id: 'playfair',
        label: 'Playfair Display',
        category: 'serif',
        previewText: 'Elegant and refined — classic style',
        cssFamily: 'var(--font-playfair)',
        fallback: 'Georgia, serif',
        nextFont: playfair,
        wcagAA: true,
    },
    'lora': {
        id: 'lora',
        label: 'Lora',
        category: 'serif',
        previewText: 'Traditional and refined — literature and art',
        cssFamily: 'var(--font-lora)',
        fallback: 'Georgia, Cambria, serif',
        nextFont: lora,
        wcagAA: true,
    },
    'space-grotesk': {
        id: 'space-grotesk',
        label: 'Space Grotesk',
        category: 'sans-serif',
        previewText: 'Creative and original — tech and design',
        cssFamily: 'var(--font-space-grotesk)',
        fallback: 'ui-monospace, monospace',
        nextFont: spaceGrotesk,
        wcagAA: true,
    },
};

/**
 * Get font definition by fontId, returns system font as fallback for invalid IDs
 * @param fontId - The font identifier to look up
 * @returns FontDefinition object for the requested font or system font
 */
export function getFontDefinition(fontId: ProfileFontId | string): FontDefinition {
    if (fontId in FONT_REGISTRY) {
        return FONT_REGISTRY[fontId as BuiltinProfileFontId];
    }
    if (typeof fontId === 'string' && fontId.startsWith('google:')) {
        const name = fontId.replace(/^google:/, '').trim();
        return {
            id: fontId as any,
            label: name,
            category: 'sans-serif',
            previewText: `${name} — optional Google Font`,
            cssFamily: `"${name}"`,
            fallback: 'system-ui, -apple-system, sans-serif',
            wcagAA: true,
        };
    }
    return FONT_REGISTRY['system'];
}

/**
 * Generate CSS variable string from all Next.js font instances
 * @returns Space-separated CSS variable names for all fonts with nextFont
 */
export function getFontCSSVariables(): string {
    return Object.values(FONT_REGISTRY)
        .filter(font => font.nextFont)
        .map(font => font.nextFont.variable)
        .join(' ');
}
