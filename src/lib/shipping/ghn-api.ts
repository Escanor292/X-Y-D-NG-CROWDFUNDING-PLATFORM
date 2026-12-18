/**
 * GHN Open API — master data, tạo vận đơn, tra cứu trạng thái.
 *
 * Toàn bộ hàm đọc token/shop từ `ghn_settings` (hoặc env dự phòng) qua getGhnRuntimeConfig,
 * nên chỉ cần admin nhập khoá ở /dashboard/admin/van-chuyen là chạy.
 */

import { cacheGet, cacheSet } from "@/lib/redis-cache";
import { getGhnRuntimeConfig } from "./ghn-settings";

/** Mặc định chạy production. Đổi bằng env GHN_API_BASE_URL (vd. dev-online-gateway.ghn.vn) khi cần staging. */
export const GHN_API_BASE = (
  process.env.GHN_API_BASE_URL || "https://online-gateway.ghn.vn/shiip/public-api"
).replace(/\/$/, "");
const GHN_BASE = GHN_API_BASE;
const MASTER_TTL_SECONDS = 60 * 60 * 12;
const REQUEST_TIMEOUT_MS = 12_000;

export class GhnApiError extends Error {
  constructor(message: string, readonly status = 502) {
    super(message);
  }
}

type GhnEnvelope<T> = {
  code?: number;
  message?: string;
  data?: T;
};

async function ghnFetch<T>(
  path: string,
  options: { method?: "GET" | "POST"; token: string; shopId?: string; body?: unknown },
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${GHN_BASE}${path}`, {
      method: options.method || "GET",
      headers: {
        "Content-Type": "application/json",
        Token: options.token,
        ...(options.shopId ? { ShopId: options.shopId } : {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    throw new GhnApiError(
      error instanceof Error && error.name === "TimeoutError"
        ? "GHN không phản hồi trong 12 giây."
        : "Không kết nối được tới GHN.",
    );
  }

  const payload = (await response.json().catch(() => null)) as GhnEnvelope<T> | null;
  if (!response.ok || !payload) {
    throw new GhnApiError(payload?.message || `GHN trả về HTTP ${response.status}.`);
  }
  if (typeof payload.code === "number" && payload.code !== 200) {
    throw new GhnApiError(payload.message || `GHN báo lỗi mã ${payload.code}.`);
  }
  if (payload.data === undefined || payload.data === null) {
    throw new GhnApiError(payload.message || "GHN không trả dữ liệu.");
  }
  return payload.data;
}

async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = await cacheGet<T>(key).catch(() => null);
  if (hit !== null) return hit;
  const fresh = await load();
  await cacheSet(key, fresh, MASTER_TTL_SECONDS).catch(() => undefined);
  return fresh;
}

async function requireToken(): Promise<string> {
  const runtime = await getGhnRuntimeConfig();
  if (!runtime.token) {
    throw new GhnApiError("Chưa có token GHN. Nhập token ở Admin → Vận chuyển.", 400);
  }
  return runtime.token;
}

// ── Master data ─────────────────────────────────────────────────────────────

export type GhnProvince = { id: number; name: string };
export type GhnDistrict = { id: number; name: string; provinceId: number };
export type GhnWard = { code: string; name: string; districtId: number };

export async function listGhnProvinces(): Promise<GhnProvince[]> {
  return cached("cfvn:ghn:provinces", async () => {
    const token = await requireToken();
    const data = await ghnFetch<Array<{ ProvinceID: number; ProvinceName: string }>>(
      "/master-data/province",
      { token },
    );
    return data
      .map((item) => ({ id: Number(item.ProvinceID), name: String(item.ProvinceName) }))
      .sort((a, b) => a.name.localeCompare(b.name, "vi"));
  });
}

export async function listGhnDistricts(provinceId: number): Promise<GhnDistrict[]> {
  return cached(`cfvn:ghn:districts:${provinceId}`, async () => {
    const token = await requireToken();
    const data = await ghnFetch<Array<{ DistrictID: number; DistrictName: string; ProvinceID: number }>>(
      `/master-data/district?province_id=${encodeURIComponent(String(provinceId))}`,
      { token },
    );
    return data
      .map((item) => ({
        id: Number(item.DistrictID),
        name: String(item.DistrictName),
        provinceId: Number(item.ProvinceID),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, "vi"));
  });
}

export async function listGhnWards(districtId: number): Promise<GhnWard[]> {
  return cached(`cfvn:ghn:wards:${districtId}`, async () => {
    const token = await requireToken();
    const data = await ghnFetch<Array<{ WardCode: string; WardName: string; DistrictID: number }>>(
      `/master-data/ward?district_id=${encodeURIComponent(String(districtId))}`,
      { token },
    );
    return data
      .map((item) => ({
        code: String(item.WardCode),
        name: String(item.WardName),
        districtId: Number(item.DistrictID),
      }))
      .sort((a, b) => a.name.localeCompare(b.name, "vi"));
  });
}

// ── Vận đơn ─────────────────────────────────────────────────────────────────

export type CreateGhnOrderInput = {
  toName: string;
  toPhone: string;
  toAddress: string;
  toDistrictId: number;
  toWardCode: string;
  weightGrams?: number;
  note?: string;
  serviceType?: "STANDARD" | "EXPRESS";
  /** Số tiền GHN phải thu hộ khi giao (đơn COD). 0 hoặc bỏ trống là không thu hộ. */
  codAmount?: number;
};

export type CreatedGhnOrder = {
  orderCode: string;
  totalFee: number;
  expectedDeliveryTime: string | null;
};

export async function createGhnOrder(input: CreateGhnOrderInput): Promise<CreatedGhnOrder> {
  const runtime = await getGhnRuntimeConfig();
  if (!runtime.token || !runtime.shopId) {
    throw new GhnApiError("Chưa đủ token và ShopId GHN. Nhập ở Admin → Vận chuyển.", 400);
  }
  const settings = runtime.settings;
  if (!settings.enabled) {
    throw new GhnApiError("GHN đang tắt trong Admin → Vận chuyển. Bật công tắc GHN rồi thử lại.", 400);
  }
  if (!settings.fromName || !settings.fromPhone || !settings.fromAddress) {
    throw new GhnApiError("Thiếu tên, số điện thoại hoặc địa chỉ người gửi trong cấu hình GHN.", 400);
  }

  const serviceType = input.serviceType || settings.serviceType;
  const codAmount = Math.max(0, Math.round(Number(input.codAmount) || 0));
  const weight = Math.max(1, Math.min(50_000, Number(input.weightGrams) || settings.defaultWeightGrams));
  const body = {
    // 1 = người gửi trả phí vận chuyển (phí đã thu ở bước thanh toán), 2 = người nhận trả.
    payment_type_id: 1,
    note: (input.note || "").slice(0, 200),
    required_note: "KHONGCHOXEMHANG",
    from_name: settings.fromName,
    from_phone: settings.fromPhone,
    from_address: settings.fromAddress,
    from_ward_code: settings.fromWardCode,
    from_district_id: settings.fromDistrictId,
    to_name: input.toName.slice(0, 120),
    to_phone: input.toPhone.slice(0, 30),
    to_address: input.toAddress.slice(0, 240),
    to_ward_code: input.toWardCode,
    to_district_id: input.toDistrictId,
    weight,
    length: 20,
    width: 15,
    height: 10,
    content: "Quà tặng",
    items: [
      {
        name: "Quà tặng",
        quantity: 1,
        weight,
        length: 20,
        width: 15,
        height: 10,
      },
    ],
    service_type_id: serviceType === "EXPRESS" ? 1 : 2,
    ...(codAmount > 0 ? { cod_amount: codAmount } : {}),
  };

  const data = await ghnFetch<{
    order_code?: string;
    total_fee?: number;
    expected_delivery_time?: string;
  }>("/v2/shipping-order/create", {
    method: "POST",
    token: runtime.token,
    shopId: runtime.shopId,
    body,
  });

  const orderCode = String(data.order_code || "").trim();
  if (!orderCode) throw new GhnApiError("GHN nhận đơn nhưng không trả mã vận đơn.");

  return {
    orderCode,
    totalFee: Number(data.total_fee) || 0,
    expectedDeliveryTime: data.expected_delivery_time || null,
  };
}

export type GhnOrderLog = {
  status: string;
  statusLabel: string;
  updatedAt: string;
};

export type GhnOrderDetail = {
  orderCode: string;
  status: string;
  statusLabel: string;
  updatedAt: string | null;
  expectedDeliveryTime: string | null;
  logs: GhnOrderLog[];
};

/** Nhãn tiếng Việt cho các trạng thái GHN hay gặp. */
export const GHN_STATUS_LABELS: Record<string, string> = {
  ready_to_pick: "Chờ lấy hàng",
  picking: "Đang lấy hàng",
  money_collect_picking: "Đang lấy hàng (thu tiền)",
  picked: "Đã lấy hàng",
  storing: "Đang lưu kho",
  transporting: "Đang trung chuyển",
  sorting: "Đang phân loại",
  delivering: "Đang giao hàng",
  money_collect_delivering: "Đang giao hàng (thu tiền)",
  delivered: "Đã giao thành công",
  delivery_fail: "Giao thất bại",
  waiting_to_return: "Chờ hoàn hàng",
  return: "Đang hoàn hàng",
  return_transporting: "Đang trung chuyển hoàn",
  return_sorting: "Đang phân loại hoàn",
  returning: "Đang trả hàng về người gửi",
  return_fail: "Hoàn hàng thất bại",
  returned: "Đã hoàn về người gửi",
  cancel: "Đã huỷ",
  exception: "Đơn có ngoại lệ",
  damage: "Hàng hư hỏng",
  lost: "Thất lạc",
};

// ── Huỷ đơn (để tránh phí) ───────────────────────────────────────────────

export async function cancelGhnOrder(orderCode: string): Promise<{ success: boolean; message: string }> {
  const runtime = await getGhnRuntimeConfig();
  if (!runtime.token) {
    throw new GhnApiError("Chưa có token GHN. Nhập token ở Admin → Vận chuyển.", 400);
  }
  if (!runtime.shopId) {
    throw new GhnApiError("Chưa có ShopId GHN. Điền ShopId rồi lưu trước.", 400);
  }

  // GHN v2 nhận danh sách mã đơn trong `order_codes` (không phải `order_code`).
  const data = await ghnFetch<{ success?: boolean; message?: string } | unknown>(
    "/v2/switch-status/cancel",
    {
      method: "POST",
      token: runtime.token,
      shopId: runtime.shopId,
      body: { order_codes: [orderCode] },
    },
  );
  const payload = (data && typeof data === "object" && !Array.isArray(data)
    ? data
    : {}) as { success?: boolean; message?: string };

  return {
    success: payload.success !== false,
    message: String(payload.message || "Đã gửi yêu cầu huỷ đơn."),
  };
}

export function ghnStatusLabel(status: string): string {
  return GHN_STATUS_LABELS[status] || status;
}

export async function getGhnOrderDetail(orderCode: string): Promise<GhnOrderDetail> {
  const token = await requireToken();
  const data = await ghnFetch<{
    order_code?: string;
    status?: string;
    updated_date?: string;
    leadtime?: string;
    log?: Array<{ status?: string; updated_date?: string }>;
  }>(`/v2/shipping-order/detail?order_code=${encodeURIComponent(orderCode)}`, { token });

  const status = String(data.status || "");
  const logs = (data.log || [])
    .filter((entry) => entry.status)
    .map((entry) => ({
      status: String(entry.status),
      statusLabel: ghnStatusLabel(String(entry.status)),
      updatedAt: String(entry.updated_date || ""),
    }));

  return {
    orderCode: String(data.order_code || orderCode),
    status,
    statusLabel: ghnStatusLabel(status),
    updatedAt: data.updated_date || null,
    expectedDeliveryTime: data.leadtime || null,
    logs,
  };
}

export type PledgeFulfillmentStatus = "PROCESSING" | "SHIPPED" | "DELIVERED" | "DELIVERY_FAILED" | "RETURNED";

/** Quy đổi trạng thái GHN sang trạng thái đơn của Tử Tế Fund. Trả null khi chỉ là bước trung gian. */
export function mapGhnStatus(status: string): PledgeFulfillmentStatus | null {
  switch (status) {
    case "ready_to_pick":
    case "picking":
    case "money_collect_picking":
      return "PROCESSING";
    case "picked":
    case "storing":
    case "transporting":
    case "sorting":
    case "delivering":
    case "money_collect_delivering":
      return "SHIPPED";
    case "delivered":
      return "DELIVERED";
    case "delivery_fail":
    case "damage":
    case "lost":
    case "exception":
    case "cancel":
      return "DELIVERY_FAILED";
    case "waiting_to_return":
    case "return":
    case "return_transporting":
    case "return_sorting":
    case "returning":
    case "return_fail":
    case "returned":
      return "RETURNED";
    default:
      return null;
  }
}
