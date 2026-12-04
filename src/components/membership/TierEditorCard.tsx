'use client';

import { useState, useEffect } from 'react';
import { Save, Check, RefreshCw, Trash2 } from 'lucide-react';
import { formatVND } from '@/lib/utils';
import { BILLING_INTERVALS, type BillingInterval, intervalUnit } from '@/lib/membership-interval';
import { BENEFIT_CATALOG, benefitLabel, type BenefitId } from '@/lib/membership-benefit-catalog';

export type Tier = {
  id: string;
  title: string;
  description: string | null;
  amount: number;
  interval: BillingInterval;
  isActive: boolean;
  benefits?: BenefitId[];
  seatLimit?: number | null;
  seatsTaken?: number;
  allowRenewWhenPaused?: boolean;
  customPerks?: string | null;
};

export type RosterMember = {
  id: string;
  name: string;
  publicAnonymous: boolean;
  state: string;
  endsAt: string | null;
  versionAt: string | null;
};

export type RosterTier = {
  id: string;
  used: number;
  held: number;
  free: number | null;
  members: RosterMember[];
};

const STATE_LABEL: Record<string, string> = {
  ACTIVE: 'Has access',
  GRACE: 'Grace period',
  PENDING_PAYMENT: 'Awaiting funds',
  ENDED: 'Ended',
  EXPIRED: 'Hold expired',
};

export function TierEditorCard({
  tier,
  seat,
  onPatch,
  onRemove,
}: {
  tier: Tier;
  seat?: RosterTier;
  onPatch: (tier: Tier, body: Record<string, unknown>) => Promise<void>;
  onRemove: (tier: Tier) => Promise<void>;
}) {
  const [amount, setAmount] = useState<number>(tier.amount);
  const [seatLimit, setSeatLimit] = useState<string>(
    tier.seatLimit !== null && tier.seatLimit !== undefined ? String(tier.seatLimit) : ''
  );
  const [interval, setInterval] = useState<BillingInterval>(tier.interval || 'MONTH');
  const [allowRenewWhenPaused, setAllowRenewWhenPaused] = useState<boolean>(Boolean(tier.allowRenewWhenPaused));
  const [customPerks, setCustomPerks] = useState<string>(tier.customPerks || '');
  const [benefits, setBenefits] = useState<BenefitId[]>(tier.benefits || []);

  const [isSaving, setIsSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Synchronize when the tier prop updates from parent reload
  useEffect(() => {
    setAmount(tier.amount);
    setSeatLimit(tier.seatLimit !== null && tier.seatLimit !== undefined ? String(tier.seatLimit) : '');
    setInterval(tier.interval || 'MONTH');
    setAllowRenewWhenPaused(Boolean(tier.allowRenewWhenPaused));
    setCustomPerks(tier.customPerks || '');
    setBenefits(tier.benefits || []);
  }, [tier]);

  const parsedSeatLimit = seatLimit.trim() ? Number(seatLimit) : null;
  const isDirty =
    amount !== tier.amount ||
    parsedSeatLimit !== (tier.seatLimit ?? null) ||
    interval !== (tier.interval || 'MONTH') ||
    allowRenewWhenPaused !== Boolean(tier.allowRenewWhenPaused) ||
    customPerks.trim() !== (tier.customPerks || '').trim() ||
    JSON.stringify([...benefits].sort()) !== JSON.stringify([...(tier.benefits || [])].sort());

  async function handleSave() {
    if (isSaving) return;
    setIsSaving(true);
    setSavedSuccess(false);
    try {
      await onPatch(tier, {
        amount,
        seatLimit: parsedSeatLimit,
        interval,
        allowRenewWhenPaused,
        customPerks: customPerks.trim() || null,
        benefits,
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <article className="rounded-3xl bg-white p-5 shadow-sm border border-gray-100 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-dblue">{tier.title}</h2>
          {tier.description && <p className="text-sm text-gray-600">{tier.description}</p>}
          <p className="mt-1 font-bold text-pgreen">
            {formatVND(tier.amount)} / {intervalUnit(tier.interval || 'MONTH')} · {tier.isActive ? 'Selling' : 'Stop selling'}
            {tier.allowRenewWhenPaused ? ' · renewals allowed while sales are paused' : ''}
          </p>
          <p className="mt-1 text-xs font-bold text-gray-500">
            {seat
              ? `Used ${seat.used} · held ${seat.held} · ${seat.free === null ? 'unlimited slots' : `${seat.free} left`}`
              : tier.seatLimit
              ? `Up to ${tier.seatLimit} slots`
              : 'Unlimited slots'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Save edits */}
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving || !isDirty}
            className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-sm font-bold shadow-sm transition ${
              savedSuccess
                ? 'bg-emerald-600 text-white'
                : isDirty
                ? 'bg-pgreen text-white hover:bg-emerald-600 active:scale-95'
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            }`}
            title={isDirty ? 'Save your edits' : 'No changes to save'}
          >
            {isSaving ? (
              <>
                <RefreshCw size={14} className="animate-spin" />
                <span>Saving...</span>
              </>
            ) : savedSuccess ? (
              <>
                <Check size={14} />
                <span>Saved!</span>
              </>
            ) : (
              <>
                <Save size={14} />
                <span>Save changes</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onPatch(tier, { isActive: !tier.isActive })}
            className="rounded-2xl border border-dblue/20 px-3.5 py-2 text-sm font-bold text-dblue hover:bg-gray-50 transition"
          >
            {tier.isActive ? 'Stop selling' : 'Sell again'}
          </button>

          <button
            type="button"
            onClick={() => onRemove(tier)}
            className="inline-flex items-center gap-1 rounded-2xl border border-red-200 px-3 py-2 text-sm font-bold text-red-600 hover:bg-red-50 transition"
            title="Delete plan if it has no members"
          >
            <Trash2 size={14} />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Unsaved changes notice */}
      {isDirty && !savedSuccess && (
        <div className="rounded-xl bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 border border-amber-200/60 flex items-center justify-between">
          <span>You have unsaved changes. Please click <strong>&quot;Save changes&quot;</strong> to apply.</span>
          <button
            type="button"
            onClick={handleSave}
            className="underline font-bold hover:text-amber-950"
          >
            Save now
          </button>
        </div>
      )}

      {/* Plan edit inputs */}
      <div className="grid gap-3 sm:grid-cols-3 pt-2">
        <label className="block text-xs font-bold text-dblue">
          Plan price (₫)
          <input
            type="number"
            value={amount}
            onChange={(event) => setAmount(Number(event.target.value))}
            className="mt-1 h-10 w-full rounded-2xl border border-gray-200 px-3 text-sm font-bold text-dblue focus:border-pgreen focus:outline-none"
          />
        </label>

        <label className="block text-xs font-bold text-dblue">
          Slot limit (blank = unlimited)
          <input
            type="text"
            inputMode="numeric"
            value={seatLimit}
            placeholder="Unlimited"
            onChange={(event) => setSeatLimit(event.target.value)}
            className="mt-1 h-10 w-full rounded-2xl border border-gray-200 px-3 text-sm font-bold text-dblue focus:border-pgreen focus:outline-none"
          />
        </label>

        <label className="block text-xs font-bold text-dblue">
          Billing cycle
          <select
            value={interval}
            onChange={(event) => setInterval(event.target.value as BillingInterval)}
            className="mt-1 h-10 w-full rounded-2xl border border-gray-200 px-3 text-sm font-bold text-dblue focus:border-pgreen focus:outline-none"
          >
            {BILLING_INTERVALS.map((value) => (
              <option key={value} value={value}>
                Per {intervalUnit(value)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="flex items-start gap-2 text-sm text-dblue cursor-pointer">
        <input
          type="checkbox"
          checked={allowRenewWhenPaused}
          onChange={(event) => setAllowRenewWhenPaused(event.target.checked)}
          className="mt-1 rounded text-pgreen focus:ring-pgreen"
        />
        <span>Stop selling, but existing members can still renew</span>
      </label>

      <label className="block text-sm font-bold text-dblue">
        Perk description
        <textarea
          value={customPerks}
          onChange={(event) => setCustomPerks(event.target.value)}
          placeholder="Extra benefits for this plan..."
          className="mt-1 min-h-16 w-full rounded-2xl border border-gray-200 px-4 py-3 font-medium text-sm focus:border-pgreen focus:outline-none"
        />
      </label>

      {/* System benefits */}
      <div>
        <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">Selected benefits</p>
        <ul className="space-y-1 text-sm text-dblue">
          {benefits.map((id) => (
            <li key={id}>• {benefitLabel(id)}</li>
          ))}
          {!benefits.length && <li className="text-gray-400">No benefits selected</li>}
        </ul>
      </div>

      <div>
        <p className="text-xs font-bold text-gray-500 mb-2">Click to add or remove perks:</p>
        <div className="flex flex-wrap gap-2">
          {BENEFIT_CATALOG.map((item) => {
            const on = benefits.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  const next = on
                    ? benefits.filter((id) => id !== item.id)
                    : [...benefits, item.id];
                  setBenefits(next);
                }}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  on ? 'bg-pgreen text-white shadow-sm' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {seat && seat.members.length > 0 && (
        <ul className="max-h-64 space-y-2 overflow-auto rounded-2xl bg-cream p-3 text-sm text-dblue">
          {seat.members.map((member) => (
            <li key={member.id} className="flex flex-wrap justify-between gap-2">
              <span>
                {member.name}
                {member.publicAnonymous && member.name !== 'Anonymous' ? ' · anonymous to the public' : ''}
              </span>
              <span className="text-xs font-bold text-gray-500">
                {STATE_LABEL[member.state] || member.state}
                {member.endsAt ? ` · until ${new Date(member.endsAt).toLocaleDateString('vi-VN')}` : ''}
                {member.versionAt ? ` · version ${new Date(member.versionAt).toLocaleDateString('vi-VN')}` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}

      {!tier.isActive && (
        <p className="text-xs text-gray-500 bg-gray-50 p-3 rounded-2xl">
          Not for sale: no new members, and no upgrades onto this plan. Paying members keep access until the end of the current period.
        </p>
      )}
    </article>
  );
}
