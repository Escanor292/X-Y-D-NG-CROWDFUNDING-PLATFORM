import Link from "next/link";
import { PolicyCard, PolicyShell } from "@/components/policy/PolicyShell";
import { readIntegrationSettings } from "@/lib/integration-settings";
import { getBrandConfig } from "@/lib/brand-config";

export const dynamic = "force-dynamic";

export default async function DisclaimerPage() {
  const [settings, { brandName }] = await Promise.all([
    readIntegrationSettings(),
    getBrandConfig(),
  ]);
  const contact = settings.platformPhone || "hello@fund.fitlhu.com";
  return (
    <PolicyShell
      title="Disclaimer and limitation of responsibility"
      subtitle="Updated 25/11/2026. Read this together with the Terms of use before you contribute or open a campaign."
    >
      <PolicyCard title={`1. What ${brandName} is, and what it is not`}>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            {brandName} is an intermediary platform: it publishes campaigns, receives VND transfers into an intermediary
            bank account, reconciles them, and pays the money out or refunds it. It is <strong>not</strong> a charity
            fund, <strong>not</strong> a fundraising organization under Decree 93/2021/ND-CP, and <strong>not</strong> a
            bank, insurer, or investment fund.
          </li>
          <li>
            The platform does not take ownership of campaign money. It does not promise that a campaign will reach its
            goal, that a reward will be delivered, or that a project will finish on time.
          </li>
          <li>
            There are no crypto assets here: no wallet, token, NFT, or on-chain escrow. Files, license keys and stories
            in the Vault are ordinary digital goods bought with VND.
          </li>
        </ul>
      </PolicyCard>

      <PolicyCard title="2. No advice">
        <p>
          Nothing on this site is financial, investment, legal, accounting or tax advice. Content written by a creator
          is the creator&apos;s own statement, not a platform recommendation. The tax guide and the campaign
          classification guide are explanatory material for the project; consult a qualified professional before you
          rely on them for a real filing.
        </p>
      </PolicyCard>

      <PolicyCard title="3. Your risk as a backer">
        <ul className="list-disc pl-5 space-y-2">
          <li>
            Supporting a campaign is a decision about a person and a plan, not a guaranteed purchase. If a creator fails
            to deliver, the platform can help with refunds, reports, and account restrictions, but it cannot recover
            money it has already paid out.
          </li>
          <li>
            Identity verification (KYC) reduces risk; it does not eliminate it. A verified creator can still miss a
            deadline or go out of business.
          </li>
          <li>
            Read the reward description, the delivery date, and the{" "}
            <Link href="/policy/refund" className="text-pgreen font-bold hover:underline">
              refund policy
            </Link>{" "}
            before you transfer money.
          </li>
        </ul>
      </PolicyCard>

      <PolicyCard title="4. Your responsibility as a creator">
        <p>
          You are responsible for the truth of your campaign, for delivering rewards as described, for the legality of
          what you sell, and for your own tax, invoicing, e-commerce notification, and local-authority duties. The
          platform does not file tax for you and does not withhold tax at source. See the{" "}
          <Link href="/policy/creator" className="text-pgreen font-bold hover:underline">
            fundraiser terms
          </Link>
          .
        </p>
      </PolicyCard>

      <PolicyCard title="5. Service availability">
        <p>
          The service is provided &quot;as is&quot; and &quot;as available&quot;. We may pause it for maintenance, a
          security incident, a bank or provider outage, or force majeure. Transfer matching depends on the banking
          system and on the transfer content you enter, so a contribution can take longer than usual to appear.
        </p>
      </PolicyCard>

      <PolicyCard title="6. Limits, and rights the law keeps">
        <ul className="list-disc pl-5 space-y-2">
          <li>
            To the extent the law allows, the platform is not liable for indirect or consequential loss: lost profit,
            lost opportunity, reputational harm, or a creator&apos;s breach of their own promise.
          </li>
          <li>
            Where the platform itself is at fault (for example a duplicate transfer caused by our error), our liability
            is limited to correcting that transaction or returning the amount involved.
          </li>
          <li>
            Nothing in this page removes a right that consumer-protection law gives you, and nothing here limits
            liability for fraud or for damage that cannot be excluded by law.
          </li>
        </ul>
      </PolicyCard>

      <PolicyCard title="7. External links and third parties">
        <p>
          Campaigns may link to external pages, stores, or files. Those services are not operated by the platform and
          their own terms and privacy practices apply. Bank, carrier, and identity-verification partners act under their
          own rules as well.
        </p>
      </PolicyCard>

      <PolicyCard title="8. Complaints, governing law, contact">
        <p>
          These pages are governed by the law of Vietnam. If something goes wrong, contact us first at{" "}
          <a href={`mailto:${contact}`} className="text-pgreen font-bold hover:underline">
            {contact}
          </a>{" "}
          with the campaign or transaction code; we answer within three working days. A dispute that cannot be settled
          that way goes to the competent court in Vietnam. The{" "}
          <Link href="/policy" className="text-pgreen font-bold hover:underline">
            policy center
          </Link>{" "}
          lists every document in force.
        </p>
      </PolicyCard>
    </PolicyShell>
  );
}
