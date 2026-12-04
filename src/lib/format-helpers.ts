/**
 * Number formatting utilities for campaign metrics
 */

/**
 * Formats large numbers with k/M suffixes
 * @param count - Number to format
 * @returns Formatted string (e.g., "1.2k", "5M", "42")
 * 
 * Examples:
 * - 0-999: display as-is ("0", "42", "999")
 * - 1000-999999: display with "k" suffix ("1.0k", "1.2k", "999.9k")
 * - 1000000+: display with "M" suffix ("1.0M", "1.5M", "10.2M")
 * - Negative numbers: return "0"
 * - One decimal place for formatted numbers
 */
export function formatCount(count: number): string {
    // Handle negative numbers and edge cases
    if (count < 0 || !Number.isFinite(count)) {
        return "0";
    }

    // Handle millions
    if (count >= 1_000_000) {
        return `${(count / 1_000_000).toFixed(1)}M`;
    }

    // Handle thousands
    if (count >= 1_000) {
        return `${(count / 1_000).toFixed(1)}k`;
    }

    // Handle 0-999: display as-is
    return count.toString();
}
