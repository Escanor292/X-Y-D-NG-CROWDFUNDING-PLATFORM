/**
 * SuggestionCalculator - Dynamic Amount Suggestion Engine
 * 
 * Suggests the digits the user typed, scaled by extra zeros (12 → 120.000, 1.200.000).
 * Amounts below the platform minimum are left out.
 * 
 * @module SuggestionCalculator
 */

import type {
    SuggestionCalculatorConfig,
    UnitThreshold,
    AmountSuggestion,
    UnitDefinition
} from './types';

/**
 * SuggestionCalculator class
 * 
 * Calculates dynamic amount suggestions using multiplier logic based on user input.
 * Handles unit detection, multiplier application, and label formatting.
 */
export class SuggestionCalculator {
    private config: SuggestionCalculatorConfig;

    /**
     * Creates a new SuggestionCalculator instance
     * 
     * @param config - Configuration for multipliers, unit thresholds, and limits
     */
    constructor(config: SuggestionCalculatorConfig) {
        this.config = config;
    }

    /**
     * Always 5 suggestions. "1" starts at 1.000, not 100.000.
     * Larger typed amounts keep scaling up instead of disappearing.
     */
    calculateSuggestions(input: string): AmountSuggestion[] {
        const numericInput = this.parseNumericInput(input);
        if (numericInput === null || numericInput === 0) {
            return [];
        }

        // Never suggest the number already in the input.
        // Small input starts at ×1000 (1 → 1.000). Larger input starts at the next ×10.
        const count = 5;
        const suggestions: AmountSuggestion[] = [];
        let value = numericInput < 1_000 ? numericInput * 1_000 : numericInput * 10;
        for (let index = 0; index < count; index += 1) {
            if (!Number.isSafeInteger(value)) break;
            suggestions.push({
                value,
                label: this.formatLabel(value),
                description: this.formatDescription(value),
                highlighted: false,
            });
            const next = value * 10;
            if (!Number.isSafeInteger(next)) break;
            value = next;
        }

        return suggestions;
    }

    /**
     * Detect appropriate unit scale for the given numeric value
     * 
     * Determines which unit (k = thousands, M = millions, B = billions) should be
     * applied based on the input value and configured thresholds.
     * 
     * Algorithm:
     * - For input < 10: Default to thousands (k) - assume user means "1" → "1k", "5" → "5k"
     * - For input 10-999: Use thousands (k) - "100" → "100k", "500" → "500k"
     * - For input >= 1000: Detect appropriate scale based on magnitude thresholds
     *   - 1000-999999 → thousands (k)
     *   - 1000000-999999999 → millions (M)
     *   - 1000000000+ → billions (B)
     * 
     * @param numericValue - Parsed numeric value from user input
     * @returns Object containing base number and unit symbol
     * 
     * @example
     * calculator.detectUnit(100)
     * // Returns: { base: 100, unit: "k" }
     * 
     * @example
     * calculator.detectUnit(1000)
     * // Returns: { base: 1000, unit: "k" }
     * 
     * @example
     * calculator.detectUnit(1000000)
     * // Returns: { base: 1000000, unit: "M" }
     */
    detectUnit(numericValue: number): { base: number; unit: string } {
        // If invalid input, default to thousands with base 0
        if (isNaN(numericValue) || numericValue <= 0) {
            return { base: 0, unit: "k" };
        }

        // Find the default unit (thousands)
        const defaultUnit = this.config.unitThresholds.find(u => u.unit === "k");

        if (!defaultUnit) {
            // Fallback if config is missing 'k' unit
            return { base: numericValue, unit: "k" };
        }

        // If input is small (< 10), assume user means thousands
        // e.g., "1" → 1k, "5" → 5k
        if (numericValue < 10) {
            return { base: numericValue, unit: defaultUnit.unit };
        }

        // If input is 10-999, use thousands
        // e.g., "100" → 100k, "500" → 500k
        if (numericValue < 1000) {
            return { base: numericValue, unit: defaultUnit.unit };
        }

        // If input is 1000+, detect appropriate scale based on thresholds
        // Iterate through units in reverse order (largest to smallest)
        // to find the first unit whose threshold the value meets or exceeds
        for (let i = this.config.unitThresholds.length - 1; i >= 0; i--) {
            const unit = this.config.unitThresholds[i];
            if (numericValue >= unit.minValue) {
                return { base: numericValue, unit: unit.unit };
            }
        }

        // Fallback to default unit (thousands)
        return { base: numericValue, unit: defaultUnit.unit };
    }

    /**
     * Format a numeric value into a human-readable label
     * 
     * Converts numeric values to short labels with appropriate unit suffixes
     * (e.g., 100000 → "100k", 1000000 → "1tr")
     * 
     * @param value - Numeric value in VND
     * @returns Formatted label string
     * 
     * @example
     * calculator.formatLabel(100000)
     * // Returns: "100k"
     * 
     * @example
     * calculator.formatLabel(1000000)
     * // Returns: "1tr"
     */
    /**
     * Left side is the short form. Right side is the full amount.
     * Vietnamese scales: k 10^3, tr 10^6, tỷ 10^9, nghìn tỷ 10^12, triệu tỷ 10^15, tỷ tỷ 10^18.
     */
    formatLabel(value: number): string {
        const units = [
            { multiplier: 1e18, suffix: " tỷ tỷ" },
            { multiplier: 1e15, suffix: " triệu tỷ" },
            { multiplier: 1e12, suffix: " nghìn tỷ" },
            { multiplier: 1_000_000_000, suffix: "tỷ" },
            { multiplier: 1_000_000, suffix: "tr" },
            { multiplier: 1_000, suffix: "k" },
        ];

        for (const unit of units) {
            if (value < unit.multiplier) continue;
            const quotient = value / unit.multiplier;
            if (!Number.isFinite(quotient) || quotient >= 1000) continue;
            return `${this.formatQuotient(quotient)}${unit.suffix}`;
        }

        return this.formatAmount(value);
    }

    /** Short form uses "," as the decimal mark. The full amount on the right keeps ".". */
    private formatQuotient(quotient: number): string {
        if (Number.isInteger(quotient)) return String(quotient);
        let text = quotient.toString();
        for (let digits = 1; digits <= 12; digits += 1) {
            const rounded = Number(quotient.toFixed(digits));
            if (Math.abs(rounded - quotient) < 1e-8) {
                text = rounded.toString();
                break;
            }
        }
        return text.replace(".", ",");
    }

    /**
     * Parse numeric input from user input string
     * 
     * Extracts numeric digits from the input string and returns a positive number.
     * Returns null for empty, whitespace-only, or zero values.
     * 
     * @param input - Raw user input string
     * @returns Positive number or null
     * 
     * @example
     * calculator.parseNumericInput("100")
     * // Returns: 100
     * 
     * @example
     * calculator.parseNumericInput("abc")
     * // Returns: null
     * 
     * @example
     * calculator.parseNumericInput("100abc")
     * // Returns: 100
     * 
     * @example
     * calculator.parseNumericInput("0")
     * // Returns: null
     */
    private parseNumericInput(input: string): number | null {
        // Return null for empty or whitespace-only input
        if (!input || input.trim() === "") {
            return null;
        }

        // Strip all non-numeric characters (keep only digits 0-9)
        const numericOnly = input.replace(/[^0-9]/g, "");

        // Return null if no digits found
        if (numericOnly === "") {
            return null;
        }

        // Parse to number
        const parsed = parseInt(numericOnly, 10);

        // Return null if result is NaN, zero, or negative
        if (isNaN(parsed) || parsed <= 0) {
            return null;
        }

        return parsed;
    }

    /**
     * Format description with a grouped amount
     * 
     * Formats a numeric value with Vietnamese thousands grouping (periods).
     */
    private formatAmount(value: number): string {
        return new Intl.NumberFormat("de-DE", {
            style: "decimal",
            minimumFractionDigits: 0,
        }).format(value);
    }

    /**
     * Format description with a grouped amount in Vietnamese currency.
     *
     * @example
     * calculator.formatDescription(100000)
     * // Returns: "100.000 VNĐ"
     */
    private formatDescription(value: number): string {
        return `${this.formatAmount(value)} VNĐ`;
    }
}
