import Link from "next/link";
import { PolicyCard, PolicyShell } from "@/components/policy/PolicyShell";
import { readIntegrationSettings, resolvePlatformLegalName } from "@/lib/integration-settings";
import { getBrandConfig } from "@/lib/brand-config";

export const dynamic = "force-dynamic";
const PRIVACY_POLICY_VERSION = "2.0-2026-01-01";

export default async function PrivacyPage() {
  const [settings, { brandName }] = await Promise.all([
    readIntegrationSettings(),
    getBrandConfig(),
  ]);
  const legalName = resolvePlatformLegalName(settings, brandName, "(CrowdFund VN)");
  const legalAddress = settings.platformLegalAddress || "Việt Nam";
  const taxCode = settings.platformTaxCode || "Đang cập nhật";
  const contact = settings.platformPhone || "privacy@fund.fitlhu.com";

  return (
    <PolicyShell
      title="Chính sách Bảo vệ Dữ liệu Cá nhân"
      subtitle={`Phiên bản ${PRIVACY_POLICY_VERSION} — Tuân thủ Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và Nghị định 356/2025/NĐ-CP.`}
    >
      <PolicyCard title="1. Bên Kiểm soát & Xử lý dữ liệu cá nhân">
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>Đơn vị vận hành (Bên Kiểm soát dữ liệu):</strong> {legalName}</li>
          <li><strong>Địa chỉ:</strong> {legalAddress}</li>
          <li><strong>Mã số thuế:</strong> {taxCode}</li>
          <li><strong>Đầu mối bảo vệ dữ liệu cá nhân (DPO) & tiếp nhận khiếu nại:</strong> {contact} (hoặc gửi yêu cầu trực tiếp tại <Link href="/dashboard/privacy" className="text-pgreen font-bold hover:underline">/dashboard/privacy</Link>).</li>
        </ul>
      </PolicyCard>

      <PolicyCard title="2. Phân loại dữ liệu cá nhân thu thập">
        <p><strong>a) Dữ liệu cá nhân cơ bản:</strong></p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Thông tin tài khoản: họ tên, tên hiển thị, email, số điện thoại, ảnh đại diện, loại tài khoản (cá nhân/tổ chức).</li>
          <li>Thông tin đơn hàng & giao nhận: địa chỉ nhận hàng, người nhận, mã số thuế/tên doanh nghiệp (khi xuất hóa đơn VAT), nội dung bình luận/tin nhắn/đánh giá.</li>
          <li>Dữ liệu kỹ thuật & nhật ký: địa chỉ IP, loại thiết bị/trình duyệt, mã phiên làm việc, nhật ký đối soát và báo cáo vi phạm.</li>
        </ul>
        <p className="pt-2"><strong>b) Dữ liệu cá nhân nhạy cảm (được áp dụng biện pháp bảo vệ tăng cường):</strong></p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Dữ liệu định danh & sinh trắc học (eKYC/KYC): số CCCD/CMND/Hộ chiếu, ảnh hai mặt giấy tờ tùy thân, ảnh chân dung (selfie/liveness), ngày sinh, địa chỉ thường trú, thời điểm đồng ý xác thực.</li>
          <li>Dữ liệu tài chính: số tài khoản ngân hàng / ví điện tử phục vụ giải ngân cho Creator hoặc hoàn tiền cho Backer, mã giao dịch ngân hàng đối soát.</li>
        </ul>
      </PolicyCard>

      <PolicyCard title="3. Mục đích và căn cứ pháp lý xử lý dữ liệu">
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>Thực hiện hợp đồng & dịch vụ:</strong> tạo tài khoản, mở chiến dịch, xử lý ủng hộ/pre-order qua tài khoản trung gian (Escrow), giao quà, cấp chứng từ và hoàn tiền.</li>
          <li><strong>Nghĩa vụ pháp lý:</strong> xác minh danh tính Creator trước khi gọi vốn công khai, phòng chống gian lận/rửa tiền, xuất hóa đơn và lưu giữ chứng từ kế toán theo Luật Kế toán.</li>
          <li><strong>Dựa trên sự đồng ý chủ động của bạn (Opt-in):</strong> xử lý dữ liệu sinh trắc học eKYC, lưu tài khoản ngân hàng tái sử dụng, gửi email tiếp thị, thu thập cookie/thống kê hành vi phân tích (chỉ chạy khi bạn bấm đồng ý trên Cookie Banner).</li>
        </ul>
      </PolicyCard>

      <PolicyCard title="4. Chia sẻ cho Bên thứ ba & Chuyển dữ liệu ra nước ngoài">
        <p>
          {brandName} <strong>không mua bán dữ liệu cá nhân</strong> dưới mọi hình thức. Để vận hành nền tảng, dữ liệu tối thiểu có thể được xử lý qua các đối tác sau:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>Đối tác trong nước (Việt Nam):</strong> SePay / VietQR (đối soát chuyển khoản VND), Giao Hàng Nhanh — GHN (giao nhận đơn hàng vật lý), Goong Maps (gợi ý địa chỉ), FPT/VNPT eKYC (khi bật xác thực tự động), Creator của chiến dịch bạn ủng hộ (chỉ nhận thông tin giao hàng/thực hiện cam kết).</li>
          <li><strong>Đối tác hạ tầng & công nghệ có máy chủ ở nước ngoài (Mỹ / EU / Toàn cầu):</strong> Cloudinary (lưu trữ ảnh/video; ảnh KYC được tách thư mục riêng tư và chỉ truy cập qua liên kết ký ngắn hạn), Resend (gửi email giao dịch/đặt lại mật khẩu), Google (đăng nhập OAuth, Google Analytics 4 chỉ bật khi có đồng ý), Google Gemini / OpenAI / nhà cung cấp AI tương thích (xử lý trợ lý AI — hệ thống tự động che/lọc email, SĐT, CCCD, STK trước khi gửi).</li>
          <li>Mọi hoạt động chuyển dữ liệu cá nhân ra nước ngoài tuân thủ yêu cầu đánh giá tác động và cam kết bảo vệ dữ liệu theo Luật 91/2025/QH15 và Nghị định 356/2025/NĐ-CP.</li>
        </ul>
      </PolicyCard>

      <PolicyCard title="5. Thời hạn lưu trữ và cơ chế xóa tự động">
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>Tài khoản & hồ sơ cá nhân:</strong> lưu trong suốt thời gian tài khoản hoạt động; ẩn danh hóa/xóa ngay khi bạn thực hiện quyền xóa tài khoản.</li>
          <li><strong>Hồ sơ eKYC/CCCD:</strong> lưu trong thời gian Creator hoạt động và tối đa 5 năm sau khi chấm dứt hoặc xóa sớm khi bạn đóng tài khoản không còn nghĩa vụ đối soát/tranh chấp.</li>
          <li><strong>Chứng từ giao dịch, hóa đơn VAT, đối soát Escrow:</strong> lưu tối thiểu 10 năm theo quy định bắt buộc của Luật Kế toán Việt Nam (không bị xóa ngay khi xóa tài khoản).</li>
          <li><strong>Nhật ký hành vi & kỹ thuật:</strong> dữ liệu phân tích hành vi xóa tự động theo cấu hình TTL (mặc định 180 ngày); nhật ký xem blog xóa sau 90 ngày; mã đặt lại mật khẩu hết hạn xóa sau 7 ngày.</li>
        </ul>
      </PolicyCard>

      <PolicyCard title="6. Quyền của Chủ thể dữ liệu (Điều 4–9 Luật 91/2025/QH15)">
        <p>Bạn có đầy đủ các quyền sau và có thể tự thực hiện trực tuyến tại <Link href="/dashboard/privacy" className="text-pgreen font-bold hover:underline">Trung tâm Quyền riêng tư (/dashboard/privacy)</Link>:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Quyền được biết, truy cập & nhận bản sao:</strong> xem và tải xuống toàn bộ dữ liệu cá nhân dưới định dạng JSON.</li>
          <li><strong>Quyền chỉnh sửa:</strong> cập nhật thông tin tài khoản, địa chỉ và cài đặt hiển thị bất cứ lúc nào.</li>
          <li><strong>Quyền rút lại sự đồng ý & phản đối/hạn chế xử lý:</strong> tắt cookie phân tích, rút đồng ý email marketing hoặc sử dụng AI mà không ảnh hưởng đến tính hợp pháp trước đó.</li>
          <li><strong>Quyền xóa dữ liệu ("Right to be forgotten"):</strong> yêu cầu xóa/ẩn danh hóa tài khoản, xóa ảnh KYC trên Cloudinary và dữ liệu không bắt buộc lưu theo luật kế toán.</li>
          <li><strong>Quyền khiếu nại & yêu cầu giải trình:</strong> gửi yêu cầu tới đầu mối DPO ({contact}). Thời hạn phản hồi tối đa 72 giờ kể từ khi tiếp nhận yêu cầu hợp lệ.</li>
        </ul>
      </PolicyCard>

      <PolicyCard title="7. Bảo mật kỹ thuật, Cookie, Dữ liệu trẻ em & Thay đổi chính sách">
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>Bảo mật:</strong> truyền tải mã hóa HTTPS/TLS; mật khẩu băm `bcrypt`; mã hóa AES-256-GCM cho khóa tích hợp, số CCCD và tài khoản ngân hàng lưu trữ; lưu trữ riêng tư với URL ký ngắn hạn cho ảnh KYC; nhật ký kiểm soát truy cập đối với quản trị viên.</li>
          <li><strong>Cookie:</strong> xem chi tiết tại <Link href="/policy/cookies" className="text-pgreen font-bold hover:underline">Chính sách Cookie</Link>. Hệ thống không bật cookie phân tích trước khi bạn đồng ý.</li>
          <li><strong>Trẻ em:</strong> nền tảng dành cho người từ đủ 16 tuổi trở lên. Mọi chiến dịch có nội dung/hình ảnh liên quan đến trẻ em phải có sự đồng ý hợp lệ của cha mẹ hoặc người giám hộ hợp pháp.</li>
          <li><strong>Cập nhật chính sách:</strong> khi có thay đổi về mục đích xử lý hoặc bên nhận dữ liệu, {brandName} sẽ thông báo rõ ràng (qua email/thông báo trên nền tảng) và yêu cầu bạn xác nhận đồng ý lại trước khi áp dụng cho các xử lý mới.</li>
        </ul>
      </PolicyCard>
    </PolicyShell>
  );
}
