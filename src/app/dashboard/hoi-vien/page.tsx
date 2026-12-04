"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatVND } from "@/lib/utils";
import { intervalUnit, normalizeInterval } from "@/lib/membership-interval";
import { renewWindowOpen } from "@/lib/membership-state";
import SimulatedPaySteps from "@/components/payment/SimulatedPaySteps";

type Membership = {
  id: string;
  creatorId: string;
  tierId: string;
  creatorName: string;
  tierTitle: string;
  amount: number;
  interval: string;
  status: string;
  currentPeriodEnd: string | null;
  graceUntil: string | null;
  holdUntil: string | null;
  remind: boolean;
  pendingKind: string | null;
  pendingTierTitle: string | null;
  customPerks: string | null;
};

type Transfer = {
  amount: number;
  transferContent: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  confirmationUrl: string;
  holdUntil?: string | null;
  simulated?: boolean;
  qrUrl?: string;
  pledgeId?: string;
};

function formatLeft(until: string, now: number) {
  const ms = new Date(until).getTime() - now;
  if (ms <= 0) return "ended";
  const total = Math.floor(ms / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return `${hours} hr ${String(minutes).padStart(2, "0")} min ${String(seconds).padStart(2, "0")} sec`;
}

function statusLabel(row: Membership) {
  if (row.status === "PENDING_PAYMENT") return "Awaiting payment · no access yet";
  if (row.status === "GRACE") return "Access ended · spot still held";
  if (row.status === "ENDED") return "Ended";
  if (row.status === "EXPIRED") return "Slot hold expired";
  if (row.status === "ACTIVE") return row.remind ? "Has access · renewal reminders on" : "Has access · reminders off";
  return row.status;
}

export default function MyMembershipsPage() {
  const [rows, setRows] = useState<Membership[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [transfer, setTransfer] = useState<Transfer | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  async function load() {
    const response = await fetch("/api/memberships");
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Could not load membership plan");
      setLoading(false);
      return;
    }
    setRows(data.memberships || []);
    setError(null);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  async function toggle(row: Membership) {
    setError(null);
    setNotice(null);
    setBusyId(row.id);
    try {
      const response = await fetch("/api/memberships", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ creatorId: row.creatorId, resume: !row.remind }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not update");
      setNotice(data.message);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update");
    } finally {
      setBusyId(null);
    }
  }

  async function renew(row: Membership) {
    setError(null);
    setNotice(null);
    setBusyId(row.id);
    try {
      const response = await fetch("/api/memberships", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tierId: row.tierId, intent: "renew" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create renewal order");
      setNotice(data.message || "Renewal order created. The new term starts when the current one ends.");
      setTransfer(data.transferContent ? data : null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create renewal order");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="min-h-screen bg-cream px-6 pb-20 pt-28">
      <div className="mx-auto max-w-3xl">
        <Link href="/dashboard" className="text-sm font-bold text-pgreen">Back to profile</Link>
        <h1 className="mt-3 font-display text-4xl font-black text-dblue md:text-5xl">Memberships</h1>
        <p className="mt-3 text-gray-600">Renewal reminders do not charge you. The Renew button opens 14 days before the term ends. The new term follows the old end date, so renewing early does not cost you days.</p>

        {loading && <p className="mt-8 text-sm text-gray-500">Loading...</p>}
        {!loading && rows.length === 0 && (
          <p className="mt-8 rounded-3xl bg-white p-6 text-sm text-gray-600">You don't have any membership plans yet.</p>
        )}

        <div className="mt-6 space-y-3">
          {rows.map((row) => {
            const canRenew = row.status === "GRACE" || (row.status === "ACTIVE" && renewWindowOpen(row.currentPeriodEnd));
            return (
              <article key={row.id} className="rounded-3xl bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-dblue">{row.tierTitle}</h2>
                    <p className="text-sm text-gray-600">{row.creatorName}</p>
                    <p className="mt-1 font-bold text-pgreen">
                      {formatVND(row.amount)} / {intervalUnit(normalizeInterval(row.interval))}
                    </p>
                    <p className="mt-1 text-sm text-dblue">
                      {statusLabel(row)}
                      {row.currentPeriodEnd ? ` · ends ${new Date(row.currentPeriodEnd).toLocaleDateString("vi-VN")}` : ""}
                    </p>
                    {row.customPerks && <p className="mt-1 text-sm text-gray-600">{row.customPerks}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/profile/${row.creatorId}`} className="rounded-2xl border border-dblue/20 px-4 py-2 text-sm font-bold text-dblue">
                      View profile
                    </Link>
                    {canRenew && (
                      <button
                        type="button"
                        onClick={() => renew(row)}
                        disabled={busyId === row.id}
                        className="rounded-2xl bg-gradient-to-r from-pgreen to-fgreen px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
                      >
                        {busyId === row.id ? "Creating order..." : "Renew"}
                      </button>
                    )}
                    {(row.status === "ACTIVE" || row.status === "GRACE") && (
                      <button
                        type="button"
                        onClick={() => toggle(row)}
                        disabled={busyId === row.id}
                        className={`rounded-2xl px-4 py-2 text-sm font-bold text-white disabled:opacity-60 ${row.remind ? "bg-dblue" : "bg-pgreen"}`}
                      >
                        {busyId === row.id ? "Saving..." : row.remind ? "Turn off renewal reminders" : "Turn on renewal reminders"}
                      </button>
                    )}
                  </div>
                </div>
                {row.status === "GRACE" && (
                  <p className="mt-3 text-sm text-dblue">Access has ended. Your spot is held until {row.graceUntil ? new Date(row.graceUntil).toLocaleDateString("vi-VN") : "grace period ended"}. Renew to open it again.</p>
                )}
                {row.status === "PENDING_PAYMENT" && row.holdUntil && (
                  <p className="mt-3 text-sm text-dblue">Your spot is on hold, {formatLeft(row.holdUntil, now)} left. Access opens when the payment arrives.</p>
                )}
                {row.pendingKind === "DOWNGRADE" && row.pendingTierTitle && (
                  <p className="mt-3 text-sm text-dblue">Next term moves to {row.pendingTierTitle}. This term is not refunded.</p>
                )}
                {row.pendingKind === "UPGRADE" && (
                  <p className="mt-3 text-sm text-dblue">
                    Waiting for payment to upgrade{row.pendingTierTitle ? ` to ${row.pendingTierTitle}` : ""}.
                    {row.holdUntil ? ` The new plan's spot is held for ${formatLeft(row.holdUntil, now)}.` : ""}
                    {" "}If it expires, you stay on the current plan.
                  </p>
                )}
                {row.pendingKind === "RENEW" && row.holdUntil && (
                  <p className="mt-3 text-sm text-dblue">Waiting for the renewal payment, {formatLeft(row.holdUntil, now)} left. The new term starts the day the old one ends.</p>
                )}
              </article>
            );
          })}
        </div>

        {transfer && (
          <div className="mt-5 rounded-3xl border border-pgreen/20 bg-white p-5">
            <h3 className="font-display text-xl font-bold text-dblue">Transfer to open a new term</h3>
            <p className="mt-2 text-sm text-gray-600">
              Nothing has been charged yet. The spot is held for 48 hours.
              {transfer.holdUntil ? ` ${formatLeft(transfer.holdUntil, now)} left.` : ""}
            </p>
            <dl className="mt-4 grid gap-2 text-sm text-dblue">
              <div className="flex justify-between gap-3"><dt>Bank</dt><dd className="font-bold">{transfer.bankName}</dd></div>
              <div className="flex justify-between gap-3"><dt>Account number</dt><dd className="font-bold">{transfer.accountNumber}</dd></div>
              <div className="flex justify-between gap-3"><dt>Account holder</dt><dd className="font-bold">{transfer.accountHolder}</dd></div>
              <div className="flex justify-between gap-3"><dt>Amount</dt><dd className="font-bold">{formatVND(transfer.amount)}</dd></div>
              <div className="flex justify-between gap-3"><dt>Content</dt><dd className="break-all text-right font-bold">{transfer.transferContent}</dd></div>
            </dl>
            <Link href={transfer.confirmationUrl} className="mt-4 inline-flex text-sm font-bold text-pgreen">View confirmation page</Link>
            {transfer.simulated && transfer.pledgeId ? (
              <div className="mt-4">
                <SimulatedPaySteps
                  pledgeId={transfer.pledgeId}
                  qrUrl={transfer.qrUrl}
                  onDone={() => {
                    setTransfer(null);
                    setNotice("Simulation opened a new term.");
                    void load();
                  }}
                />
              </div>
            ) : null}
          </div>
        )}

        {notice && <p className="mt-4 text-sm font-medium text-dblue">{notice}</p>}
        {error && <p className="mt-4 text-sm font-medium text-red-600">{error}</p>}
      </div>
    </main>
  );
}
