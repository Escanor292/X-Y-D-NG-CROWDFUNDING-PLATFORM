import Link from "next/link";
import { PolicyCard, PolicyShell } from "@/components/policy/PolicyShell";
import { getBrandConfig } from "@/lib/brand-config";

export default async function TermsPage() {
  const { brandName } = await getBrandConfig();
  return (
    <PolicyShell
      title="Terms of use"
      subtitle={`Updated 08/09/2026. Applies when you create an account, log in, or use ${brandName}.`}
    >
      <PolicyCard title="1. What this marketplace is">
        <p>
          {brandName} is an intermediary platform: it helps fundraisers publish campaigns, lets supporters transfer VND through an intermediary bank account, and keeps a transaction history. The marketplace is not a charity fund and is not a fundraising organization under Decree 93/2021/ND-CP. Fundraisers do not connect MoMo/VNPay — they only provide an account number so the platform can pay them out when the campaign ends.
        </p>
      </PolicyCard>

      <PolicyCard title="2. Account">
        <ul className="list-disc pl-5 space-y-2">
          <li>You must provide truthful information and keep your password secure.</li>
          <li>One person may not create many accounts to bypass moderation, refunds, or identity checks.</li>
          <li>The platform may lock, restrict, or delete an account if there are signs of abuse, fraud, or a legal violation.</li>
        </ul>
      </PolicyCard>

      <PolicyCard title="3. Two campaign groups">
        <p>
          What the money is for decides the obligations, not the website layout. On {brandName}:
        </p>
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Group A — support with no reward:</strong> The backer receives no goods, file, key, or usage right. Payment is ONLINE.
          </li>
          <li>
            <strong>Group B — pre-order / with a reward:</strong> The backer receives a physical or digital reward (file, key, or story). E-commerce rules, delivery, the digital Vault, and the per-reward refund policy apply.
          </li>
        </ul>
        <p>
          The explainer is{" "}
          <Link href="/huong-dan/creator" className="text-pgreen font-bold hover:underline">
            Campaign classification guide
          </Link>
          . Creator terms are{" "}
          <Link href="/policy/creator" className="text-pgreen font-bold hover:underline">
            here
          </Link>
          .
        </p>
      </PolicyCard>

      <PolicyCard title="4. Payments and refunds">
        <p>
          Backers transfer into the intermediary bank account. Funds are held until the campaign ends, then paid out to the creator or refunded to the backer. Do not hand cash to marketplace staff. Refunds follow the{" "}
          <Link href="/policy/refund" className="text-pgreen font-bold hover:underline">
            Refund policy
          </Link>
          . Digital rewards already in the Vault are revoked if the payment is refunded.
        </p>
      </PolicyCard>

      <PolicyCard title="5. Prohibited activities">
        <ul className="list-disc pl-5 space-y-2">
          <li>Fake fundraising, a vague purpose, or a personal bank account used to bypass the intermediary model.</li>
          <li>Declaring a donation or charity for a campaign that is actually a sale.</li>
          <li>Posting counterfeit goods, copyright-infringing content, or scams.</li>
        </ul>
      </PolicyCard>

      <PolicyCard title="6. Responsibility">
        <p>
          The marketplace provides the tools and reconciliation documents. The creator is responsible for campaign content, delivering rewards, tax, notifying authorities, and e-commerce registration if the campaign is a sale. Backers should read the refund terms before they contribute.
        </p>
      </PolicyCard>

      <PolicyCard title="7. Thay đổi điều khoản & bảo vệ dữ liệu cá nhân">
        <p>
          Nền tảng có thể cập nhật điều khoản này khi tính năng hoặc khung pháp lý thay đổi (bao gồm Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và Nghị định 356/2025/NĐ-CP). Phiên bản mới kèm ngày hiệu lực sẽ được thông báo công khai qua email/thông báo trên hệ thống trước khi áp dụng. Đối với mọi thay đổi mở rộng mục đích xử lý dữ liệu cá nhân, nền tảng sẽ yêu cầu bạn xác nhận đồng ý lại một cách chủ động thay vì mặc định chấp thuận.
        </p>
        <p>
          Xem chi tiết quyền dữ liệu cá nhân tại{" "}
          <Link href="/policy/privacy" className="text-pgreen font-bold hover:underline">
            Chính sách Bảo vệ Dữ liệu Cá nhân
          </Link>{" "}
          và quản lý tùy chọn tại{" "}
          <Link href="/dashboard/privacy" className="text-pgreen font-bold hover:underline">
            Trung tâm Quyền riêng tư
          </Link>
          .
        </p>
      </PolicyCard>
    </PolicyShell>
  );
}
