import Link from "next/link";
import { PolicyCard, PolicyShell } from "@/components/policy/PolicyShell";

export default function PaymentsPolicyPage() {
  return (
    <PolicyShell
      title="Payments, fees and creator payouts"
      subtitle="Updated 25/11/2026. How money enters the platform, when it leaves escrow, and what the platform fee is charged on."
    >
      <PolicyCard title="1. How money comes in">
        <ul className="list-disc pl-5 space-y-2">
          <li>
            Bank transfer in VND to the intermediary account shown at checkout. No cash, no MoMo, no VNPay, no wallet or
            card details are collected by the platform.
          </li>
          <li>
            Every transfer carries a matching code. The platform credits the order when the code and the amount agree;
            otherwise an admin reconciles it by hand against the bank statement.
          </li>
          <li>
            Cash on delivery is available only for in-stock physical rewards. The carrier collects the goods value; the
            platform never holds that cash.
          </li>
        </ul>
      </PolicyCard>

      <PolicyCard title="2. When money leaves escrow">
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Physical reward:</strong> released when the backer confirms delivery, or 7 days after the carrier
            hand-off if no open report exists.
          </li>
          <li>
            <strong>Digital reward:</strong> released 2 days after the backer receives it, provided there is no open
            report.
          </li>
          <li>
            <strong>Campaign without a reward:</strong> released when the campaign closes and its result is settled.
          </li>
          <li>
            A refunded, cancelled, returned or reversed order never becomes withdrawable, because the money went back to
            the backer.
          </li>
        </ul>
      </PolicyCard>

      <PolicyCard title="3. Platform fee">
        <ul className="list-disc pl-5 space-y-2">
          <li>
            Each campaign has a fee rate (8% by default) fixed when the campaign is created. The fee is charged on the
            money released for each order, at the moment the creator withdraws it — not on the backer&apos;s payment.
          </li>
          <li>
            <strong>Cash on delivery:</strong> the carrier already paid the goods value to the creator, so the platform
            only holds the online deposit. The fee is still calculated on the whole order value and is taken out of that
            deposit; it can never exceed the deposit, so a payout is never negative.
          </li>
          <li>
            <strong>Buyer cancellation with a forfeited deposit:</strong> the fee is charged on the deposit amount the
            creator actually keeps, not on an order that will never ship.
          </li>
          <li>
            There is no fee on a refund that goes back to the backer.
          </li>
        </ul>
      </PolicyCard>

      <PolicyCard title="4. Requesting a payout">
        <ul className="list-disc pl-5 space-y-2">
          <li>Withdraw from the creator wallet: released earnings, minus the platform fee, minus what was already paid or is still waiting.</li>
          <li>The minimum request is 100,000₫. One request may wait for review at a time; the reserved amount cannot be requested twice.</li>
          <li>
            The finance team reviews the request, transfers the money to the bank account you entered, and records the
            bank reference so the books close. Transfers are made by hand; no automatic payout gateway is connected.
          </li>
          <li>
            The account holder name must match your verified identity. If it does not, the wallet warns you and the
            finance team checks with you first, because the bank can reject the transfer.
          </li>
          <li>
            While a request is still waiting you can cancel it yourself. Money is only reserved, never moved, so
            cancelling returns it to your withdrawable balance immediately.
          </li>
          <li>
            An approved or paid request cannot be cancelled; a rejected one always states the reason.
          </li>
        </ul>
      </PolicyCard>

      <PolicyCard title="5. What the wallet never pays out">
        <ul className="list-disc pl-5 space-y-2">
          <li>Cash the carrier collected on delivery (COD goods value), because the creator already received it.</li>
          <li>Money from a refunded, returned or reversed order.</li>
          <li>Money still inside the delivery or protection window; the wallet shows it as “held in escrow”.</li>
          <li>Demo or simulation balances used in presentation mode.</li>
        </ul>
      </PolicyCard>

      <PolicyCard title="6. Refunds, cancellations and proof">
        <p>
          Refunds follow the{" "}
          <Link href="/policy/refund" className="text-pgreen font-bold hover:underline">
            refund policy
          </Link>
          . A buyer who cancels a pre-order may forfeit part of the deposit, as configured per reward; the creator keeps
          that forfeited part and pays the fee on it. Keep the transfer code and the bank statement: they are the proof
          used to reconcile any dispute. Platform records (audit trail, payout reference, notification history) are kept
          long enough to answer a bank or authority request.
        </p>
      </PolicyCard>
    </PolicyShell>
  );
}
