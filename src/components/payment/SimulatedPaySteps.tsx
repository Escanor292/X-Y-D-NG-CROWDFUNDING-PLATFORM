"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SimulatedPaySteps({
  pledgeId,
  qrUrl,
  onDone,
}: {
  pledgeId: string;
  qrUrl?: string | null;
  onDone?: (confirmationUrl: string) => void;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/payments/simulate-settle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pledgeId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Không ghi nhận được thanh toán.");
      if (onDone) onDone(data.confirmationUrl);
      else if (data.confirmationUrl) router.push(data.confirmationUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không ghi nhận được thanh toán.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 rounded-3xl border border-amber-200 bg-amber-50 p-4">
      <p className="text-sm font-semibold text-amber-950">
        Đang bật chế độ mô phỏng. Nền tảng chỉ nhận chuyển khoản ngân hàng bằng VietQR. Không có tiền thật bị trừ.
      </p>
      {qrUrl ? (
        <img src={qrUrl} alt="Mã VietQR mô phỏng" className="mx-auto w-56 rounded-2xl border bg-white p-2" />
      ) : null}
      <button
        type="button"
        disabled={busy}
        onClick={confirm}
        className="h-11 w-full rounded-2xl bg-[#1C432B] text-sm font-bold text-white disabled:opacity-60"
      >
        {busy ? "Đang ghi nhận..." : "Xác nhận đã chuyển khoản"}
      </button>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
