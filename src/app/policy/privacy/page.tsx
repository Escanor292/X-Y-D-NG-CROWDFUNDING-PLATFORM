import { PolicyCard, PolicyShell } from "@/components/policy/PolicyShell";

export default function PrivacyPage() {
  return (
    <PolicyShell
      title="Privacy policy"
      subtitle="Updated 08/09/2026. Applies to accounts, payments, and identity profiles on Tử Tế Fund."
    >
      <PolicyCard title="1. Data we process">
        <ul className="list-disc pl-5 space-y-2">
          <li>Account: full name, email, individual or organization, profile photo.</li>
          <li>Identity verification: national ID photo, portrait, consent time, and verification session details.</li>
          <li>Payment: gateway transaction ID, amount, status, last 4 digits / saved method label. The marketplace does not store full card numbers.</li>
          <li>Technical logs: signup IP, abuse reports, refund audit, and content review.</li>
        </ul>
      </PolicyCard>

      <PolicyCard title="2. Purpose">
        <p>
          Identify fundraisers before a campaign goes public, reconcile amounts that have been transferred, prevent fraud, and run the digital library or refunds.
        </p>
      </PolicyCard>

      <PolicyCard title="3. Sharing">
        <p>
          Data may be sent to the payment provider, an identity-verification partner when that feature is on, the image host, and competent authorities when the law requires it. The marketplace does not sell personal data.
        </p>
      </PolicyCard>

      <PolicyCard title="4. Time limits and your rights">
        <p>
          Verification profiles and transaction documents are kept long enough for reconciliation and accountability. You can ask to view or edit account information on your profile page. Deleting an account does not immediately delete payment documents the law requires us to keep.
        </p>
      </PolicyCard>
    </PolicyShell>
  );
}
