/**
 * GHN Shipping Fee Engine
 * Phí giao hàng GHN cho một đơn, có phương án dự phòng khi chưa cấu hình.
 * Cấu hình đọc từ platform_settings (`ghn_settings`), env chỉ là dự phòng.
 */

import { getGhnRuntimeConfig } from "@/lib/shipping/ghn-settings";
import { GHN_API_BASE } from "@/lib/shipping/ghn-api";

const GHN_FEE_URL = `${GHN_API_BASE}/v2/shipping-order/fee`;

export interface CalculateGhnShippingFeeParams {
  fromDistrictId?: number;
  toDistrictId?: number;
  toWardCode?: string;
  weightGrams?: number;
  serviceType?: "STANDARD" | "EXPRESS";
}

export type GhnQuoteResult = {
  fee: number;
  carrier: string;
  isSimulated: boolean;
  estimatedDelivery: string;
  note?: string;
};

/** Gọi thẳng API GHN, ném lỗi kèm thông điệp GHN trả về. */
export async function quoteGhnFee(params: {
  token: string;
  shopId: string;
  fromDistrictId: number;
  toDistrictId: number;
  toWardCode: string;
  weightGrams: number;
  serviceType: "STANDARD" | "EXPRESS";
}): Promise<number> {
  const res = await fetch(GHN_FEE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Token: params.token,
      ShopId: params.shopId,
    },
    body: JSON.stringify({
      service_type_id: params.serviceType === "EXPRESS" ? 1 : 2,
      from_district_id: params.fromDistrictId,
      to_district_id: params.toDistrictId,
      to_ward_code: params.toWardCode,
      weight: params.weightGrams,
    }),
    cache: "no-store",
  });

  const result = (await res.json().catch(() => ({}))) as {
    code?: number;
    message?: string;
    data?: { total?: number };
  };

  if (!res.ok || !result.data?.total) {
    throw new Error(result.message || `GHN trả về HTTP ${res.status}`);
  }
  return result.data.total;
}

export async function calculateGhnShippingFee(params: CalculateGhnShippingFeeParams): Promise<GhnQuoteResult> {
  const runtime = await getGhnRuntimeConfig();
  const settings = runtime.settings;

  const fromDistrictId = params.fromDistrictId ?? settings.fromDistrictId;
  const toDistrictId = params.toDistrictId ?? 1444;
  const toWardCode = params.toWardCode || "20101";
  const weightGrams = params.weightGrams ?? settings.defaultWeightGrams;
  const serviceType = params.serviceType ?? settings.serviceType;

  if (runtime.usable) {
    try {
      const fee = await quoteGhnFee({
        token: runtime.token,
        shopId: runtime.shopId,
        fromDistrictId,
        toDistrictId,
        toWardCode,
        weightGrams,
        serviceType,
      });
      return {
        fee,
        carrier: "GHN",
        isSimulated: false,
        estimatedDelivery: serviceType === "EXPRESS" ? "Same-day express" : "2–3 days",
      };
    } catch (err) {
      console.warn("GHN API call error", err);
      if (!settings.allowFallbackFee) {
        throw new Error(
          err instanceof Error ? `GHN không trả được phí: ${err.message}` : "GHN không trả được phí giao hàng.",
        );
      }
    }
  }

  if (!settings.enabled && !settings.allowFallbackFee) {
    throw new Error("GHN đang tắt trong phần quản trị vận chuyển.");
  }

  // Fallback / Sandbox Calculation
  let fee = 22000;
  if (serviceType === "EXPRESS") {
    fee = 45000;
  } else if (weightGrams > 2000) {
    fee = 35000 + Math.ceil((weightGrams - 2000) / 1000) * 5000;
  }

  return {
    fee,
    carrier: "GHN_SIMULATED",
    isSimulated: true,
    estimatedDelivery: serviceType === "EXPRESS" ? "Same-day delivery" : "Next 2–3 days",
    note: runtime.usable ? "Tạm tính do GHN không phản hồi." : "Tạm tính vì chưa cấu hình GHN.",
  };
}
