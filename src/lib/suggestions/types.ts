/**
 * Type definitions for Dynamic Input Suggestion feature
 * 
 * This module defines all TypeScript interfaces and types used across
 * the suggestion calculator logic and React components for the amount
 * input field with dynamic autocomplete suggestions.
 */

/**
 * Represents a single amount suggestion displayed in the dropdown
 * 
 * @property value - Numeric value in VND (e.g., 100000)
 * @property label - Short display label (e.g., "100k", "1M")
 * @property description - Full formatted description (e.g., "100,000 VND")
 * @property highlighted - Whether this suggestion is currently highlighted via keyboard navigation
 */
export interface AmountSuggestion {
    value: number;
    label: string;
    description: string;
    highlighted: boolean;
}

/**
 * Defines a unit scale for formatting suggestions
 * 
 * @property symbol - Short unit symbol (e.g., "k", "M", "B")
 * @property name - Unit name (e.g., "thousand", "million", "billion")
 * @property multiplier - Numeric multiplier value (e.g., 1000, 1000000, 1000000000)
 * @property threshold - Minimum value at which to start using this unit
 */
export interface UnitDefinition {
    symbol: string;
    name: string;
    multiplier: number;
    threshold: number;
}

/**
 * Configuration for the multiplier logic engine
 * 
 * @property baseMultipliers - Standard multipliers to apply (e.g., [1, 2, 5, 10])
 * @property units - Available unit scales sorted by threshold ascending
 * @property minAmount - Minimum valid pledge amount (default: 50000 VND)
 * @property maxAmount - Maximum reasonable amount (default: 1000000000 VND)
 */
export interface MultiplierConfig {
    baseMultipliers: number[];
    units: UnitDefinition[];
    minAmount: number;
    maxAmount: number;
}

/**
 * Configuration for the suggestion calculator
 * 
 * @property baseMultipliers - Multipliers to apply to base input (e.g., [1, 2, 5, 10])
 * @property unitThresholds - Thresholds defining when to use k, M, B units
 * @property maxSuggestions - Maximum number of suggestions to return (default: 6)
 * @property minAmount - Minimum valid pledge amount (default: 50000 VND)
 * @property maxAmount - Maximum reasonable amount (default: 1000000000 VND)
 */
export interface SuggestionCalculatorConfig {
    baseMultipliers: number[];
    unitThresholds: UnitThreshold[];
    maxSuggestions: number;
    minAmount: number;
    maxAmount: number;
}

/**
 * Defines a threshold for switching between unit scales
 * 
 * @property minValue - Minimum value to trigger this unit (e.g., 1000 for "k")
 * @property unit - Unit symbol (e.g., "k", "M", "B")
 * @property multiplier - Numeric multiplier for this unit (e.g., 1000 for "k")
 */
export interface UnitThreshold {
    minValue: number;
    unit: string;
    multiplier: number;
}
