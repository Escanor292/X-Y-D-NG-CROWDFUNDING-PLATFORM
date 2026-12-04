import Link from "next/link";
import { PolicyCard, PolicyShell } from "@/components/policy/PolicyShell";

export default function CreatorTermsPage() {
  return (
    <PolicyShell
      title="Fundraiser terms"
      subtitle="Applies when you create, submit for review, or publish a campaign on Tu Te Fund."
    >
      <PolicyCard title="1. Requirements to open a campaign">
        <ul className="list-disc pl-5 space-y-2">
          <li>Complete identity verification before the campaign goes public.</li>
          <li>Choose exactly one type: no reward, or with a reward / for sale.</li>
          <li>Don't put a personal account number on the campaign page if you choose the platform-held funds model.</li>
          <li>State the purpose, the deadline to receive funds, and the refund policy if it cannot be carried out.</li>
        </ul>
      </PolicyCard>

      <PolicyCard title="2. Campaigns without a reward and with a reward">
        <p>
          A reward, file, code, or physical gift makes this a campaign with a reward by default. Promising to “set some revenue aside as a fund” does not turn sales into charity money. See the{" "}
          <Link href="/huong-dan/creator" className="text-pgreen font-bold hover:underline">
            classification guide
          </Link>
          .
        </p>
      </PolicyCard>

      <PolicyCard title="3. Money, rewards, and refunds">
        <ul className="list-disc pl-5 space-y-2">
          <li>Fundraisers do not connect MoMo or VNPay. They only provide the account number for payouts.</li>
          <li>Supporter funds stay at the intermediary bank until the campaign end date. If the goal is met, the bank pays out to the account on file; if not, supporters are refunded.</li>
          <li>Digital rewards (files, codes, stories) are added to your Library once escrow is reconciled; a refund revokes access.</li>
          <li>The fundraiser must deliver rewards as described. The platform may ask the bank to refund supporters and lock the campaign in case of fraud.</li>
        </ul>
      </PolicyCard>

      <PolicyCard title="4. Obligations outside the marketplace">
        <p>
          Tax, invoices, notice to the local People's Committee if the campaign falls under Decree 93, and e-commerce notification or registration if you sell regularly, are the fundraiser's duties. Tu Te Fund does not file tax for you and does not withhold tax at source. The tax guide for in-stock goods is at{" "}
          <Link href="/huong-dan/thue" className="text-pgreen font-bold hover:underline">
            /huong-dan/thue
          </Link>
          .
        </p>
      </PolicyCard>
    </PolicyShell>
  );
}
