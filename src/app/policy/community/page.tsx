import Link from "next/link";
import { PolicyCard, PolicyShell } from "@/components/policy/PolicyShell";
import { readIntegrationSettings } from "@/lib/integration-settings";

export const dynamic = "force-dynamic";

export default async function CommunityPolicyPage() {
  const settings = await readIntegrationSettings();
  const contact = settings.platformPhone || "hello@fund.fitlhu.com";
  return (
    <PolicyShell
      title="Community rules and moderation"
      subtitle="Updated 25/11/2026. What may not be published, how reports are handled, and what happens when a rule is broken."
    >
      <PolicyCard title="1. Prohibited campaigns and content">
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Fake or vague fundraising:</strong> no real purpose, no realistic plan, or collecting for a cause
            that does not exist.
          </li>
          <li>
            <strong>Bypassing the escrow model:</strong> asking backers to transfer to a personal account, to a wallet,
            or in cash outside the platform.
          </li>
          <li>
            <strong>Mislabelling a sale as charity:</strong> selling files, keys, goods or services while presenting the
            campaign as a donation. A reward makes a campaign a sale; see the{" "}
            <Link href="/huong-dan/creator" className="text-pgreen font-bold hover:underline">
              classification guide
            </Link>
            .
          </li>
          <li>
            <strong>Counterfeit or infringing goods:</strong> cracked software, stolen keys, pirated books, copied art,
            or products that infringe a trademark.
          </li>
          <li>
            <strong>Illegal or dangerous items</strong>, drugs, weapons, wildlife products, or anything a Vietnamese
            regulation forbids selling online.
          </li>
          <li>
            <strong>Harmful content:</strong> hate, threats, harassment, sexual content involving minors, graphic
            violence, doxxing, malware, phishing, or instructions for tax evasion and money laundering.
          </li>
          <li>
            <strong>Spam and manipulation:</strong> fake pledges, self-dealing to fake traction, bought reviews, or
            multiple accounts used to evade a restriction.
          </li>
        </ul>
      </PolicyCard>

      <PolicyCard title="2. Rules for comments and updates">
        <ul className="list-disc pl-5 space-y-2">
          <li>Discuss the campaign, not the person. No insults, threats, or disclosure of someone&apos;s private data.</li>
          <li>No advertising of unrelated products, referral links, or other fundraising in comments.</li>
          <li>Creators must post honest updates; promising a delivery date you cannot meet is a rule violation.</li>
        </ul>
      </PolicyCard>

      <PolicyCard title="3. Reporting a problem">
        <p>
          Use the report action on a campaign, comment or order. A report needs three things: the campaign or order code, what is wrong, and evidence — a screenshot, a link, a bank slip. A moderator reads it. We aim to answer in three working days, faster while the money is still in escrow. A bad-faith report is itself a violation.
        </p>
      </PolicyCard>

      <PolicyCard title="4. What moderators can do">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-400">
              <tr>
                <th className="py-2 pr-4">Situation</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              <tr>
                <td className="py-2 pr-4">Missing or unclear information</td>
                <td className="py-2">Campaign returned to draft with a checklist of what to fix.</td>
              </tr>
              <tr>
                <td className="py-2 pr-4">Rule-breaking content</td>
                <td className="py-2">Content hidden, campaign locked, warning recorded on the account.</td>
              </tr>
              <tr>
                <td className="py-2 pr-4">Suspected fraud while money is in escrow</td>
                <td className="py-2">Payout frozen, backers refunded, campaign closed, evidence kept for the authorities.</td>
              </tr>
              <tr>
                <td className="py-2 pr-4">Repeated or serious violation</td>
                <td className="py-2">Account restricted or banned, payouts held pending refunds, report to competent authorities.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>Every action is recorded in the audit trail with the reason and the moderator who made the decision.</p>
      </PolicyCard>

      <PolicyCard title="5. Appeals">
        <p>
          Appeals are open for 30 days. Write to{" "}
          <a href={`mailto:${contact}`} className="text-pgreen font-bold hover:underline">
            {contact}
          </a>{" "}
          with the campaign or account code and any new evidence. A different moderator takes the case. An appeal does not bring back money already refunded to backers; it only affects the account and the campaign.
        </p>
      </PolicyCard>

      <PolicyCard title="6. Related documents">
        <p>
          <Link href="/policy/terms" className="text-pgreen font-bold hover:underline">
            Terms of use
          </Link>
          {" · "}
          <Link href="/policy/refund" className="text-pgreen font-bold hover:underline">
            Refund policy
          </Link>
          {" · "}
          <Link href="/policy/payments" className="text-pgreen font-bold hover:underline">
            Payments and payouts
          </Link>
          {" · "}
          <Link href="/policy/disclaimer" className="text-pgreen font-bold hover:underline">
            Disclaimer
          </Link>
        </p>
      </PolicyCard>
    </PolicyShell>
  );
}
