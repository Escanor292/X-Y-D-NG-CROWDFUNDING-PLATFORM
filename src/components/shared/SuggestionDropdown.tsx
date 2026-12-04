"use client";

import { AmountSuggestion } from "@/lib/suggestions/types";

interface SuggestionDropdownProps {
    suggestions: AmountSuggestion[];
    onSelect: (amount: number) => void;
    isOpen: boolean;
    inputValue?: string;
    highlightedIndex?: number;
}

export default function SuggestionDropdown({
    suggestions,
    onSelect,
    isOpen,
    highlightedIndex = -1,
}: SuggestionDropdownProps) {
    if (!isOpen || suggestions.length === 0) {
        return null;
    }

    return (
        <div
            className="absolute left-0 right-0 top-full z-30 mt-1 min-w-[220px] overflow-hidden rounded-xl border border-pgreen/20 bg-white shadow-lg"
            role="listbox"
            aria-label={`${suggestions.length} gợi ý số tiền`}
        >
            <div className="py-1">
                {suggestions.map((suggestion, index) => {
                    const isHighlighted = index === highlightedIndex;
                    return (
                        <button
                            key={suggestion.value}
                            type="button"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => onSelect(suggestion.value)}
                            className={`w-full px-4 py-2.5 text-left transition-colors duration-150 ${isHighlighted
                                ? "bg-pgreen/10"
                                : "hover:bg-cream"
                                }`}
                            role="option"
                            aria-selected={isHighlighted}
                        >
                            <div className="flex items-baseline justify-between gap-2">
                                <span className={`text-base font-semibold ${isHighlighted ? "text-pgreen" : "text-dblue"}`}>
                                    {suggestion.label}
                                </span>
                                <span className="text-xs font-medium text-pgreen/80">{suggestion.description}</span>
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}