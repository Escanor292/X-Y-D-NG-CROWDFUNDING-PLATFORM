"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { BILLING_INTERVALS, type BillingInterval, intervalUnit } from "@/lib/membership-interval";
import { BENEFIT_CATALOG, type BenefitId } from "@/lib/membership-benefit-catalog";
import { TierRulesModal } from "@/components/membership/TierRulesModal";
import { TierEditorCard, type Tier, type RosterTier } from "@/components/membership/TierEditorCard";

export default function CreatorMembershipPage() {
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [roster, setRoster] = useState<Record<string, RosterTier>>({});
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("50000");
  const [interval, setInterval] = useState<BillingInterval>("MONTH");
  const [benefits, setBenefits] = useState<BenefitId[]>(["BADGE"]);
  const [seatLimit, setSeatLimit] = useState("");
  const [customPerks, setCustomPerks] = useState("");
  const [allowRenewWhenPaused, setAllowRenewWhenPaused] = useState(false);
  const [applyToCurrent, setApplyToCurrent] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [pollNotice, setPollNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    const [tiersResponse, rosterResponse] = await Promise.all([
      fetch("/api/creator/tiers"),
      fetch("/api/creator/roster"),
    ]);
    const data = await tiersResponse.json();
    if (!tiersResponse.ok) {
      setError(data.error || "Could not load support tiers");
      setLoading(false);
      return;
    }
    setTiers(data.tiers || []);
    if (rosterResponse.ok) {
      const rosterData = await rosterResponse.json();
      const next: Record<string, RosterTier> = {};
      for (const tier of rosterData.tiers || []) next[tier.id] = tier;
      setRoster(next);
    }
    setError(null);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  function toggleBenefit(id: BenefitId) {
    setBenefits((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  async function createTier(event: FormEvent) {
    event.preventDefault();
    setError(null);
    const response = await fetch("/api/creator/tiers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        description,
        amount: Number(amount),
        interval,
        benefits,
        seatLimit: seatLimit.trim() ? Number(seatLimit) : null,
        customPerks,
        allowRenewWhenPaused,
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Could not create");
      return;
    }
    setTitle("");
    setDescription("");
    setBenefits(["BADGE"]);
    setSeatLimit("");
    setCustomPerks("");
    setAllowRenewWhenPaused(false);
    await load();
  }

  async function openPoll(event: FormEvent) {
    event.preventDefault();
    setPollNotice(null);
    const response = await fetch("/api/memberships/polls", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: pollQuestion, options: pollOptions }),
    });
    const data = await response.json();
    if (!response.ok) {
      setPollNotice(data.error || "Could not open the poll");
      return;
    }
    setPollQuestion("");
    setPollOptions(["", ""]);
    setPollNotice("Poll opened. Members who can vote will see it on your page.");
  }

  async function patch(tier: Tier, body: Record<string, unknown>) {
    setError(null);
    const response = await fetch(`/api/creator/tiers/${tier.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, applyToCurrent }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(data.error || "Could not save");
      return;
    }
    await load();
  }

  async function remove(tier: Tier) {
    if (!window.confirm("Delete this plan? You can delete it only if it has never had a member in any status.")) return;
    setError(null);
    const response = await fetch(`/api/creator/tiers/${tier.id}`, { method: "DELETE" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(data.error || "Could not delete");
      return;
    }
    await load();
  }

  return (
    <main className="min-h-screen bg-cream px-6 pb-20 pt-28">
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/dashboard/creator" className="text-sm font-bold text-pgreen hover:underline">
            ← Back to campaigns
          </Link>
          <TierRulesModal />
        </div>

        <div className="mt-4">
          <h1 className="font-display text-4xl font-black text-dblue md:text-5xl">Long-term support</h1>
          <p className="mt-2 text-sm text-gray-600">
            Up to 16 open plans. A plan that stopped selling does not count toward 16. Changing the price or perks creates a new version: current members keep the version they activated until the term ends.
          </p>
        </div>

        <form onSubmit={createTier} className="mt-8 space-y-4 rounded-4xl bg-white p-6 shadow-sm">
          <label className="block text-sm font-bold text-dblue">Plan name
            <input value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 h-12 w-full rounded-2xl border border-gray-200 px-4 font-medium" placeholder="Walk with" />
          </label>
          <label className="block text-sm font-bold text-dblue">Extra note
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} className="mt-1 min-h-20 w-full rounded-2xl border border-gray-200 px-4 py-3 font-medium" placeholder="A short line about this plan" />
          </label>
          <fieldset className="space-y-2">
            <legend className="text-sm font-bold text-dblue">System permissions</legend>
            <p className="text-xs text-gray-500">Each item below has a real check. The permission text underneath is for display only; the system does not store it.</p>
            {BENEFIT_CATALOG.map((item) => (
              <label key={item.id} className="flex items-start gap-2 rounded-2xl border border-gray-100 px-3 py-2 text-sm">
                <input type="checkbox" checked={benefits.includes(item.id)} onChange={() => toggleBenefit(item.id)} className="mt-1" />
                <span>
                  <span className="font-bold text-dblue">{item.label}</span>
                  <span className="block text-xs text-gray-500">{item.hint}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <label className="block text-sm font-bold text-dblue">Perk description
            <textarea value={customPerks} onChange={(event) => setCustomPerks(event.target.value)} className="mt-1 min-h-20 w-full rounded-2xl border border-gray-200 px-4 py-3 font-medium" placeholder="Example: name in this month's video credits" />
          </label>
          <label className="block text-sm font-bold text-dblue">Term
            <select value={interval} onChange={(event) => setInterval(event.target.value as BillingInterval)} className="mt-1 h-12 w-full rounded-2xl border border-gray-200 px-4 font-medium">
              {BILLING_INTERVALS.map((value) => (
                <option key={value} value={value}>Per {intervalUnit(value)}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-bold text-dblue">Amount per {intervalUnit(interval)} (₫)
            <input value={amount} onChange={(event) => setAmount(event.target.value)} inputMode="numeric" className="mt-1 h-12 w-full rounded-2xl border border-gray-200 px-4 font-medium" />
          </label>
          <label className="block text-sm font-bold text-dblue">Seat limit, leave blank for unlimited
            <input value={seatLimit} onChange={(event) => setSeatLimit(event.target.value)} inputMode="numeric" className="mt-1 h-12 w-full rounded-2xl border border-gray-200 px-4 font-medium" placeholder="Example 25" />
          </label>
          <label className="flex items-start gap-2 text-sm text-dblue cursor-pointer">
            <input type="checkbox" checked={allowRenewWhenPaused} onChange={(event) => setAllowRenewWhenPaused(event.target.checked)} className="mt-1" />
            <span>When sales stop, existing members can still renew. If unchecked, stopping sales also stops renewals.</span>
          </label>
          <button className="h-12 rounded-2xl bg-gradient-to-r from-pgreen to-fgreen px-6 font-bold text-white shadow-sm hover:opacity-90 transition">Add package</button>
          {error && <p className="text-sm font-medium text-red-600">{error}</p>}
        </form>

        <form onSubmit={openPoll} className="mt-6 space-y-3 rounded-4xl bg-white p-6 shadow-sm">
          <h2 className="font-display text-2xl font-bold text-dblue">Member vote</h2>
          <p className="text-sm text-gray-600">One question is open. Only members with voting rights can vote. Opening a new question closes the old one.</p>
          <input value={pollQuestion} onChange={(event) => setPollQuestion(event.target.value)} className="h-12 w-full rounded-2xl border border-gray-200 px-4 font-medium" placeholder="Where should the next chapter go?" />
          {pollOptions.map((option, index) => (
            <input
              key={index}
              value={option}
              onChange={(event) => setPollOptions((current) => current.map((item, itemIndex) => itemIndex === index ? event.target.value : item))}
              className="h-12 w-full rounded-2xl border border-gray-200 px-4 font-medium"
              placeholder={`Option ${index + 1}`}
            />
          ))}
          {pollOptions.length < 4 && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setPollOptions((current) => [...current, ""])}
                className="inline-flex items-center gap-1.5 rounded-xl border border-pgreen/30 bg-pgreen/5 px-3 py-1.5 text-xs font-bold text-pgreen hover:bg-pgreen/15 transition"
              >
                + Add option
              </button>
            </div>
          )}
          <div className="pt-4 mt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
            <button className="h-11 rounded-2xl bg-dblue px-6 font-bold text-white shadow-sm hover:bg-navy transition">
              Open the vote
            </button>
            {pollNotice && <p className="text-sm font-medium text-pgreen">{pollNotice}</p>}
          </div>
        </form>

        <div className="mt-6 rounded-3xl bg-white p-5 shadow-sm space-y-3 border border-gray-100">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={applyToCurrent}
              onChange={(event) => setApplyToCurrent(event.target.checked)}
              className="mt-1 h-4 w-4 rounded border-gray-300 text-pgreen focus:ring-pgreen"
            />
            <div>
              <span className="font-bold text-dblue">Automatically apply new benefits to active members</span>
              <p className="mt-0.5 text-xs text-gray-500">
                Choose whether members already on a plan receive the benefits you just added right away.
              </p>
            </div>
          </label>
          <div className="rounded-2xl bg-cream/70 p-3.5 text-xs space-y-2 border border-gray-100">
            <p className="text-gray-700">
              <strong className="text-pgreen">✓ When checked:</strong> If you only add new benefits and keep the price and billing cycle, active members automatically get the new benefits. If you raise the price, change the cycle, or remove benefits, the system always keeps their current term so it is not overwritten.
            </p>
            <p className="text-gray-600">
              <strong className="text-gray-700">✗ When unchecked:</strong> Every plan update (including new benefits) applies only to new subscribers or when a member renews for the next cycle. Active members keep 100% of the version they activated.
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          {loading && <p className="text-sm text-gray-500">Loading...</p>}
          {tiers.map((tier) => (
            <TierEditorCard
              key={tier.id}
              tier={tier}
              seat={roster[tier.id]}
              onPatch={patch}
              onRemove={remove}
            />
          ))}
        </div>
      </div>
    </main>
  );
}
