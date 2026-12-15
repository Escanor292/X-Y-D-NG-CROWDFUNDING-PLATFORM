import Link from "next/link";
import { PolicyCard, PolicyShell } from "@/components/policy/PolicyShell";
import { readIntegrationSettings } from "@/lib/integration-settings";

export const dynamic = "force-dynamic";

export default async function RefundPolicyPage() {
  const settings = await readIntegrationSettings();
  const contact = settings.platformPhone || "hello@fund.fitlhu.com";
  return (
    <PolicyShell
      title="Refund policy"
      subtitle="Updated 25/11/2026. When money goes back to the backer, when it does not, and how the refund is paid."
    >
      <PolicyCard title="1. When a refund applies">
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>All-or-nothing campaign misses its goal:</strong> every contribution goes back. The campaign closed below its goal, so nobody is charged.
          </li>
          <li>
            <strong>Creator cancels or cannot deliver:</strong> the creator calls it off before shipping, or delivery fails and the order is not re-sent.
          </li>
          <li>
            <strong>Platform stops the campaign:</strong> moderation finds fraud, a prohibited item, or a serious rule
            violation. The money is still in escrow at that point, so it can go back.
          </li>
          <li>
            <strong>Duplicate or wrong transfer:</strong> the same order was paid twice, or the amount transferred does
            not match the order.
          </li>
          <li>
            <strong>Accepted return:</strong> the item arrived damaged, wrong or not as described, and the creator or an
            admin accepts the return.
          </li>
        </ul>
      </PolicyCard>

      <PolicyCard title="2. When a refund does not apply">
        <ul className="list-disc pl-5 space-y-2">
          <li>You changed your mind after the money was already paid out to the creator.</li>
          <li>
            The campaign succeeded and the reward arrived as described. A later disagreement about taste is not a
            refund reason. Report a real defect instead.
          </li>
          <li>
            The transfer cannot be traced back to you because the transfer code or the sender details are missing, and
            no proof of payment is provided.
          </li>
          <li>
            A digital reward was already used, copied or redistributed; access is revoked and the refund is refused.
          </li>
          <li>
            The campaign is a sale (group B) and the complaint is about tax, invoices or licenses the creator owes — that
            is between the buyer, the creator and the authorities.
          </li>
        </ul>
      </PolicyCard>

      <PolicyCard title="3. Pre-order deposits and cancellations">
        <p>
          A pre-order can ask for an online deposit, shown on the reward. Cancel after paying and part of that deposit may
          be kept, at the percentage set on the reward. The rest comes back. The creator keeps what was kept and pays the
          platform fee on it. Cash-on-delivery orders follow the same rule for the deposit; the goods value is settled
          with the carrier.
        </p>
      </PolicyCard>

      <PolicyCard title="4. How the money comes back">
        <ol className="list-decimal pl-5 space-y-2">
          <li>The order or campaign is flagged for refund. The amount comes from the reconciled transfer, not from a screenshot.</li>
          <li>
            The intermediary bank account sends the money back to the account that paid. The platform stores the refund
            reference, so the case can be audited later.
          </li>
          <li>
            Approval is the slow part; the bank transfer takes 1–3 working days after that. Any bank fee follows the
            bank&apos;s rules.
          </li>
          <li>
            Digital items from a refunded order are revoked from the Vault. Physical rewards go back into stock.
          </li>
        </ol>
      </PolicyCard>

      <PolicyCard title="5. Refunds after a payout">
        <p>
          Escrow has released the money and the creator has withdrawn it. At that point the platform cannot pull it back
          out of the creator&apos;s bank account. A refund now depends on the creator. What the platform can do: restrict
          the account, keep the audit trail, and back a legal claim. So report inside the protection window, before the
          money moves.
        </p>
      </PolicyCard>

      <PolicyCard title="6. How to ask">
        <p>
          Look up the transaction at{" "}
          <Link href="/lookup" className="text-pgreen font-bold hover:underline">
            /lookup
          </Link>{" "}
          and contact us at{" "}
          <a href={`mailto:${contact}`} className="text-pgreen font-bold hover:underline">
            {contact}
          </a>{" "}
          with the order code and the bank slip. We answer within three working days. Related documents:{" "}
          <Link href="/policy/payments" className="text-pgreen font-bold hover:underline">
            payments and payouts
          </Link>
          ,{" "}
          <Link href="/policy/delivery" className="text-pgreen font-bold hover:underline">
            delivery and returns
          </Link>
          ,{" "}
          <Link href="/policy/disclaimer" className="text-pgreen font-bold hover:underline">
            disclaimer
          </Link>
          .
        </p>
      </PolicyCard>
    </PolicyShell>
  );
}
