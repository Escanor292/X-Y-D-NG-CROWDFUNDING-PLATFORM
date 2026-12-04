# AmountInputWithSuggestions Component

## Overview

The `AmountInputWithSuggestions` component is a wrapper component that combines an amount input field with a dynamic suggestion dropdown. It provides real-time autocomplete suggestions when users type donation amounts using intelligent multiplier logic.

## Features

✅ **Implemented in Task 4.2:**
- ✓ State management for suggestions, isOpen, and highlightedIndex
- ✓ Input field with value, onChange, onFocus, onBlur props
- ✓ SuggestionCalculator instantiation
- ✓ Suggestion calculation when input changes (non-empty)
- ✓ Show dropdown when input has focus and suggestions exist
- ✓ Hide dropdown when empty or loses focus (200ms delay)
- ✓ Vietnamese locale formatting (de-DE) for display values
- ✓ Input parsing to extract numeric values
- ✓ onChange callback with both numeric and display values
- ✓ Suggestion selection handler (click)

🚧 **To be implemented:**
- ⏳ Task 4.3: Keyboard navigation (ArrowUp, ArrowDown, Enter, Escape)
- ⏳ Task 4.4: Complete suggestion selection handler refinements

## Props

```typescript
interface AmountInputWithSuggestionsProps {
    value: string;                    // Display value (formatted: "100.000")
    onChange: (numericValue: number, displayValue: string) => void;
    onFocus?: () => void;            // Optional focus callback
    onBlur?: () => void;             // Optional blur callback
    className?: string;              // CSS classes for input
    placeholder?: string;            // Input placeholder text
    disabled?: boolean;              // Disable input field
}
```

## Usage Example

```tsx
import AmountInputWithSuggestions from "@/components/shared/AmountInputWithSuggestions";

function MyForm() {
    const [amount, setAmount] = useState(100000);
    const [displayAmount, setDisplayAmount] = useState("100.000");

    const handleAmountChange = (numericValue: number, displayValue: string) => {
        setAmount(numericValue);
        setDisplayAmount(displayValue);
    };

    return (
        <AmountInputWithSuggestions
            value={displayAmount}
            onChange={handleAmountChange}
            className="w-full border rounded-xl px-4 py-2.5"
            placeholder="Nhập số tiền"
        />
    );
}
```

## Behavior

### Input Parsing
- Extracts only numeric digits (0-9) from user input
- Ignores all non-numeric characters
- Returns null for empty, whitespace-only, or zero values
- Never returns NaN or negative numbers

### Display Formatting
- Uses Vietnamese locale (de-DE) for thousands separator
- Example: 100000 → "100.000"
- Example: 1000000 → "1.000.000"

### Suggestion Calculation
- Calculates suggestions using SuggestionCalculator
- Applies base multipliers: [1x, 2x, 5x, 10x]
- Detects appropriate unit scale (k, M, B)
- Maximum 6 suggestions per calculation
- Filters suggestions to range: 50,000 - 1,000,000,000 VNĐ

### Dropdown Visibility
- Shows when:
  - Input is focused
  - Input is non-empty
  - At least one suggestion exists
- Hides when:
  - Input is empty
  - Input loses focus (200ms delay)
  - Suggestion is selected

### Suggestion Selection
- Click a suggestion to apply it
- Formats selected amount using Vietnamese locale
- Closes dropdown immediately
- Returns focus to input field

## State Management

```typescript
const [suggestions, setSuggestions] = useState<AmountSuggestion[]>([]);
const [isOpen, setIsOpen] = useState(false);
const [highlightedIndex, setHighlightedIndex] = useState(-1);
const [isFocused, setIsFocused] = useState(false);
```

## Dependencies

- `SuggestionDropdown`: Renders the suggestion list
- `SuggestionCalculator`: Calculates dynamic suggestions
- `AmountSuggestion` type: Suggestion data structure

## Testing

Run tests:
```bash
npm test -- AmountInputWithSuggestions.test.tsx --runInBand
```

Test coverage:
- ✓ Renders input field with provided value
- ✓ Calls onChange with numeric and display values
- ✓ Strips non-numeric characters
- ✓ Returns zero for empty input
- ✓ Formats large numbers with thousands separator
- ✓ Disables input when disabled prop is true
- ✓ Applies custom className
- ✓ Calls onFocus callback
- ✓ Calls onBlur callback with delay
- ✓ Shows suggestions dropdown when typing

## Requirements Validated

This component validates the following requirements:
- **1.1**: Display suggestion dropdown on input
- **1.2**: Hide dropdown when input is empty
- **1.3**: Hide dropdown on blur with 200ms delay
- **1.4**: Hide dropdown when preset button clicked
- **2.1**: Calculate suggestions using multiplier logic
- **2.5**: Ensure suggestions within valid bounds
- **6.1**: Extract only numeric digits from input
- **6.2**: Ignore non-numeric characters
- **9.1**: Implement state management
- **9.2**: Use React hooks
- **9.3**: Calculate suggestions on input change
- **9.4**: Memoize calculator instance

## Future Enhancements (Upcoming Tasks)

### Task 4.3: Keyboard Navigation
- ArrowDown: highlight next suggestion
- ArrowUp: highlight previous suggestion
- Enter: select highlighted suggestion
- Escape: close dropdown
- Prevent default browser behavior

### Task 4.4: Selection Handler Refinements
- Additional validation
- Error handling
- Edge case handling

## Integration with PledgeFormContent

To integrate this component into `PledgeFormContent`:

```tsx
import AmountInputWithSuggestions from "@/components/shared/AmountInputWithSuggestions";

// Replace existing input with:
<AmountInputWithSuggestions
    value={displayCustomAmount}
    onChange={handleAmountChange}
    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm"
    placeholder="Nhập số tiền"
/>
```

## Notes

- The component uses a 200ms delay on blur to allow click events on suggestions to fire before the dropdown closes
- The component cleans up the blur timeout on unmount to prevent memory leaks
- The SuggestionCalculator is memoized to prevent unnecessary re-instantiation
- The component maintains backward compatibility with existing form behavior
