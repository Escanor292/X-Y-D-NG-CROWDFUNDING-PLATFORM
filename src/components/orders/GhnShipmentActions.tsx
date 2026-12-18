"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ExternalLink, Loader2, PackageCheck, RefreshCw, Truck, XCircle } from "lucide-react";

type Province = { id: number; name: string };
type District = { id: number; name: string; provinceId: number };
type Ward = { code: string; name: string; districtId: number };
type LogEntry = { status: string; statusLabel: string; updatedAt: string };

interface GhnShipmentActionsProps {
  pledgeId: string;
  trackingNumber?: string | null;
  provider?: string | null;
  recipientName?: string | null;
  phone?: string | null;
  address?: string | null;
}

function formatTime(value: string) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });
}

export default function GhnShipmentActions({
  pledgeId,
  trackingNumber,
  provider,
  recipientName,
  phone,
  address,
}: GhnShipmentActionsProps) {
  const router = useRouter();
  const isGhnTracking = Boolean(trackingNumber) && Boolean(provider?.toLowerCase().includes("ghn"));
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [provinceId, setProvinceId] = useState(0);
  const [districtId, setDistrictId] = useState(0);
  const [wardCode, setWardCode] = useState("");
  const [weightGrams, setWeightGrams] = useState(500);
  const [optionsError, setOptionsError] = useState("");
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [creating, setCreating] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [carrierStatus, setCarrierStatus] = useState("");

  const loadMaster = async (query: string) => {
    setLoadingOptions(true);
    try {
      const res = await fetch(`/api/admin/shipping/ghn/master${query}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không tải được danh mục GHN");
      return data;
    } finally {
      setLoadingOptions(false);
    }
  };

  useEffect(() => {
    if (trackingNumber) return;
    loadMaster("")
      .then((data) => {
        setProvinces(data.provinces || []);
        setOptionsError("");
      })
      .catch((error: Error) => setOptionsError(error.message));
  }, [trackingNumber]);

  const changeProvince = async (value: number) => {
    setProvinceId(value);
    setDistrictId(0);
    setWardCode("");
    setDistricts([]);
    setWards([]);
    if (!value) return;
    try {
      const data = await loadMaster(`?provinceId=${value}`);
      setDistricts(data.districts || []);
      setOptionsError("");
    } catch (error) {
      setOptionsError(error instanceof Error ? error.message : "Không tải được quận/huyện GHN");
    }
  };

  const changeDistrict = async (value: number) => {
    setDistrictId(value);
    setWardCode("");
    setWards([]);
    if (!value) return;
    try {
      const data = await loadMaster(`?districtId=${value}`);
      setWards(data.wards || []);
      setOptionsError("");
    } catch (error) {
      setOptionsError(error instanceof Error ? error.message : "Không tải được phường/xã GHN");
    }
  };

  const createShipment = async () => {
    if (!districtId || !wardCode) {
      toast.error("Chọn quận/huyện và phường/xã nhận hàng trước.");
      return;
    }
    setCreating(true);
    try {
      const res = await fetch(`/api/orders/${pledgeId}/ghn`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toDistrictId: districtId, toWardCode: wardCode, weightGrams }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không tạo được vận đơn GHN");
      toast.success(data.message || "Đã tạo vận đơn GHN");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không tạo được vận đơn GHN");
    } finally {
      setCreating(false);
    }
  };

  const syncShipment = async () => {
    setSyncing(true);
    try {
      const res = await fetch(`/api/orders/${pledgeId}/ghn`, { method: "PATCH" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không đồng bộ được GHN");
      setLogs(Array.isArray(data.logs) ? data.logs : []);
      setCarrierStatus(data.carrierStatusLabel || "");
      toast.success(data.message || "Đã đồng bộ GHN");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không đồng bộ được GHN");
    } finally {
      setSyncing(false);
    }
  };

  const cancelShipment = async () => {
    if (!window.confirm(`Huỷ vận đơn GHN ${trackingNumber}? Huỷ để tránh bị tính phí.`)) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/orders/${pledgeId}/ghn`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không huỷ được vận đơn GHN");
      toast.success(data.message || "Đã huỷ vận đơn GHN");
      setLogs([]);
      setCarrierStatus("");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không huỷ được vận đơn GHN");
    } finally {
      setCancelling(false);
    }
  };

  if (trackingNumber && !isGhnTracking) return null;

  return (
    <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 space-y-4">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-700 text-white">
          <Truck className="h-4 w-4" />
        </span>
        <div>
          <h4 className="text-sm font-bold text-slate-900">Vận đơn Giao Hàng Nhanh</h4>
          <p className="text-[0.6875rem] text-slate-500">
            Tạo vận đơn thật và đồng bộ trạng thái từ GHN. Cần token, ShopId và người gửi trong{" "}
            <Link href="/dashboard/admin/van-chuyen" className="font-semibold text-emerald-700 hover:underline">
              Admin → Vận chuyển
            </Link>
            .
          </p>
        </div>
      </div>

      {isGhnTracking ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-4 py-3">
            <div className="text-sm">
              <span className="text-slate-500">Mã vận đơn GHN: </span>
              <span className="font-mono font-bold text-slate-900">{trackingNumber}</span>
              {carrierStatus ? <span className="ml-2 text-xs font-semibold text-emerald-700">{carrierStatus}</span> : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={syncShipment}
                disabled={syncing}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                {syncing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                Đồng bộ trạng thái GHN
              </button>
              <button
                type="button"
                onClick={cancelShipment}
                disabled={cancelling}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-60"
              >
                {cancelling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <XCircle className="h-3.5 w-3.5" />}
                Huỷ vận đơn GHN
              </button>
            </div>
          </div>

          {logs.length > 0 ? (
            <ol className="space-y-2 rounded-xl bg-white px-4 py-3">
              {logs.map((entry, index) => (
                <li key={`${entry.status}-${entry.updatedAt}-${index}`} className="flex items-start gap-2 text-xs">
                  <PackageCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span className="font-semibold text-slate-800">{entry.statusLabel}</span>
                  <span className="ml-auto text-slate-400">{formatTime(entry.updatedAt)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-[0.6875rem] text-slate-500">
              Bấm đồng bộ để lấy các mốc hành trình GHN đã ghi nhận.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {!phone || !address ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              Đơn thiếu số điện thoại hoặc địa chỉ nhận hàng nên GHN không nhận tạo vận đơn.
            </p>
          ) : null}
          <p className="text-xs text-slate-600">
            Người nhận: <strong>{recipientName || "—"}</strong> · {phone || "chưa có SĐT"} · {address || "chưa có địa chỉ"}
          </p>

          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block text-[0.625rem] font-bold uppercase tracking-wider text-slate-400">
              Tỉnh/Thành GHN
              <select
                value={provinceId || ""}
                onChange={(e) => changeProvince(Number(e.target.value) || 0)}
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-2 text-xs font-semibold normal-case tracking-normal text-slate-800"
              >
                <option value="">Chọn tỉnh/thành</option>
                {provinces.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-[0.625rem] font-bold uppercase tracking-wider text-slate-400">
              Quận/Huyện GHN
              <select
                value={districtId || ""}
                onChange={(e) => changeDistrict(Number(e.target.value) || 0)}
                disabled={!provinceId}
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-2 text-xs font-semibold normal-case tracking-normal text-slate-800 disabled:opacity-50"
              >
                <option value="">Chọn quận/huyện</option>
                {districts.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-[0.625rem] font-bold uppercase tracking-wider text-slate-400">
              Phường/Xã GHN
              <select
                value={wardCode}
                onChange={(e) => setWardCode(e.target.value)}
                disabled={!districtId}
                className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-white px-2 text-xs font-semibold normal-case tracking-normal text-slate-800 disabled:opacity-50"
              >
                <option value="">Chọn phường/xã</option>
                {wards.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {loadingOptions ? (
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang tải danh mục GHN…
            </p>
          ) : null}
          {optionsError ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
              {optionsError}{" "}
              <Link href="/dashboard/admin/van-chuyen" className="inline-flex items-center gap-1 font-bold underline">
                Mở cấu hình GHN <ExternalLink className="h-3 w-3" />
              </Link>
            </p>
          ) : null}

          <div className="flex flex-wrap items-end gap-3">
            <label className="block text-[0.625rem] font-bold uppercase tracking-wider text-slate-400">
              Khối lượng (gram)
              <input
                value={weightGrams}
                onChange={(e) => setWeightGrams(Number(e.target.value.replace(/\D/g, "")) || 0)}
                className="mt-1.5 h-10 w-28 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800"
              />
            </label>
            <button
              type="button"
              onClick={createShipment}
              disabled={creating || !districtId || !wardCode || !phone || !address}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Truck className="h-3.5 w-3.5" />}
              Tạo vận đơn GHN
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
