import Link from "next/link";
import { PolicyCard, PolicyShell } from "@/components/policy/PolicyShell";
import { getBrandConfig } from "@/lib/brand-config";

export default async function CreatorTermsPage() {
  const { brandName } = await getBrandConfig();
  return (
    <PolicyShell
      title="Fundraiser terms"
      subtitle={`Applies when you create, submit for review, or publish a campaign on ${brandName}.`}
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
          Tax, invoices, notice to the local People's Committee if the campaign falls under Decree 93, and e-commerce notification or registration if you sell regularly, are the fundraiser's duties. {brandName} does not file tax for you and does not withhold tax at source. The tax guide for in-stock goods is at{" "}
          <Link href="/huong-dan/thue" className="text-pgreen font-bold hover:underline">
            /huong-dan/thue
          </Link>
          .
        </p>
      </PolicyCard>

      <PolicyCard title="5. Bảo vệ dữ liệu cá nhân & Phụ lục xử lý dữ liệu (DPA — Luật 91/2025/QH15)">
        <ul className="list-disc pl-5 space-y-2">
          <li>
            <strong>Phân định vai trò:</strong> Creator là <em>Bên Kiểm soát dữ liệu</em> đối với toàn bộ nội dung, hình ảnh, thông tin người thụ hưởng đăng tải trên trang chiến dịch/blog. Khi nhận thông tin giao hàng (họ tên, SĐT, địa chỉ, email) của Backer từ nền tảng, Creator chỉ được xử lý đúng mục đích giao quà/thực hiện cam kết chiến dịch.
          </li>
          <li>
            <strong>Cam kết nguồn dữ liệu hợp lệ:</strong> Creator cam kết đã có sự đồng ý rõ ràng, hợp lệ của cá nhân (hoặc cha mẹ/người giám hộ nếu có dữ liệu trẻ em, người bệnh) trước khi đăng tải thông tin, hình ảnh, giấy tờ lên nền tảng, và tự chịu trách nhiệm bồi hoàn nếu phát sinh khiếu nại hoặc xử phạt hành chính.
          </li>
          <li>
            <strong>Nghiêm cấm lạm dụng:</strong> Cấm tuyệt đối hành vi mua bán, chia sẻ trái phép, tải xuống hàng loạt để tiếp thị/spam hoặc lưu giữ quá thời hạn cần thiết đối với dữ liệu cá nhân của Backer.
          </li>
        </ul>
      </PolicyCard>
    </PolicyShell>
  );
}
