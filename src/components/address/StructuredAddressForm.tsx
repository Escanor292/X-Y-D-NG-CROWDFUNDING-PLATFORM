"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MapPin, Search, Loader2 } from "lucide-react";
import { foldAddress, listProvinces, listWards, matchAdminUnitsFromText } from "@/lib/vn-address";

type Value = { line: string; touched: boolean };

type GoongPrediction = {
  placeId: string;
  description: string;
  mainText: string;
  secondaryText: string;
  province?: string;
  commune?: string;
  district?: string;
};

let cachedHasGeocoding: boolean | null = null;

function Picker({
  label,
  placeholder,
  options,
  value,
  disabled,
  onChange,
}: {
  label: string;
  placeholder: string;
  options: string[];
  value: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}) {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => { setQuery(value); }, [value]);
  useEffect(() => {
    function close(event: MouseEvent) {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const shown = useMemo(() => {
    const needle = foldAddress(query.trim());
    const matched = needle ? options.filter((option) => foldAddress(option).includes(needle)) : options;
    return matched.slice(0, 50);
  }, [options, query]);

  return (
    <div ref={box} className="relative">
      <label className="mb-1.5 block text-sm font-semibold text-gray-700">{label}</label>
      <input
        value={query}
        disabled={disabled}
        placeholder={placeholder}
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
          if (value && event.target.value !== value) onChange("");
        }}
        className="h-11 w-full rounded-xl border border-gray-200 bg-white px-4 text-sm outline-none focus:border-pgreen disabled:bg-gray-50"
      />
      {open && !disabled && (
        <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-gray-200 bg-white py-1 shadow-lg">
          {shown.length === 0 ? <li className="px-4 py-2 text-sm text-gray-400">Không tìm thấy kết quả</li> : shown.map((option) => (
            <li key={option}>
              <button
                type="button"
                className="w-full px-4 py-2 text-left text-sm hover:bg-[#F5FFF0]"
                onClick={() => {
                  onChange(option);
                  setQuery(option);
                  setOpen(false);
                }}
              >
                {option}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function StructuredAddressForm({ onValue, disabled }: { onValue: (value: Value) => void; disabled?: boolean }) {
  const [province, setProvince] = useState("");
  const [ward, setWard] = useState("");
  const [street, setStreet] = useState("");
  const [hasGeocoding, setHasGeocoding] = useState<boolean>(cachedHasGeocoding ?? false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [predictions, setPredictions] = useState<GoongPrediction[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  const provinces = useMemo(() => listProvinces(), []);
  const wards = useMemo(() => listWards(province), [province]);
  const cleanStreet = street.normalize("NFC").trim().replace(/[ \t]+/g, " ");
  const ready = Boolean(province && ward && [...cleanStreet].length >= 3);
  const line = ready ? `${cleanStreet}, ${ward}, ${province}` : "";
  const touched = Boolean(province || ward || street.trim());
  const onValueRef = useRef(onValue);
  onValueRef.current = onValue;

  useEffect(() => {
    onValueRef.current({ line, touched });
  }, [line, touched]);

  useEffect(() => {
    if (cachedHasGeocoding !== null) return;
    let active = true;
    fetch("/api/maps/config")
      .then((res) => (res.ok ? res.json() : null))
      .then((cfg: { hasGeocoding?: boolean } | null) => {
        const enabled = Boolean(cfg?.hasGeocoding);
        cachedHasGeocoding = enabled;
        if (active) setHasGeocoding(enabled);
      })
      .catch(() => {
        cachedHasGeocoding = false;
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function close(event: MouseEvent) {
      if (!searchBoxRef.current?.contains(event.target as Node)) setSearchOpen(false);
    }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  useEffect(() => {
    if (!hasGeocoding || disabled) return;
    const trimmed = searchQuery.trim();
    if (trimmed.length < 3) {
      setPredictions([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/maps/autocomplete?input=${encodeURIComponent(trimmed)}`);
        if (!res.ok) return;
        const data = (await res.json()) as { predictions?: GoongPrediction[] };
        setPredictions(data.predictions || []);
        setSearchOpen(true);
      } catch {
        // Ignore transient network errors
      } finally {
        setSearching(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, hasGeocoding, disabled]);

  const handleSelectPrediction = (item: GoongPrediction) => {
    const matched = matchAdminUnitsFromText(
      item.description,
      { province: item.province, commune: item.commune, district: item.district },
      item.mainText
    );
    if (matched.province) setProvince(matched.province);
    if (matched.ward) setWard(matched.ward);
    else if (matched.province && matched.province !== province) setWard("");
    if (matched.street) setStreet(matched.street);
    setSearchQuery(item.description);
    setSearchOpen(false);
  };

  return (
    <div className="space-y-3">
      {hasGeocoding && (
        <div ref={searchBoxRef} className="relative">
          <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
            <MapPin className="h-3.5 w-3.5" />
            Tìm nhanh địa chỉ (Goong Maps)
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={searchQuery}
              disabled={disabled}
              placeholder="Gõ tên đường, phường hoặc toà nhà để tự điền..."
              onFocus={() => predictions.length > 0 && setSearchOpen(true)}
              onChange={(event) => setSearchQuery(event.target.value)}
              className="h-11 w-full rounded-xl border border-emerald-200 bg-emerald-50/30 pl-10 pr-9 text-sm outline-none focus:border-pgreen disabled:bg-gray-50"
            />
            {searching && (
              <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-emerald-600" />
            )}
          </div>
          {searchOpen && predictions.length > 0 && !disabled && (
            <ul className="absolute z-30 mt-1 max-h-60 w-full overflow-auto rounded-xl border border-gray-200 bg-white py-1 shadow-lg">
              {predictions.map((item) => (
                <li key={item.placeId}>
                  <button
                    type="button"
                    onClick={() => handleSelectPrediction(item)}
                    className="flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left hover:bg-[#F5FFF0]"
                  >
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-800">{item.mainText}</p>
                      {item.secondaryText && (
                        <p className="truncate text-xs text-gray-500">{item.secondaryText}</p>
                      )}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <Picker
        label="Tỉnh/Thành phố"
        placeholder="Chọn tỉnh hoặc thành phố"
        options={provinces}
        value={province}
        disabled={disabled}
        onChange={(next) => {
          setProvince(next);
          setWard("");
        }}
      />
      <Picker
        label="Phường/Xã"
        placeholder={province ? "Chọn phường hoặc xã" : "Chọn tỉnh trước"}
        options={wards}
        value={ward}
        disabled={disabled || !province}
        onChange={setWard}
      />
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-gray-700">Địa chỉ đường</label>
        <input
          value={street}
          disabled={disabled}
          placeholder="Ví dụ: 12 Nguyễn Huệ"
          onChange={(event) => setStreet(event.target.value)}
          className="h-11 w-full rounded-xl border border-gray-200 px-4 text-sm outline-none focus:border-pgreen disabled:bg-gray-50"
        />
      </div>
      <p className="text-xs text-gray-500">Địa chỉ theo đơn vị hành chính hiện hành: số nhà và tên đường, phường/xã, tỉnh/thành phố. Cấp quận/huyện không còn áp dụng.</p>
    </div>
  );
}
