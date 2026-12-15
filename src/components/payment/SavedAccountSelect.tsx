"use client";

import { useEffect, useState } from "react";
import { BookUser } from "lucide-react";

export type SavedAccount = {
  id: string;
  label: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  isDefault: boolean;
  kind?: "BANK" | "WALLET";
};

/** Save the account the user just typed, so the next refund needs one click. */
export async function rememberAccount(input: {
  label?: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  isDefault?: boolean;
  kind?: "BANK" | "WALLET";
}) {
  const response = await fetch("/api/payment/saved-accounts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!response.ok) throw new Error("Could not save the account.");
}

/**
 * List of accounts the user saved before. It hides itself when there is nothing to pick,
 * so a first-time user sees the plain form.
 */
export default function SavedAccountSelect({
  onPick,
  onChange,
  exclude = "",
}: {
  onPick: (account: SavedAccount) => void;
  onChange?: (accounts: SavedAccount[]) => void;
  /** Drop a duplicate row, e.g. the account already stored on the order. */
  exclude?: string;
}) {
  const [accounts, setAccounts] = useState<SavedAccount[]>([]);

  useEffect(() => {
    let live = true;
    fetch("/api/payment/saved-accounts")
      .then((response) => (response.ok ? response.json() : { accounts: [] }))
      .then((data: { accounts?: SavedAccount[] }) => {
        if (!live) return;
        const list = Array.isArray(data.accounts) ? data.accounts : [];
        setAccounts(list);
        onChange?.(list);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
    // The picker loads once per mount; the parent must not re-create it on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rows = accounts.filter(
    (account) => !exclude || account.accountNumber !== exclude,
  );
  if (rows.length === 0) return null;

  return (
    <label className="block">
      <span className="mb-1 flex items-center gap-1 text-[0.6875rem] font-bold uppercase tracking-wide text-slate-500">
        <BookUser className="h-3.5 w-3.5" /> Saved account
      </span>
      <select
        defaultValue=""
        onChange={(event) => {
          const picked = rows.find((row) => row.id === event.target.value);
          if (picked) onPick(picked);
        }}
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-400"
      >
        <option value="">Type the details below</option>
        {rows.map((row) => (
          <option key={row.id} value={row.id}>
            {row.label} — {row.accountHolder}
            {row.kind === "WALLET" ? " (wallet)" : ""}
            {row.isDefault ? " (default)" : ""}
          </option>
        ))}
      </select>
    </label>
  );
}
