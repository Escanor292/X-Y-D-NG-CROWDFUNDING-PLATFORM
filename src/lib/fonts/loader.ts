import { getFontDefinition, type ProfileFontId } from './registry';

/**
 * Load font with timeout fallback
 * @param fontId - The font identifier to load
 * @param timeoutMs - Timeout in milliseconds (default 3000ms)
 * @returns Promise that resolves when font loads or timeout occurs
 */
export function loadFontWithTimeout(
    fontId: ProfileFontId,
    timeoutMs: number = 3000
): Promise<void> {
    return new Promise((resolve) => {
        const font = getFontDefinition(fontId);

        // System font or fonts without nextFont object resolve immediately
        if (fontId === 'system' || !font.nextFont) {
            resolve();
            return;
        }

        const timeout = setTimeout(() => {
            console.warn(`Font ${fontId} load timeout after ${timeoutMs}ms, using fallback`);
            resolve(); // Resolve anyway to use fallback
        }, timeoutMs);

        // Font is loaded via Next.js optimization, wait for document.fonts.ready
        if (typeof document !== 'undefined' && document.fonts) {
            document.fonts.ready
                .then(() => {
                    clearTimeout(timeout);
                    resolve();
                })
                .catch((error) => {
                    clearTimeout(timeout);
                    console.error(`Font ${fontId} load failed:`, error);
                    resolve(); // Resolve to use fallback
                });
        } else {
            clearTimeout(timeout);
            resolve();
        }
    });
}
