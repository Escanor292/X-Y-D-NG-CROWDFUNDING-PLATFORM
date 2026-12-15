"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { MAX_SAVED_ADDRESSES, type SavedAddress } from "@/lib/profile-addresses";
import StructuredAddressForm from "@/components/address/StructuredAddressForm";

type AddressBookProps = {
  mode: "manage" | "checkout";
  onSelect?: (line: string) => void;
};

export type AddressBookHandle = {
  commitForCheckout: () => Promise<{ ok: true; line: string } | { ok: false; error: string }>;
};

const AddressBook = forwardRef<AddressBookHandle, AddressBookProps>(function AddressBook({ mode, onSelect }, ref) {
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState("");
  const [touched, setTouched] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [makeDefault, setMakeDefault] = useState(false);
  const [isPublic, setIsPublic] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const lastError = useRef("");

  function choose(next: SavedAddress[], preferredId?: string) {
    const chosen = next.find((row) => row.id === preferredId) || next.find((row) => row.isDefault) || next[0];
    setSelectedId(chosen?.id || "");
    if (mode === "checkout") onSelect?.(chosen?.line || "");
  }

  useEffect(() => {
    let cancelled = false;
    fetch("/api/profile/addresses")
      .then(async (response) => {
        if (!response.ok) return;
        const data = await response.json();
        if (cancelled || !Array.isArray(data.addresses)) return;
        setAddresses(data.addresses);
        choose(data.addresses);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [mode]);

  async function send(url: string, method: string, body?: unknown) {
    setPending(true);
    setError("");
    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save the address");
      const next = Array.isArray(data.addresses) ? data.addresses as SavedAddress[] : [];
      setAddresses(next);
      return next;
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not save the address";
      lastError.current = message;
      setError(message);
      return null;
    } finally {
      setPending(false);
    }
  }

  async function addAddress() {
    if (!draft) {
      setError(touched ? "Select province/city and ward/commune, then enter the house number and street" : "Please enter an address");
      return;
    }
    const saved = await persistDraft(draft);
    if (!saved) return;
    setDraft("");
    setTouched(false);
    setFormKey((value) => value + 1);
    setMakeDefault(false);
    setIsPublic(false);
  }

  async function persistDraft(draft: string) {
    const next = await send("/api/profile/addresses", "POST", {
      line: draft,
      makeDefault: makeDefault || addresses.length === 0,
      isPublic: mode === "manage" ? isPublic : false,
    });
    if (!next) return null;
    choose(next, next.find((row) => row.line === draft.trim())?.id);
    return next;
  }

  useImperativeHandle(ref, () => ({
    async commitForCheckout() {
      if (touched && !draft) return { ok: false, error: "Select province/city and ward/commune, then enter the house number and street" };
      if (!draft) {
        const selected = addresses.find((row) => row.id === selectedId) || addresses.find((row) => row.isDefault) || addresses[0];
        return { ok: true, line: selected?.line || "" };
      }
      const existing = addresses.find((row) => row.line === draft);
      if (existing) {
        setSelectedId(existing.id);
        onSelect?.(existing.line);
        setDraft("");
        setTouched(false);
        setFormKey((value) => value + 1);
        return { ok: true, line: existing.line };
      }
      const next = await persistDraft(draft);
      if (!next) return { ok: false, error: lastError.current || "Could not save the address to the profile" };
      setDraft("");
      setTouched(false);
      setFormKey((value) => value + 1);
      setMakeDefault(false);
      setIsPublic(false);
      return { ok: true, line: draft };
    },
  }), [addresses, draft, touched, makeDefault, isPublic, mode, onSelect, selectedId]);

  const full = addresses.length >= MAX_SAVED_ADDRESSES;

  return (
    <div className="space-y-3">
      {addresses.map((address) => (
        <div key={address.id} className={`rounded-2xl border p-3 ${selectedId === address.id && mode === "checkout" ? "border-pgreen bg-pgreen/5" : "border-gray-200"}`}>
          {mode === "checkout" ? (
            <label className="flex cursor-pointer gap-3">
              <input
                type="radio"
                name="shipping-address"
                className="mt-1"
                checked={selectedId === address.id}
                onChange={() => {
                  setSelectedId(address.id);
                  onSelect?.(address.line);
                }}
              />
              <span className="min-w-0">
                <span className="block whitespace-pre-wrap text-sm text-gray-800">{address.line}</span>
                {address.isDefault && <span className="mt-1 inline-block text-xs font-semibold text-pgreen">Default for delivery</span>}
              </span>
            </label>
          ) : (
            <div>
              <p className="whitespace-pre-wrap text-sm text-gray-800">{address.line}</p>
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                {address.isDefault && <span className="rounded-full bg-pgreen/10 px-2 py-1 font-semibold text-pgreen">Default for delivery</span>}
                {address.isPublic && <span className="rounded-full bg-gray-100 px-2 py-1 font-semibold text-gray-600">Public</span>}
                {!address.isDefault && (
                  <button type="button" disabled={pending} onClick={async () => { const next = await send(`/api/profile/addresses/${address.id}`, "PATCH", { makeDefault: true }); if (next) choose(next, address.id); }} className="rounded-full border border-gray-200 px-2 py-1 font-semibold text-gray-700">Set as default</button>
                )}
                <button type="button" disabled={pending} onClick={async () => { const next = await send(`/api/profile/addresses/${address.id}`, "PATCH", { isPublic: !address.isPublic }); if (next) choose(next, address.id); }} className="rounded-full border border-gray-200 px-2 py-1 font-semibold text-gray-700">{address.isPublic ? "Hide from profile" : "Show on profile"}</button>
                <button type="button" disabled={pending} onClick={async () => { const next = await send(`/api/profile/addresses/${address.id}`, "DELETE"); if (next) choose(next); }} className="rounded-full border border-red-200 px-2 py-1 font-semibold text-red-600">Delete</button>
              </div>
            </div>
          )}
        </div>
      ))}

      {full ? (
        <p className="text-xs text-gray-500">You already have 5 addresses. Remove one on your profile before adding another.</p>
      ) : (
        <div className="space-y-2">
          <StructuredAddressForm key={formKey} onValue={(value) => { setDraft(value.line); setTouched(value.touched); }} />
          <label className="flex items-center gap-2 text-xs text-gray-600">
            <input type="checkbox" checked={makeDefault || addresses.length === 0} disabled={addresses.length === 0} onChange={(event) => setMakeDefault(event.target.checked)} />
            Use as the default shipping address
          </label>
          {mode === "manage" && (
            <div className="space-y-1">
              <label className="flex items-center gap-2 text-xs text-gray-600">
                <input type="checkbox" checked={isPublic} onChange={(event) => setIsPublic(event.target.checked)} />
                Hiển thị công khai địa chỉ này trên hồ sơ cá nhân
              </label>
              <p className="text-[0.6875rem] text-amber-700 pl-5">
                Cảnh báo quyền riêng tư: chỉ bật nếu đây là địa chỉ cửa hàng/trụ sở công khai, không bật với địa chỉ nhà riêng.
              </p>
            </div>
          )}
          <button type="button" disabled={pending || !draft} onClick={addAddress} className="rounded-full border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-800 disabled:opacity-50">
            Save to profile
          </button>
        </div>
      )}
      <p className="text-xs text-gray-400">{addresses.length}/{MAX_SAVED_ADDRESSES} addresses. One default address is used for delivery. A public address is shown on the profile.</p>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
});

export default AddressBook;
