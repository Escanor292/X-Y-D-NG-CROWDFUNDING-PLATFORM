"use client";

import { Search, X } from "lucide-react";
import { useState, useEffect } from "react";
import { useI18n } from "@/i18n";

interface CampaignSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
}

export function CampaignLookupForm({ category, query }: { category?: string; query?: string }) {
  const { t } = useI18n();
  return (
    <form action="/campaigns" className="relative group">
      {category ? <input type="hidden" name="category" value={category} /> : null}
      <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-pgreen transition" size={24} />
      <input
        type="search"
        name="q"
        defaultValue={query || ""}
        placeholder={t("catalog.searchCampaign")}
        className="w-full h-16 pl-16 pr-8 glass border border-white/70 rounded-2xl focus:ring-2 focus:ring-pgreen focus:border-transparent font-medium text-gray-900 placeholder:text-gray-400 transition-all shadow-soft"
        aria-label={t("catalog.searchCampaign")}
      />
    </form>
  );
}

export function CampaignSearchBar({ value, onChange, onClear }: CampaignSearchBarProps) {
  const { t } = useI18n();
  const [localValue, setLocalValue] = useState(value);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onChange(localValue.trim());
  };

  const handleClear = () => {
    setLocalValue("");
    onClear();
  };

  return (
    <form onSubmit={handleSubmit} className="relative w-full">
      <div className="relative">
        <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-pgreen transition" size={24} />
        <input
          type="text"
          value={localValue}
          onChange={(e) => setLocalValue(e.target.value)}
          placeholder={t("catalog.searchCode")}
          className="w-full h-16 pl-16 pr-16 text-lg rounded-2xl border-2 border-pgreen/20 focus:border-pgreen focus:ring-2 focus:ring-pgreen/20 focus:outline-none transition-all font-medium text-gray-900 placeholder:text-gray-400"
        />
        {localValue && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-400 hover:text-pgreen transition-colors"
          >
            <X size={24} />
          </button>
        )}
      </div>
    </form>
  );
}
