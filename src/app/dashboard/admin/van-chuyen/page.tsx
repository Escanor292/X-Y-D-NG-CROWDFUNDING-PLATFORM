"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Loader2, MapPin, PackageCheck, PlugZap, Save, Truck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SecretKeyInput } from "@/components/ui/secret-key-input";
import { useBrandName } from "@/i18n";

type GhnForm = {
  enabled: boolean;
  shopId: string;
  fromDistrictId: number;
  fromWardCode: string;
  fromName: string;
  fromPhone: string;
  fromAddress: string;
  serviceType: "STANDARD" | "EXPRESS";
  defaultWeightGrams: number;
  allowFallbackFee: boolean;
  hasToken: boolean;
  tokenHint: string;
  storedToken?: string;
  tokenSource: "database" | "environment" | "missing";
  usable: boolean;
  shopIdFromEnv: boolean;
  tokenFromEnv: boolean;
};

const EMPTY: GhnForm = {
  enabled: false,
  shopId: "",
  fromDistrictId: 1442,
  fromWardCode: "20101",
  fromName: "",
  fromPhone: "",
  fromAddress: "",
  serviceType: "STANDARD",
  defaultWeightGrams: 500,
  allowFallbackFee: true,
  hasToken: false,
  tokenHint: "",
  tokenSource: "missing",
  usable: false,
  shopIdFromEnv: false,
  tokenFromEnv: false,
};

function Switch({ on, label, hint, onClick }: { on: boolean; label: string; hint: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className="flex w-full items-start justify-between gap-4 rounded-2xl border border-gray-100 px-4 py-3 text-left"
    >
      <span>
        <span className="block text-sm font-semibold text-gray-800">{label}</span>
        <span className="mt-0.5 block text-[0.6875rem] text-gray-500">{hint}</span>
      </span>
      <span className={`relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition ${on ? "bg-emerald-600" : "bg-gray-300"}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${on ? "left-6" : "left-1"}`} />
      </span>
    </button>
  );
}

export default function AdminShippingPage() {
  const brandName = useBrandName();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [token, setToken] = useState("");
  const [testResult, setTestResult] = useState("");
  const [form, setForm] = useState<GhnForm>(EMPTY);

  const apply = (data: Partial<GhnForm>) => {
    setForm({ ...EMPTY, ...data });
    setToken(data.storedToken || "");
  };

  useEffect(() => {
    fetch("/api/admin/shipping/ghn", { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Không tải được cấu hình GHN");
        apply(data);
      })
      .catch((error: Error) => toast.error(error.message))
      .finally(() => setLoading(false));
  }, []);

  const save = async (extra?: { clearToken?: boolean }) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/shipping/ghn", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled: form.enabled,
          shopId: form.shopId,
          fromDistrictId: form.fromDistrictId,
          fromWardCode: form.fromWardCode,
          fromName: form.fromName,
          fromPhone: form.fromPhone,
          fromAddress: form.fromAddress,
          serviceType: form.serviceType,
          defaultWeightGrams: form.defaultWeightGrams,
          allowFallbackFee: form.allowFallbackFee,
          ...(token.trim() ? { token: token.trim() } : {}),
          ...extra,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không lưu được cấu hình GHN");
      apply(data);
      toast.success("Đã lưu cấu hình GHN");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không lưu được cấu hình GHN");
    } finally {
      setSaving(false);
    }
  };

  const test = async () => {
    setTesting(true);
    setTestResult("");
    try {
      const res = await fetch("/api/admin/shipping/ghn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weightGrams: form.defaultWeightGrams }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || "GHN không phản hồi");
      setTestResult(
        `GHN báo phí ${Number(data.fee).toLocaleString("vi-VN")}đ cho ${form.serviceType === "EXPRESS" ? "hỏa tốc" : "tiêu chuẩn"}, quận ${data.fromDistrictId} → ${data.toDistrictId}.`,
      );
      toast.success("Token và ShopId dùng được");
    } catch (error) {
      const message = error instanceof Error ? error.message : "GHN không phản hồi";
      setTestResult(message);
      toast.error(message);
    } finally {
      setTesting(false);
    }
  };

  const sourceLabel =
    form.tokenSource === "database"
      ? `Đang dùng token lưu trong cơ sở dữ liệu (${form.tokenHint})`
      : form.tokenSource === "environment"
        ? "Đang dùng token từ biến môi trường GHN_API_TOKEN"
        : "Chưa có token GHN";

  return (
    <div className="min-h-screen bg-slate-50/50 px-6 py-12">
      <div className="mx-auto max-w-3xl space-y-8">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1 text-[0.625rem] font-black uppercase tracking-widest text-gray-500">
            <Truck size={12} /> Vận chuyển
          </div>
          <h1 className="text-4xl font-black tracking-tight text-gray-900">Thiết lập Giao Hàng Nhanh</h1>
          <p className="mt-2 text-gray-500">
            Token, ShopId và điểm lấy hàng dùng để tính phí, tạo vận đơn thật và đồng bộ trạng thái giao hàng. Token chỉ lưu trong cơ sở dữ liệu.
          </p>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 text-gray-400">
            <Loader2 className="h-5 w-5 animate-spin" /> Đang tải…
          </div>
        ) : (
          <>
            <div className={`flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${form.usable ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
              {form.usable ? <PackageCheck className="mt-0.5 h-4 w-4" /> : <AlertTriangle className="mt-0.5 h-4 w-4" />}
              <div>
                <p className="font-semibold">
                  {form.usable ? "Đang gọi GHN thật khi tính phí." : "Chưa gọi GHN thật — phí đang là con số tạm tính."}
                </p>
                <p className="mt-0.5 text-xs opacity-80">
                  {sourceLabel}
                  {form.shopId ? ` · ShopId ${form.shopId}` : " · chưa có ShopId"}
                  {form.enabled ? "" : " · công tắc GHN đang tắt"}
                </p>
              </div>
            </div>

            <div className="space-y-3 rounded-4xl border border-gray-100 bg-white p-8 shadow-sm">
              <div className="text-lg font-black text-gray-900">Bật / tắt</div>
              <Switch
                on={form.enabled}
                label="Dùng GHN thật để tính phí"
                hint="Tắt thì mọi đơn dùng bảng phí ước tính, không gọi ra ngoài."
                onClick={() => setForm({ ...form, enabled: !form.enabled })}
              />
              <Switch
                on={form.allowFallbackFee}
                label="GHN lỗi thì vẫn cho đặt hàng"
                hint="Bật: rơi về phí ước tính. Tắt: báo lỗi và chặn thanh toán khi không lấy được phí."
                onClick={() => setForm({ ...form, allowFallbackFee: !form.allowFallbackFee })}
              />
            </div>

            <div className="space-y-4 rounded-4xl border border-gray-100 bg-white p-8 shadow-sm">
              <div className="flex items-center gap-2">
                <PlugZap className="h-5 w-5 text-emerald-600" />
                <div className="text-lg font-black text-gray-900">Kết nối GHN</div>
              </div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                Token
                <div className="mt-2">
                  <SecretKeyInput
                    className="h-11 normal-case tracking-normal"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    placeholder={form.hasToken ? `Giữ token hiện tại ${form.tokenHint}` : "Dán token GHN"}
                  />
                </div>
              </label>
              <p className="text-xs text-gray-500">{sourceLabel}. Để trống ô này nếu không đổi token.</p>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                ShopId
                <Input
                  className="mt-2 h-11 normal-case tracking-normal"
                  value={form.shopId}
                  onChange={(e) => setForm({ ...form, shopId: e.target.value })}
                  placeholder="123456"
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                  Quận/huyện lấy hàng (DistrictID)
                  <Input
                    className="mt-2 h-11 normal-case tracking-normal"
                    value={String(form.fromDistrictId)}
                    onChange={(e) => setForm({ ...form, fromDistrictId: Number(e.target.value.replace(/\D/g, "")) || 0 })}
                    placeholder="1442"
                  />
                </label>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                  Phường/xã lấy hàng (WardCode)
                  <Input
                    className="mt-2 h-11 normal-case tracking-normal"
                    value={form.fromWardCode}
                    onChange={(e) => setForm({ ...form, fromWardCode: e.target.value })}
                    placeholder="20101"
                  />
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                  Loại dịch vụ
                  <select
                    value={form.serviceType}
                    onChange={(e) => setForm({ ...form, serviceType: e.target.value === "EXPRESS" ? "EXPRESS" : "STANDARD" })}
                    className="mt-2 h-11 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold normal-case tracking-normal text-gray-800"
                  >
                    <option value="STANDARD">Tiêu chuẩn</option>
                    <option value="EXPRESS">Hỏa tốc</option>
                  </select>
                </label>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                  Khối lượng mặc định (gram)
                  <Input
                    className="mt-2 h-11 normal-case tracking-normal"
                    value={String(form.defaultWeightGrams)}
                    onChange={(e) => setForm({ ...form, defaultWeightGrams: Number(e.target.value.replace(/\D/g, "")) || 0 })}
                    placeholder="500"
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => save()} disabled={saving} className="h-11 bg-emerald-700 hover:bg-emerald-800">
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                  Lưu cấu hình
                </Button>
                <Button type="button" variant="outline" onClick={test} disabled={testing} className="h-11">
                  {testing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlugZap className="mr-2 h-4 w-4" />}
                  Kiểm tra kết nối
                </Button>
                <Button type="button" variant="outline" onClick={() => save({ clearToken: true })} disabled={saving || !form.hasToken} className="h-11">
                  <Trash2 className="mr-2 h-4 w-4" />
                  Xoá token đã lưu
                </Button>
              </div>
              {testResult ? <p className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-gray-700">{testResult}</p> : null}
            </div>

            <div className="space-y-4 rounded-4xl border border-gray-100 bg-white p-8 shadow-sm">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-emerald-600" />
                <div className="text-lg font-black text-gray-900">Người gửi trên vận đơn</div>
              </div>
              <p className="text-xs text-gray-500">Ba trường này bắt buộc khi tạo vận đơn thật; thiếu thì nút tạo vận đơn sẽ báo lỗi.</p>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                Tên người gửi
                <Input className="mt-2 h-11 normal-case tracking-normal" value={form.fromName} onChange={(e) => setForm({ ...form, fromName: e.target.value })} placeholder={brandName} />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                  Số điện thoại
                  <Input className="mt-2 h-11 normal-case tracking-normal" value={form.fromPhone} onChange={(e) => setForm({ ...form, fromPhone: e.target.value })} placeholder="09xxxxxxxx" />
                </label>
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
                  Địa chỉ lấy hàng
                  <Input className="mt-2 h-11 normal-case tracking-normal" value={form.fromAddress} onChange={(e) => setForm({ ...form, fromAddress: e.target.value })} placeholder="Số nhà, đường, phường…" />
                </label>
              </div>
              <Button onClick={() => save()} disabled={saving} variant="outline" className="h-11">
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Lưu người gửi
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
