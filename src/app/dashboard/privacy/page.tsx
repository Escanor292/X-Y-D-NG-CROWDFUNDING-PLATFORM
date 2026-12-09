"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { Download, Loader2, ShieldCheck, Trash2, AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { getProductAnalyticsConsent, setProductAnalyticsConsent } from "@/lib/analytics-client";

type ConsentItem = {
  id: string;
  purpose: string;
  policyVersion: string;
  granted: boolean;
  createdAt: string;
  revokedAt: string | null;
};

const PURPOSE_LABELS: Record<string, { title: string; desc: string; toggleable?: boolean }> = {
  ANALYTICS_COOKIE: {
    title: "Cookie phân tích & đo lường (GA4 / thống kê hành vi)",
    desc: "Tắt mặc định. Bạn có thể bật hoặc rút đồng ý bất kỳ lúc nào.",
    toggleable: true,
  },
  MARKETING_EMAIL: {
    title: "Email thông báo chiến dịch & bản tin",
    desc: "Nhận email giới thiệu chiến dịch nổi bật (không ảnh hưởng email giao dịch bắt buộc).",
    toggleable: true,
  },
  AI_CROSS_BORDER: {
    title: "Trợ lý AI (xử lý qua nhà cung cấp AI nước ngoài)",
    desc: "Hệ thống tự động che email/SĐT/CCCD trước khi gửi; bạn có thể rút đồng ý nếu không muốn dùng AI.",
    toggleable: true,
  },
  TERMS_PRIVACY: {
    title: "Điều khoản sử dụng & Chính sách bảo vệ dữ liệu cá nhân",
    desc: "Căn cứ vận hành tài khoản cơ bản.",
  },
  EKYC_BIOMETRIC: {
    title: "Định danh eKYC & dữ liệu sinh trắc học",
    desc: "Phục vụ xác minh danh tính Creator trước khi gọi vốn công khai.",
  },
  CHECKOUT_FULFILLMENT: {
    title: "Xử lý đơn hàng & giao nhận (Creator / GHN)",
    desc: "Chia sẻ thông tin liên hệ và địa chỉ để thực hiện cam kết quà tặng.",
  },
};

export default function PrivacyCenterPage() {
  const { status } = useSession();
  const [loading, setLoading] = useState(true);
  const [policyVersion, setPolicyVersion] = useState("2.0-2026-01-01");
  const [latest, setLatest] = useState<Record<string, ConsentItem>>({});
  const [history, setHistory] = useState<ConsentItem[]>([]);
  const [analyticsOn, setAnalyticsOn] = useState(false);
  const [busyPurpose, setBusyPurpose] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [deleteReason, setDeleteReason] = useState("");
  const [deleting, setDeleting] = useState(false);

  const loadConsents = async () => {
    setLoading(true);
    try {
      setAnalyticsOn(getProductAnalyticsConsent());
      const res = await fetch("/api/me/consents", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setPolicyVersion(data.policyVersion || "2.0-2026-01-01");
        setLatest(data.latest || {});
        setHistory(Array.isArray(data.history) ? data.history : []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (status === "authenticated") {
      void loadConsents();
    } else if (status === "unauthenticated") {
      setAnalyticsOn(getProductAnalyticsConsent());
      setLoading(false);
    }
  }, [status]);

  const toggleConsent = async (purpose: string, nextGranted: boolean) => {
    setBusyPurpose(purpose);
    try {
      if (purpose === "ANALYTICS_COOKIE") {
        setProductAnalyticsConsent(nextGranted);
        setAnalyticsOn(nextGranted);
      }
      const res = await fetch("/api/me/consents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purpose, granted: nextGranted }),
      });
      if (!res.ok) throw new Error("Không cập nhật được trạng thái đồng ý.");
      toast.success(nextGranted ? "Đã bật đồng ý." : "Đã rút lại sự đồng ý.");
      if (status === "authenticated") await loadConsents();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Lỗi cập nhật.");
    } finally {
      setBusyPurpose("");
    }
  };

  const handleDeleteAccount = async () => {
    if (confirmText !== "XOA TAI KHOAN") {
      toast.error('Vui lòng nhập chính xác "XOA TAI KHOAN".');
      return;
    }
    setDeleting(true);
    try {
      const res = await fetch("/api/me/delete-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: confirmText, reason: deleteReason }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Không thể xóa tài khoản.");
      toast.success("Đã xóa và ẩn danh hóa dữ liệu tài khoản.");
      await signOut({ callbackUrl: "/" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Lỗi xóa tài khoản.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 pb-28 space-y-8">
      <header className="space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
          <ShieldCheck size={14} /> Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15
        </div>
        <h1 className="font-display text-3xl font-black text-gray-900">Trung tâm Quyền riêng tư & Dữ liệu cá nhân</h1>
        <p className="text-sm text-gray-600">
          Quản lý sự đồng ý, tải bản sao dữ liệu cá nhân và thực hiện quyền xóa dữ liệu theo{" "}
          <Link href="/policy/privacy" className="font-semibold text-pgreen underline">
            Chính sách Bảo vệ Dữ liệu Cá nhân (v{policyVersion})
          </Link>
          .
        </p>
      </header>

      <section className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-black text-gray-900">1. Quản lý & Rút lại sự đồng ý (Consent)</h2>
        {loading ? (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Đang tải trạng thái...
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {(["ANALYTICS_COOKIE", "MARKETING_EMAIL", "AI_CROSS_BORDER"] as const).map((purpose) => {
              const meta = PURPOSE_LABELS[purpose];
              const isGranted =
                purpose === "ANALYTICS_COOKIE"
                  ? analyticsOn
                  : Boolean(latest[purpose]?.granted);
              return (
                <div key={purpose} className="flex flex-wrap items-center justify-between gap-4 py-3.5">
                  <div className="max-w-xl">
                    <p className="text-sm font-bold text-gray-900">{meta.title}</p>
                    <p className="text-xs text-gray-500">{meta.desc}</p>
                  </div>
                  <button
                    type="button"
                    disabled={busyPurpose === purpose || (purpose !== "ANALYTICS_COOKIE" && status !== "authenticated")}
                    onClick={() => toggleConsent(purpose, !isGranted)}
                    className={`rounded-xl px-4 py-2 text-xs font-bold transition disabled:opacity-50 ${
                      isGranted
                        ? "border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                        : "border border-gray-300 bg-gray-50 text-gray-700 hover:bg-gray-100"
                    }`}
                  >
                    {busyPurpose === purpose ? "Đang lưu..." : isGranted ? "Đang bật — Bấm để rút" : "Đang tắt — Bấm để bật"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {status === "authenticated" ? (
        <>
          <section className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-lg font-black text-gray-900">2. Quyền truy cập & Tải bản sao dữ liệu (Portability)</h2>
            <p className="text-sm text-gray-600">
              Tải xuống toàn bộ dữ liệu cá nhân của bạn (hồ sơ, địa chỉ, tóm tắt KYC, lịch sử ủng hộ, tài khoản ngân hàng đã lưu dạng che số và lịch sử đồng ý) dưới định dạng JSON.
            </p>
            <a
              href="/api/me/data-export"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
            >
              <Download size={16} /> Tải bản sao dữ liệu (.json)
            </a>
          </section>

          <section className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm space-y-3">
            <h2 className="text-lg font-black text-gray-900">3. Lịch sử bằng chứng đồng ý đã ghi nhận</h2>
            {history.length === 0 ? (
              <p className="text-xs text-gray-500">Chưa có bản ghi đồng ý nào.</p>
            ) : (
              <div className="max-h-56 overflow-y-auto divide-y divide-gray-100 text-xs">
                {history.map((item) => (
                  <div key={item.id} className="flex items-center justify-between py-2 gap-3">
                    <div>
                      <span className="font-bold text-gray-800">{PURPOSE_LABELS[item.purpose]?.title || item.purpose}</span>
                      <span className="ml-2 text-gray-400">v{item.policyVersion}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={item.granted ? "text-emerald-700 font-semibold inline-flex items-center gap-1" : "text-rose-600 font-semibold"}>
                        {item.granted ? <><CheckCircle2 size={12} /> Đồng ý</> : "Đã rút"}
                      </span>
                      <span className="text-gray-400">{new Date(item.createdAt).toLocaleString("vi-VN")}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-rose-200 bg-rose-50/50 p-6 shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 text-rose-600 shrink-0" size={20} />
              <div className="space-y-1">
                <h2 className="text-lg font-black text-rose-900">4. Quyền xóa dữ liệu & Đóng tài khoản</h2>
                <p className="text-xs leading-relaxed text-rose-800">
                  Hành động này sẽ <strong>xóa vĩnh viễn</strong> hồ sơ KYC/ảnh CCCD trên Cloudinary, địa chỉ, tài khoản ngân hàng đã lưu, cài đặt AI cá nhân và <strong>ẩn danh hóa</strong> tài khoản của bạn. Chứng từ tài chính/hóa đơn VAT tối thiểu vẫn được lưu theo nghĩa vụ bắt buộc của Luật Kế toán Việt Nam.
                </p>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                placeholder="Lý do xóa (không bắt buộc)"
                className="rounded-xl border border-rose-200 bg-white px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder='Nhập "XOA TAI KHOAN" để xác nhận'
                className="rounded-xl border border-rose-300 bg-white px-3.5 py-2.5 text-sm font-mono"
              />
            </div>
            <button
              type="button"
              disabled={deleting || confirmText !== "XOA TAI KHOAN"}
              onClick={handleDeleteAccount}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
              Xác nhận xóa tài khoản & dữ liệu cá nhân
            </button>
          </section>
        </>
      ) : (
        <section className="rounded-3xl border border-gray-200 bg-white p-6 text-sm text-gray-600">
          Vui lòng{" "}
          <Link href="/auth/login?callbackUrl=/dashboard/privacy" className="font-bold text-pgreen underline">
            đăng nhập
          </Link>{" "}
          để tải bản sao dữ liệu cá nhân, xem lịch sử đồng ý hoặc thực hiện quyền xóa tài khoản.
        </section>
      )}
    </main>
  );
}
