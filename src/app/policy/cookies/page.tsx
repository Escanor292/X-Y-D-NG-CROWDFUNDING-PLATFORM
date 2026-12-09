import Link from "next/link";
import { PolicyCard, PolicyShell } from "@/components/policy/PolicyShell";

export default function CookiesPolicyPage() {
  return (
    <PolicyShell
      title="Chính sách Cookie & Theo dõi"
      subtitle="Phiên bản 2.0 — Tuân thủ Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15 và Nghị định 356/2025/NĐ-CP."
    >
      <PolicyCard title="1. Cookie thiết yếu (Luôn bật)">
        <p>
          Các cookie và bộ nhớ trình duyệt này bắt buộc để nền tảng hoạt động an toàn, không thể tắt:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li><code>authjs.session-token</code> / <code>__Secure-authjs.session-token</code>: duy trì phiên đăng nhập bảo mật.</li>
          <li><code>tute-locale</code>, <code>tute-theme</code>: ghi nhớ ngôn ngữ hiển thị (VI/EN) và giao diện sáng/tối.</li>
          <li><code>tutefund-product-analytics-consent-v1</code>: lưu lựa chọn đồng ý hoặc từ chối cookie phân tích của bạn.</li>
        </ul>
      </PolicyCard>

      <PolicyCard title="2. Cookie phân tích & đo lường (Chỉ bật khi bạn đồng ý — Opt-in)">
        <p>
          Nhóm này <strong>bị chặn mặc định</strong> và chỉ hoạt động sau khi bạn bấm chấp thuận trên Cookie Banner hoặc trong Trung tâm Quyền riêng tư:
        </p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>Thống kê hành vi nội bộ (`/api/public/analytics`):</strong> đo lượt xem trang và hiệu quả giao diện (xóa tự động theo TTL, mặc định 180 ngày).</li>
          <li><strong>Google Analytics 4 (`_ga`, `_ga_*`):</strong> đo lưu lượng truy cập ẩn danh khi quản trị viên cấu hình mã đo lường.</li>
        </ul>
      </PolicyCard>

      <PolicyCard title="3. Thay đổi hoặc rút lại đồng ý Cookie">
        <p>
          Bạn có thể thay đổi hoặc rút lại sự đồng ý cookie phân tích bất kỳ lúc nào tại{" "}
          <Link href="/dashboard/privacy" className="text-pgreen font-bold hover:underline">
            Trung tâm Quyền riêng tư (/dashboard/privacy)
          </Link>{" "}
          hoặc bấm nút <strong>Cài đặt Cookie</strong> ở chân trang.
        </p>
      </PolicyCard>
    </PolicyShell>
  );
}
