"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import SuggestionDropdown from "./SuggestionDropdown";
import { SuggestionCalculator } from "@/lib/suggestions/SuggestionCalculator";
import type { AmountSuggestion } from "@/lib/suggestions/types";

interface AmountInputWithSuggestionsProps {
    value: string;
    onChange: (numericValue: number, displayValue: string) => void;
    onFocus?: () => void;
    onBlur?: () => void;
    className?: string;
    placeholder?: string;
    disabled?: boolean;
}

/**
 * AmountInputWithSuggestions Component
 * 
 * A wrapper component that combines an amount input field with dynamic suggestion dropdown.
 * Manages state for suggestions, dropdown visibility, and keyboard navigation.
 * 
 * Features:
 * - Calculates suggestions when input value changes (non-empty)
 * - Shows dropdown when input has focus and suggestions exist
 * - Hides dropdown when input is empty or loses focus (with 200ms delay)
 * - Closes dropdown when external value changes (e.g., preset button clicks)
 * - Formats input display value using Vietnamese locale (de-DE)
 * - Parses input on change to extract numeric value
 * - Calls onChange callback with both numeric value and display value
 * 
 * Validates Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.5, 6.1, 6.2, 8.1, 9.1, 9.2, 9.3, 9.4
 */
export default function AmountInputWithSuggestions({
    value,
    onChange,
    onFocus,
    onBlur,
    className,
    placeholder,
    disabled = false,
}: AmountInputWithSuggestionsProps) {
    // State management
    const [suggestions, setSuggestions] = useState<AmountSuggestion[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [highlightedIndex, setHighlightedIndex] = useState(-1);
    const [isFocused, setIsFocused] = useState(false);

    // Refs
    const inputRef = useRef<HTMLInputElement>(null);
    const blurTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const previousValueRef = useRef<string>(value);
    const skipExternalCloseRef = useRef(false);
    const lastTypedDisplayRef = useRef<string | null>(null);

    // Instantiate SuggestionCalculator
    const calculator = useMemo(() => {
        return new SuggestionCalculator({
            baseMultipliers: [1, 2, 5, 10],
            unitThresholds: [
                { minValue: 1000, unit: "k", multiplier: 1000 },
                { minValue: 1000000, unit: "M", multiplier: 1000000 },
                { minValue: 1000000000, unit: "B", multiplier: 1000000000 },
            ],
            maxSuggestions: 6,
            minAmount: 50000,
            maxAmount: 1000000000,
        });
    }, []);

    /**
     * Parse input string to extract numeric value
     * Strips non-numeric characters and returns positive number or null
     */
    const parseNumericInput = useCallback((input: string): number | null => {
        if (!input || input.trim() === "") {
            return null;
        }

        // Strip all non-numeric characters (keep only digits 0-9)
        const numericOnly = input.replace(/[^0-9]/g, "");

        if (numericOnly === "") {
            return null;
        }

        const parsed = parseInt(numericOnly, 10);

        // Return null if result is NaN, zero, or negative
        if (isNaN(parsed) || parsed <= 0) {
            return null;
        }

        return parsed;
    }, []);

    /**
     * Format numeric value using Vietnamese locale (de-DE)
     * Example: 100000 → "100.000"
     */
    const formatDisplayValue = useCallback((numericValue: number): string => {
        return new Intl.NumberFormat("de-DE", {
            style: "decimal",
            minimumFractionDigits: 0,
        }).format(numericValue);
    }, []);

    /**
     * Watch for external value changes (e.g., from preset buttons)
     * Requirement 8.1: When preset button is clicked, close dropdown immediately
     */
    useEffect(() => {
        // Only react if value actually changed
        if (value === previousValueRef.current) {
            return;
        }

        previousValueRef.current = value;

        if (skipExternalCloseRef.current || value === lastTypedDisplayRef.current) {
            skipExternalCloseRef.current = false;
            lastTypedDisplayRef.current = null;
            return;
        }

        const numericValue = parseNumericInput(value);
        if (numericValue !== null) {
            setIsOpen(false);
            setSuggestions([]);
            setHighlightedIndex(-1);
        }
    }, [value, parseNumericInput]);

    /**
     * Handle input change event
     * Parses input, calculates suggestions, and calls onChange callback
     */
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const rawInput = e.target.value;

        // Parse numeric value from input
        const numericValue = parseNumericInput(rawInput);

        if (numericValue === null) {
            // Empty or invalid input - clear suggestions and close dropdown
            setSuggestions([]);
            setIsOpen(false);
            onChange(0, "");
            return;
        }

        // Format display value using Vietnamese locale
        const displayValue = formatDisplayValue(numericValue);

        const calculatedSuggestions = calculator.calculateSuggestions(rawInput);
        setSuggestions(calculatedSuggestions);

        if (calculatedSuggestions.length > 0 && isFocused) {
            setIsOpen(true);
            setHighlightedIndex(-1);
        } else {
            setIsOpen(false);
        }

        skipExternalCloseRef.current = true;
        lastTypedDisplayRef.current = displayValue;
        Promise.resolve().then(() => {
            skipExternalCloseRef.current = false;
        });
        onChange(numericValue, displayValue);
    };

    /**
     * Handle input focus event
     * Shows dropdown if suggestions exist
     */
    const handleFocus = () => {
        // Clear any pending blur timeout
        if (blurTimeoutRef.current) {
            clearTimeout(blurTimeoutRef.current);
            blurTimeoutRef.current = null;
        }

        setIsFocused(true);

        // Show dropdown if we have suggestions
        if (suggestions.length > 0) {
            setIsOpen(true);
        }

        // Call optional onFocus callback
        if (onFocus) {
            onFocus();
        }
    };

    /**
     * Handle input blur event
     * Hides dropdown after 200ms delay
     */
    const handleBlur = () => {
        // Delay closing dropdown to allow click events on suggestions
        blurTimeoutRef.current = setTimeout(() => {
            setIsFocused(false);
            setIsOpen(false);
            setHighlightedIndex(-1);

            // Call optional onBlur callback
            if (onBlur) {
                onBlur();
            }
        }, 200);
    };

    /**
     * Handle suggestion selection (click)
     * Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5
     */
    const handleSuggestionSelect = (amount: number) => {
        // Clear any pending blur timeout
        if (blurTimeoutRef.current) {
            clearTimeout(blurTimeoutRef.current);
            blurTimeoutRef.current = null;
        }

        // Format display value
        const displayValue = formatDisplayValue(amount);
        skipExternalCloseRef.current = true;
        onChange(amount, displayValue);

        // Close dropdown
        setIsOpen(false);
        setSuggestions([]);

        // Return focus to input
        if (inputRef.current) {
            inputRef.current.focus();
        }
    };

    /**
     * Handle keyboard navigation
     * Supports ArrowDown, ArrowUp, Enter, and Escape keys
     * Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7
     */
    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        // Only handle keyboard navigation when dropdown is open and has suggestions
        if (!isOpen || suggestions.length === 0) {
            return;
        }

        switch (e.key) {
            case "ArrowDown":
                // Prevent default browser behavior (cursor movement)
                e.preventDefault();

                // Increment highlightedIndex, clamp to suggestions.length - 1
                setHighlightedIndex((prevIndex) => {
                    if (prevIndex < suggestions.length - 1) {
                        return prevIndex + 1;
                    }
                    // Keep at last position if already at end (Requirement 5.3)
                    return prevIndex;
                });
                break;

            case "ArrowUp":
                // Prevent default browser behavior (cursor movement)
                e.preventDefault();

                // Decrement highlightedIndex, clamp to 0
                setHighlightedIndex((prevIndex) => {
                    if (prevIndex > 0) {
                        return prevIndex - 1;
                    }
                    // Keep at first position if already at start (Requirement 5.4)
                    return prevIndex;
                });
                break;

            case "Enter":
                // Prevent default browser behavior (form submission)
                e.preventDefault();

                // Select highlighted suggestion if index is valid (Requirement 5.5)
                if (highlightedIndex >= 0 && highlightedIndex < suggestions.length) {
                    const selectedSuggestion = suggestions[highlightedIndex];
                    handleSuggestionSelect(selectedSuggestion.value);
                }
                break;

            case "Escape":
                // Prevent default browser behavior
                e.preventDefault();

                // Close dropdown and return focus to input (Requirement 5.6)
                setIsOpen(false);
                setHighlightedIndex(-1);

                // Focus is already on input since this is input's keydown event
                // but we ensure it explicitly
                if (inputRef.current) {
                    inputRef.current.focus();
                }
                break;
        }
    };

    // Cleanup timeout on unmount
    useEffect(() => {
        return () => {
            if (blurTimeoutRef.current) {
                clearTimeout(blurTimeoutRef.current);
            }
        };
    }, []);

    return (
        <div className="relative">
            <input
                ref={inputRef}
                type="text"
                value={value}
                onChange={handleInputChange}
                onFocus={handleFocus}
                onBlur={handleBlur}
                onKeyDown={handleKeyDown}
                className={className}
                placeholder={placeholder}
                disabled={disabled}
                inputMode="numeric"
                autoComplete="off"
            />

            <SuggestionDropdown
                suggestions={suggestions}
                onSelect={handleSuggestionSelect}
                isOpen={isOpen}
                inputValue={value}
                highlightedIndex={highlightedIndex}
            />
        </div>
    );
}
