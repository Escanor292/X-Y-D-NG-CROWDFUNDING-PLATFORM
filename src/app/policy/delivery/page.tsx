import Link from "next/link";
import { PolicyCard, PolicyShell } from "@/components/policy/PolicyShell";

export default function DeliveryPolicyPage() {
  return (
    <PolicyShell
      title="Delivery, tracking and returns"
      subtitle="Updated 25/11/2026. Applies to physical rewards, digital rewards in the Vault, and cash-on-delivery orders."
    >
      <PolicyCard title="1. Physical rewards">
        <ul className="list-disc pl-5 space-y-2">
          <li>
            The creator packs the order and hands it to a carrier from the Orders page, recording the carrier name and
            the tracking number. Only then does the order move to “in transit”, and only then does the 7-day protection
            window start.
          </li>
          <li>
            The backer receives a notification with the carrier and tracking number. Delivery is confirmed by the backer,
            by the carrier&apos;s status, or by the protection window expiring without an open report.
          </li>
          <li>
            Shipping fees (for example express delivery) are shown at checkout before the transfer is made. The creator
            is responsible for packing and for shipping to the address the backer entered.
          </li>
        </ul>
      </PolicyCard>

      <PolicyCard title="2. Digital rewards">
        <ul className="list-disc pl-5 space-y-2">
          <li>
            Files, license keys and stories appear in the backer&apos;s Vault after the payment is reconciled — no
            shipping step is involved.
          </li>
          <li>
            The money is released 2 days after the backer receives the item, if there is no open report. A refund revokes
            access to what was granted.
          </li>
        </ul>
      </PolicyCard>

      <PolicyCard title="3. Cash on delivery">
        <ul className="list-disc pl-5 space-y-2">
          <li>
            COD is offered only for in-stock physical rewards. The carrier collects the goods value from the backer and
            pays the creator directly; the platform does not receive that cash.
          </li>
          <li>
            A pre-order paid by COD still requires an online deposit at checkout, as shown on the reward. That deposit is
            the only COD money the platform holds, and it is paid out after delivery minus the platform fee.
          </li>
        </ul>
      </PolicyCard>

      <PolicyCard title="4. Failed delivery, cancellation and returns">
        <ul className="list-disc pl-5 space-y-2">
          <li>
            If delivery fails, the backer cancels before shipping, or a return is accepted, the order is reversed in the
            books: the money leaves the creator&apos;s balance and the refund follows the{" "}
            <Link href="/policy/refund" className="text-pgreen font-bold hover:underline">
              refund policy
            </Link>
            .
          </li>
          <li>
            A return must be requested first; the creator or an admin then records that the goods came back. Stock is
            restored when the reward tracks stock.
          </li>
          <li>
            If a backer cancels a pre-order after paying a deposit, part of that deposit may be forfeited as configured
            per reward. The creator keeps the forfeited part and pays the platform fee on it.
          </li>
        </ul>
      </PolicyCard>

      <PolicyCard title="5. Lost, damaged or wrong item">
        <ol className="list-decimal pl-5 space-y-2">
          <li>Report the order from the campaign page or from the order detail while it is still inside the window.</li>
          <li>
            The creator answers with a replacement or a refund. An open report pauses the escrow release, so the money
            cannot be paid out while the case is unresolved.
          </li>
          <li>
            If the creator does not resolve it, an admin decides using the tracking record, the report and the chat
            history, and can refund the backer and restrict the campaign.
          </li>
        </ol>
      </PolicyCard>

      <PolicyCard title="6. Address and contact details">
        <p>
          The backer is responsible for entering a correct address and phone number. The platform shares those details
          only with the creator and the carrier for this delivery. A parcel returned because the address was wrong is
          handled as a failed delivery.
        </p>
      </PolicyCard>
    </PolicyShell>
  );
}
