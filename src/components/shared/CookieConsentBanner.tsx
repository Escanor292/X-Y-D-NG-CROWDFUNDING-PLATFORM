"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck, SlidersHorizontal, X } from "lucide-react";
import {
  getProductAnalyticsConsentState,
  OPEN_COOKIE_SETTINGS_EVENT,
  setProductAnalyticsConsent,
} from "@/lib/analytics-client";
import { useBrandName } from "@/i18n";

export function CookieConsentBanner() {
  const brandName = useBrandName();
  const [visible, setVisible] = useState(false);
  const [customize, setCustomize] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(false);

  useEffect(() => {
    const state = getProductAnalyticsConsentState();
    if (state === "unset") {
      setVisible(true);
    } else {
      setAnalyticsEnabled(state === "granted");
    }

    const onOpen = () => {
      const current = getProductAnalyticsConsentState();
      setAnalyticsEnabled(current === "granted");
      setCustomize(true);
      setVisible(true);
    };
    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
  }, []);

  const persistChoice = (granted: boolean) => {
    setProductAnalyticsConsent(granted);
    setAnalyticsEnabled(granted);
    setVisible(false);
    setCustomize(false);
    void fetch("/api/me/consents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ purpose: "ANALYTICS_COOKIE", granted }),
    }).catch(() => undefined);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Cài đặt Cookie và Quyền riêng tư"
      className="fixed bottom-4 left-4 right-4 z-[60] mx-auto max-w-3xl rounded-2xl border border-emerald-200 bg-white/95 p-5 shadow-2xl backdrop-blur dark:border-slate-700 dark:bg-slate-900/95"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 rounded-xl bg-emerald-50 p-2 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
            <ShieldCheck size={20} />
          </div>
          <div className="space-y-1 text-sm">
            <p className="font-bold text-gray-900 dark:text-white">
              Quyền riêng tư & Cookie (Luật BVDLCN 91/2025/QH15)
            </p>
            <p className="text-xs leading-relaxed text-gray-600 dark:text-slate-300">
              {brandName} chỉ sử dụng cookie thiết yếu để đăng nhập và bảo mật. Cookie phân tích (thống kê hành vi & GA4) bị <strong>tắt mặc định</strong> và chỉ hoạt động khi bạn đồng ý. Xem{" "}
              <Link href="/policy/privacy" className="font-semibold text-emerald-700 underline dark:text-emerald-400">
                Chính sách bảo mật
              </Link>{" "}
              và{" "}
              <Link href="/policy/cookies" className="font-semibold text-emerald-700 underline dark:text-emerald-400">
                Chính sách Cookie
              </Link>
              .
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => persistChoice(false)}
          aria-label="Đóng và chỉ dùng cookie thiết yếu"
          className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-slate-800"
        >
          <X size={16} />
        </button>
      </div>

      {customize && (
        <div className="mt-4 space-y-2 rounded-xl border border-gray-100 bg-gray-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-800/60">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-gray-900 dark:text-white">Cookie thiết yếu (Bắt buộc)</p>
              <p className="text-gray-500 dark:text-slate-400">Phiên đăng nhập, bảo mật CSRF, ngôn ngữ và giao diện.</p>
            </div>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              Luôn bật
            </span>
          </div>
          <label className="flex cursor-pointer items-center justify-between gap-3 border-t border-gray-200 pt-2 dark:border-slate-700">
            <div>
              <p className="font-semibold text-gray-900 dark:text-white">Cookie phân tích & đo lường</p>
              <p className="text-gray-500 dark:text-slate-400">Thống kê lượt xem trang nội bộ và Google Analytics 4.</p>
            </div>
            <input
              type="checkbox"
              checked={analyticsEnabled}
              onChange={(e) => setAnalyticsEnabled(e.target.checked)}
              className="h-4 w-4 accent-emerald-600"
            />
          </label>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => setCustomize((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <SlidersHorizontal size={14} />
          {customize ? "Ẩn tùy chỉnh" : "Tùy chỉnh"}
        </button>
        <button
          type="button"
          onClick={() => persistChoice(false)}
          className="rounded-xl border border-gray-300 px-3.5 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-100 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800"
        >
          Chỉ cookie thiết yếu
        </button>
        {customize ? (
          <button
            type="button"
            onClick={() => persistChoice(analyticsEnabled)}
            className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
          >
            Lưu lựa chọn
          </button>
        ) : (
          <button
            type="button"
            onClick={() => persistChoice(true)}
            className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
          >
            Chấp nhận tất cả
          </button>
        )}
      </div>
    </div>
  );
}
