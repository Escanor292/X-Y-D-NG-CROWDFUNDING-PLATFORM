"use client";

import { useCallback, useEffect, useState } from "react";
import { Banknote, Loader2, Plus, Star, Trash2 } from "lucide-react";
import { BANKS } from "@/lib/banks";
import { WALLETS } from "@/lib/wallets";
import type { SavedAccount } from "@/components/payment/SavedAccountSelect";

type Kind = "BANK" | "WALLET";

/**
 * The address book of bank accounts used for refunds and withdrawals.
 * A user can add many accounts, pick the default one, or remove one.
 */
export default function SavedAccountsManager() {
  const [accounts, setAccounts] = useState<SavedAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  const [kind, setKind] = useState<Kind>("BANK");
  const [bankPick, setBankPick] = useState("");
  const [otherBank, setOtherBank] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [makeDefault, setMakeDefault] = useState(false);
  const [adding, setAdding] = useState(false);
  const [bankConsent, setBankConsent] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch("/api/payment/saved-accounts").catch(() => null);
    const data = response && response.ok ? await response.json().catch(() => ({})) : {};
    setAccounts(Array.isArray(data.accounts) ? data.accounts : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function run(id: string, request: () => Promise<Response>) {
    setBusyId(id);
    setError("");
    try {
      const response = await request();
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Could not update the account.");
        return;
      }
      setAccounts(Array.isArray(data.accounts) ? data.accounts : []);
    } catch {
      setError("Could not update the account.");
    } finally {
      setBusyId("");
    }
  }

  const markDefault = (id: string) =>
    run(id, () =>
      fetch("/api/payment/saved-accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "default", id }),
      }),
    );

  const remove = (id: string) =>
    run(id, () =>
      fetch(`/api/payment/saved-accounts?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      }),
    );

  /** One save per account: the same bank and number is updated, a new pair becomes a new row. */
  async function add() {
    if (!bankConsent) {
      setError("Vui lòng tích đồng ý lưu trữ tài khoản ngân hàng/ví điện tử cho mục đích hoàn tiền và giải ngân.");
      return;
    }
    setError("");
    setAdding(true);
    void fetch("/api/me/consents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ purpose: "BANK_ACCOUNT_SAVE", granted: true }),
    }).catch(() => undefined);
    try {
      const response = await fetch("/api/payment/saved-accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bankName: bankPick === "other" ? otherBank.trim() : bankPick,
          accountNumber,
          accountHolder,
          isDefault: makeDefault || accounts.length === 0,
          kind,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.error || "Could not save the account.");
        return;
      }
      setAccounts(Array.isArray(data.accounts) ? data.accounts : []);
      setBankPick("");
      setOtherBank("");
      setAccountNumber("");
      setAccountHolder("");
      setMakeDefault(false);
    } catch {
      setError("Could not save the account.");
    } finally {
      setAdding(false);
    }
  }

  const ready =
    (bankPick === "other" ? otherBank.trim().length >= 2 : bankPick.length >= 2) &&
    accountNumber.replace(/[^0-9]/g, "").length >= 6 &&
    accountHolder.trim().length >= 2;

  return (
    <section className="mt-8 rounded-3xl border border-pgreen/10 bg-white/80 p-8 shadow-soft backdrop-blur">
      <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-pgreen/10 px-4 py-2 text-sm font-bold text-pgreen">
        <Banknote className="h-4 w-4" /> Saved bank accounts
      </div>
      <h2 className="font-display text-2xl font-black text-dblue">Accounts for refunds and withdrawals</h2>
      <p className="mt-2 max-w-2xl text-sm text-gray-600">
        Keep as many accounts as you need. Each saved account fills the refund and withdrawal forms
        for you. The money still moves by bank transfer only.
      </p>

      {loading ? (
        <p className="mt-5 flex items-center gap-2 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </p>
      ) : accounts.length === 0 ? (
        <p className="mt-5 rounded-xl bg-slate-50 px-4 py-3 text-sm text-gray-600">
          No saved account yet. Add the first one below.
        </p>
      ) : (
        <ul className="mt-5 space-y-3">
          {accounts.map((account) => (
            <li
              key={account.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
            >
              <div>
                <p className="text-sm font-bold text-slate-800">
                  {account.bankName} · {account.accountNumber}
                  {account.kind === "WALLET" && (
                    <span className="ml-2 rounded-full bg-sky-50 px-2 py-0.5 text-[0.6875rem] font-bold text-sky-700">
                      Wallet
                    </span>
                  )}
                  {account.isDefault && (
                    <span className="ml-2 rounded-full bg-emerald-50 px-2 py-0.5 text-[0.6875rem] font-bold text-emerald-700">
                      Default
                    </span>
                  )}
                </p>
                <p className="text-xs text-slate-500">{account.accountHolder}</p>
              </div>
              <div className="flex items-center gap-2">
                {!account.isDefault && (
                  <button
                    type="button"
                    onClick={() => markDefault(account.id)}
                    disabled={busyId === account.id}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:border-emerald-400 hover:text-emerald-700 disabled:opacity-50"
                  >
                    <Star className="h-3.5 w-3.5" /> Make default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => remove(account.id)}
                  disabled={busyId === account.id}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Add an account</p>
        <div className="mt-3 mb-3 inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-bold">
          {(
            [
              ["BANK", "Bank account"],
              ["WALLET", "E-wallet"],
            ] as const
          ).map(([value, text]) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setKind(value);
                setBankPick("");
                setOtherBank("");
              }}
              className={`rounded-lg px-3 py-1.5 ${
                kind === value ? "bg-pgreen text-white" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {text}
            </button>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[0.6875rem] font-bold uppercase tracking-wide text-slate-500">
              {kind === "WALLET" ? "Wallet" : "Bank"}
            </span>
            <select
              value={bankPick}
              onChange={(event) => setBankPick(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-400"
            >
              <option value="">{kind === "WALLET" ? "Choose a wallet" : "Choose a bank"}</option>
              {(kind === "WALLET" ? WALLETS : BANKS).map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name}
                </option>
              ))}
              <option value="other">{kind === "WALLET" ? "Other wallet" : "Other bank"}</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[0.6875rem] font-bold uppercase tracking-wide text-slate-500">
              {kind === "WALLET" ? "Wallet phone or ID" : "Account number"}
            </span>
            <input
              value={accountNumber}
              onChange={(event) => setAccountNumber(event.target.value)}
              inputMode="numeric"
              placeholder={kind === "WALLET" ? "0912345678" : "Digits only"}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-400"
            />
          </label>
          {bankPick === "other" && (
            <label className="block">
              <span className="mb-1 block text-[0.6875rem] font-bold uppercase tracking-wide text-slate-500">
                {kind === "WALLET" ? "Wallet name" : "Bank name"}
              </span>
              <input
                value={otherBank}
                onChange={(event) => setOtherBank(event.target.value)}
                placeholder={kind === "WALLET" ? "For example Cake" : "For example Nam A Bank"}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-400"
              />
            </label>
          )}
          <label className="block">
            <span className="mb-1 block text-[0.6875rem] font-bold uppercase tracking-wide text-slate-500">
              Account holder
            </span>
            <input
              value={accountHolder}
              onChange={(event) => setAccountHolder(event.target.value)}
              placeholder="NGUYEN VAN A"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm uppercase outline-none focus:border-emerald-400"
            />
          </label>
        </div>
        <label className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-2.5 text-xs text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={bankConsent}
            onChange={(event) => setBankConsent(event.target.checked)}
            className="mt-0.5 h-3.5 w-3.5 accent-emerald-600"
          />
          <span>
            Tôi đồng ý lưu số tài khoản/ví (được mã hóa AES-256-GCM) chỉ để nhận hoàn tiền hoặc giải ngân theo Luật 91/2025/QH15 và có thể xóa bất kỳ lúc nào.
          </span>
        </label>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={makeDefault || accounts.length === 0}
              disabled={accounts.length === 0}
              onChange={(event) => setMakeDefault(event.target.checked)}
              className="h-3.5 w-3.5 accent-emerald-600"
            />
            Use this account by default
          </label>
          <button
            type="button"
            onClick={add}
            disabled={!ready || adding || !bankConsent}
            className="inline-flex items-center gap-1 rounded-xl bg-pgreen px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Save
            account
          </button>
        </div>
        <p className="mt-2 text-[0.6875rem] text-slate-500">
          Use at least 6 digits for the number, and a holder name with letters only. A wallet has
          no automatic payment rail: the finance team transfers to it by hand.
        </p>
      </div>

      {error && <p className="mt-3 text-sm font-bold text-rose-600">{error}</p>}
    </section>
  );
}
