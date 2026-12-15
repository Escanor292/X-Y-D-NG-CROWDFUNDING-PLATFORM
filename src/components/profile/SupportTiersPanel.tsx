"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatVND } from "@/lib/utils";
import { type BillingInterval, intervalUnit, normalizeInterval } from "@/lib/membership-interval";
import { benefitLabel } from "@/lib/membership-benefit-catalog";
import { MEMBERSHIP_GRACE_MS, proratedUpgradeAmount, renewWindowOpen } from "@/lib/membership-state";
import SimulatedPaySteps from "@/components/payment/SimulatedPaySteps";
import { TierRulesModal } from "@/components/membership/TierRulesModal";

type Tier = {
  id: string;
  title: string;
  description: string | null;
  amount: number;
  interval?: BillingInterval | string;
  benefits?: string[];
  seatLimit?: number | null;
  seatsTaken?: number;
  customPerks?: string | null;
};
type Member = { id: string; name: string; tierTitle: string; priority?: boolean };
type Thanks = { id: string; name: string };
type Poll = { id: string; question: string; options: Array<{ index: number; label: string; votes: number }>; myVote: number | null; canVote: boolean };
type Transfer = {
  amount: number;
  transferContent: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  transactionId: string;
  confirmationUrl: string;
  holdUntil?: string | null;
  message?: string;
  simulated?: boolean;
  qrUrl?: string;
  pledgeId?: string;
};
type MembershipView = {
  status: string;
  tierId?: string | null;
  currentPeriodStart?: string | null;
  currentPeriodEnd: string | null;
  graceUntil?: string | null;
  holdUntil?: string | null;
  canceling: boolean;
  fanCard?: boolean;
  tierTitle?: string | null;
  versionAmount?: number | null;
  pendingKind?: string | null;
  pendingTierId?: string | null;
  pendingTierTitle?: string | null;
};

function formatLeft(until: string, now: number) {
  const ms = new Date(until).getTime() - now;
  if (ms <= 0) return "ended";
  const total = Math.floor(ms / 1000);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  if (hours >= 48) return `${Math.floor(hours / 24)} days ${hours % 24} hours`;
  return `${hours} hours ${String(minutes).padStart(2, "0")} minutes ${String(seconds).padStart(2, "0")} seconds`;
}

export default function SupportTiersPanel({
  creatorId,
  creatorName,
  tiers,
  members,
  thanks = [],
  memberCount,
  isLoggedIn,
  isOwnProfile,
  canManage,
  membership,
}: {
  creatorId: string;
  creatorName: string;
  tiers: Tier[];
  members: Member[];
  thanks?: Thanks[];
  memberCount: number;
  isLoggedIn: boolean;
  isOwnProfile: boolean;
  canManage: boolean;
  membership: MembershipView | null;
}) {
  const router = useRouter();
  const [anonymous, setAnonymous] = useState(false);
  const [showCreator, setShowCreator] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [transfer, setTransfer] = useState<Transfer | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [mine, setMine] = useState<MembershipView | null>(membership);
  const [benefitMap, setBenefitMap] = useState<Record<string, string[]>>({});
  const [perkMap, setPerkMap] = useState<Record<string, string>>({});
  const [seatMap, setSeatMap] = useState<Record<string, { limit: number | null; taken: number }>>({});
  const [poll, setPoll] = useState<Poll | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => { setMine(membership); }, [membership]);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!creatorId) return;
    fetch(`/api/memberships/tiers?creatorId=${encodeURIComponent(creatorId)}`)
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (!data?.tiers) return;
        const next: Record<string, string[]> = {};
        const perks: Record<string, string> = {};
        const seats: Record<string, { limit: number | null; taken: number }> = {};
        for (const tier of data.tiers) {
          next[tier.id] = tier.benefits || [];
          if (tier.customPerks) perks[tier.id] = tier.customPerks;
          seats[tier.id] = { limit: tier.seatLimit ?? null, taken: tier.seatsTaken || 0 };
        }
        setBenefitMap(next);
        setPerkMap(perks);
        setSeatMap(seats);
      })
      .catch(() => undefined);
    fetch(`/api/memberships/polls?creatorId=${encodeURIComponent(creatorId)}`)
      .then((response) => response.ok ? response.json() : null)
      .then((data) => setPoll(data?.poll || null))
      .catch(() => undefined);
  }, [creatorId]);

  function upgradeDue(tierAmount: number) {
    if (!mine?.currentPeriodEnd || !mine.versionAmount) return 0;
    const end = new Date(mine.currentPeriodEnd);
    const start = mine.currentPeriodStart ? new Date(mine.currentPeriodStart) : new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);
    return proratedUpgradeAmount(mine.versionAmount, tierAmount, start, end);
  }

  function actionFor(tier: Tier, full: boolean) {
    const status = mine?.status;
    const mineAmount = mine?.versionAmount || 0;
    if (!status || status === "ENDED" || status === "EXPIRED") {
      return { intent: "join" as const, label: full ? "Sold out" : "Activate", disabled: full };
    }
    if (status === "PENDING_PAYMENT") {
      if (mine?.tierId === tier.id) return { intent: "join" as const, label: "View transfer", disabled: false };
      return null;
    }
    if (status === "GRACE") {
      if (mine?.tierId === tier.id) return { intent: "renew" as const, label: "Renew", disabled: false };
      return null;
    }
    if (status === "ACTIVE") {
      if (mine?.pendingKind === "UPGRADE" && mine.pendingTierId === tier.id) {
        return { intent: "upgrade" as const, label: "View upgrade request", disabled: false };
      }
      if (mine?.tierId === tier.id) {
        if (renewWindowOpen(mine.currentPeriodEnd)) return { intent: "renew" as const, label: "Renew", disabled: false };
        return { intent: "join" as const, label: "Your plan", disabled: true };
      }
      if (tier.amount > mineAmount) {
        const due = upgradeDue(tier.amount);
        return { intent: "upgrade" as const, label: due > 0 ? `Upgrade · ${formatVND(due)}` : "Upgrade plan", disabled: full };
      }
      if (tier.amount < mineAmount) return { intent: "downgrade" as const, label: "Downgrade next term", disabled: false };
    }
    return null;
  }

  async function submit(tierId: string, intent: "join" | "renew" | "upgrade" | "downgrade") {
    setError(null);
    setPendingId(tierId);
    try {
      const response = await fetch("/api/memberships", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tierId,
          intent,
          isAnonymous: anonymous,
          showNameToCreator: anonymous && showCreator,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create order");
      setNotice(data.message || null);
      setTransfer(data.transferContent ? data : null);
      if (!data.simulated) router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create order");
    } finally {
      setPendingId(null);
    }
  }

  async function vote(optionIndex: number) {
    if (!poll) return;
    setError(null);
    const response = await fetch("/api/memberships/polls", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pollId: poll.id, optionIndex }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Could not vote");
      return;
    }
    const fresh = await fetch(`/api/memberships/polls?creatorId=${encodeURIComponent(creatorId)}`);
    const next = await fresh.json();
    setPoll(next.poll || null);
  }

  async function changeReminder(resume: boolean) {
    setError(null);
    const response = await fetch("/api/memberships", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ creatorId, resume }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Could not update the membership");
      return;
    }
    setMine((current) => current ? { ...current, canceling: !resume } : current);
    setNotice(data.message);
  }

  if (!tiers.length && !isOwnProfile) return null;

  const hold = transfer?.holdUntil || mine?.holdUntil;
  const showHold = Boolean(hold && (mine?.status === "PENDING_PAYMENT" || mine?.pendingKind === "UPGRADE" || mine?.pendingKind === "RENEW" || transfer));

  return (
    <section className="rounded-4xl border border-pgreen/15 bg-cream p-6 shadow-sm md:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-3xl font-black text-dblue">Long-term support</h2>
          <TierRulesModal compact />
        </div>
        {memberCount > 0 && <div className="text-sm font-bold text-dblue">{memberCount} members</div>}
      </div>

      {isOwnProfile && canManage && (
        <Link href="/dashboard/creator/hoi-vien" className="mb-5 inline-flex rounded-2xl bg-dblue px-4 py-2 text-sm font-bold text-white">
          Manage support tiers
        </Link>
      )}
      {isOwnProfile && !canManage && (
        <p className="mb-5 text-sm text-gray-600">Only approved Creators can open long-term support tiers.</p>
      )}

      {!isOwnProfile && isLoggedIn && tiers.length > 0 && (
        <div className="mb-4 space-y-2">
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} />
            Anonymous to the public
          </label>
          {anonymous && (
            <label className="flex items-center gap-2 text-sm text-gray-600">
              <input type="checkbox" checked={showCreator} onChange={(event) => setShowCreator(event.target.checked)} />
              Show your name to the creator. If this is off, the creator only sees Anonymous too.
            </label>
          )}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {tiers.map((tier) => {
          const perks = benefitMap[tier.id] || tier.benefits || [];
          const note = perkMap[tier.id] || tier.customPerks;
          const seat = seatMap[tier.id];
          const full = Boolean(seat?.limit && seat.taken >= seat.limit);
          const action = isOwnProfile ? null : actionFor(tier, full);
          return (
            <article key={tier.id} className="rounded-3xl border border-white bg-white p-5 shadow-sm">
              <h3 className="font-display text-2xl font-bold text-dblue">{tier.title}</h3>
              {tier.description && <p className="mt-2 text-sm leading-relaxed text-gray-600">{tier.description}</p>}
              {perks.length > 0 && (
                <ul className="mt-3 space-y-1 text-sm text-dblue">
                  {perks.map((id) => <li key={id}>• {benefitLabel(id)}</li>)}
                </ul>
              )}
              {note && <p className="mt-2 text-sm text-gray-600">{note}</p>}
              {seat?.limit && (full || seat.taken > 0) ? <p className="mt-3 text-xs font-bold text-gray-500">{full ? "No spots left" : `${seat.limit - seat.taken} / ${seat.limit} spots left`}</p> : null}
              <p className="mt-4 font-display text-3xl font-black text-pgreen">{formatVND(tier.amount)}<span className="text-base font-bold text-gray-400"> / {intervalUnit(normalizeInterval(tier.interval))}</span></p>
              {action && (
                <button
                  type="button"
                  onClick={() => submit(tier.id, action.intent)}
                  disabled={action.disabled || pendingId === tier.id}
                  className="mt-4 inline-flex h-11 items-center rounded-2xl bg-gradient-to-r from-pgreen to-fgreen px-5 text-sm font-bold text-white disabled:opacity-60"
                >
                  {pendingId === tier.id ? "Creating order..." : action.label}
                </button>
              )}
            </article>
          );
        })}
      </div>

      {mine && (
        <div className="mt-4 rounded-2xl bg-white px-4 py-3 text-sm text-dblue">
          {mine.fanCard && mine.status === "ACTIVE" && (
            <div className="mb-3 rounded-2xl border border-pgreen/30 bg-cream px-4 py-3">
              <p className="text-[0.6875rem] font-black uppercase tracking-[0.18em] text-pgreen">Membership card</p>
              <p className="font-display text-xl font-black">{mine.tierTitle || "Member"} · {creatorName}</p>
            </div>
          )}
          {mine.status === "GRACE" ? (
            <p>Access has ended. Your spot is held until {mine.graceUntil ? new Date(mine.graceUntil).toLocaleDateString("en-US") : mine.currentPeriodEnd ? new Date(new Date(mine.currentPeriodEnd).getTime() + MEMBERSHIP_GRACE_MS).toLocaleDateString("en-US") : "grace period ended"}. Renew to open it again.</p>
          ) : mine.status === "PENDING_PAYMENT" ? (
            <p>No access yet. Your spot is held {hold ? `for ${formatLeft(hold, now)}` : "while waiting for payment"}.</p>
          ) : (
            <p>
              Access until {mine.currentPeriodEnd ? new Date(mine.currentPeriodEnd).toLocaleDateString("en-US") : "no end date"}.
              {" "}Renewal reminders: {mine.canceling ? "off" : "on"}.
            </p>
          )}
          {mine.pendingKind === "DOWNGRADE" && mine.pendingTierTitle && (
            <p className="mt-1">Next term moves to {mine.pendingTierTitle}. This term stays as it is, with no refund.</p>
          )}
          {mine.pendingKind === "UPGRADE" && (
            <p className="mt-1">Waiting for the upgrade payment{mine.pendingTierTitle ? ` to ${mine.pendingTierTitle}` : ""}. If the hold expires, you stay on the current plan.</p>
          )}
          {(mine.status === "ACTIVE" || mine.status === "GRACE") && (
            <div className="mt-2 flex flex-wrap gap-3">
              {(mine.status === "GRACE" || renewWindowOpen(mine.currentPeriodEnd)) && mine.tierId && (
                <button type="button" onClick={() => submit(mine.tierId || "", "renew")} className="font-bold text-pgreen">Renew</button>
              )}
              <button type="button" onClick={() => changeReminder(mine.canceling)} className="font-bold text-pgreen">
                {mine.canceling ? "Turn on renewal reminders" : "Turn off renewal reminders"}
              </button>
              <Link href="/dashboard/hoi-vien" className="font-bold text-dblue">Membership plans page</Link>
            </div>
          )}
        </div>
      )}
      {!isOwnProfile && !isLoggedIn && tiers.length > 0 && (
        <Link href={`/auth/login?callbackUrl=/profile/${creatorId}`} className="mt-4 inline-flex text-sm font-bold text-pgreen">
          Sign in to support {creatorName}
        </Link>
      )}
      {notice && (
        <p className="mt-3 text-sm font-medium text-dblue">
          {notice}{" "}
          {notice.includes("Simulation") ? <Link href="/dashboard/hoi-vien" className="font-bold text-pgreen">View member benefits</Link> : null}
        </p>
      )}
      {error && <p className="mt-3 text-sm font-medium text-red-600">{error}</p>}

      {transfer && (
        <div className="mt-5 rounded-3xl border border-pgreen/20 bg-white p-5">
          <h3 className="font-display text-xl font-bold text-dblue">Transfer to unlock access</h3>
          <p className="mt-2 text-sm text-gray-600">
            Access opens when the payment arrives. Your spot is held for 48 hours{showHold && hold ? `, ${formatLeft(hold, now)} left` : ""}.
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
                  setNotice("Simulation unlocked membership.");
                  router.refresh();
                }}
              />
            </div>
          ) : null}
        </div>
      )}

      {poll && (
        <div className="mt-5 rounded-3xl bg-white p-5">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-pgreen">Vote</p>
          <h3 className="mt-1 font-display text-2xl font-bold text-dblue">{poll.question}</h3>
          <div className="mt-3 space-y-2">
            {poll.options.map((option) => (
              <button
                key={option.index}
                type="button"
                disabled={!poll.canVote}
                onClick={() => vote(option.index)}
                className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm font-bold ${poll.myVote === option.index ? "border-pgreen bg-pgreen/10 text-dblue" : "border-gray-100 text-dblue"} disabled:cursor-default`}
              >
                <span>{option.label}</span>
                <span>{option.votes}</span>
              </button>
            ))}
          </div>
          {!poll.canVote && <p className="mt-2 text-xs text-gray-500">Only members can vote.</p>}
        </div>
      )}

      {members.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-2">
          {members.map((member) => (
            <li key={member.id} className="rounded-full bg-white px-3 py-1 text-xs font-bold text-dblue">
              {member.priority ? "Priority · " : ""}{member.name} · {member.tierTitle}
            </li>
          ))}
        </ul>
      )}

      {thanks.length > 0 && (
        <div className="mt-6">
          <p className="text-xs font-black uppercase tracking-[0.18em] text-pgreen">Thank-you note</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {thanks.map((person) => (
              <li key={person.id} className="rounded-full bg-white px-3 py-1 text-xs font-bold text-dblue">{person.name}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
