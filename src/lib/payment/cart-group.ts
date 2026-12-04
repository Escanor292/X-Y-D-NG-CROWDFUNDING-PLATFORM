export const CART_MAX_LINES = 20;
export const CART_EXPRESS_FEE = 30_000;

export type CartLineRequest = {
  rewardId: string;
  quantity: number;
  campaignId: string;
};

export function normalizeCartLines(input: unknown):
  | { ok: true; lines: CartLineRequest[] }
  | { ok: false; error: string } {
  if (!Array.isArray(input) || input.length === 0) {
    return { ok: false, error: "Giỏ hàng trống" };
  }
  if (input.length > CART_MAX_LINES * 2) {
    return { ok: false, error: `A cart can include at most ${CART_MAX_LINES} products per checkout` };
  }
  const merged = new Map<string, CartLineRequest>();
  for (const raw of input) {
    if (!raw || typeof raw !== "object") return { ok: false, error: "Invalid line item" };
    const row = raw as { rewardId?: unknown; id?: unknown; quantity?: unknown; qty?: unknown; campaignId?: unknown };
    const rewardId = typeof row.rewardId === "string"
      ? row.rewardId.trim()
      : typeof row.id === "string"
        ? row.id.trim()
        : "";
    if (!rewardId || rewardId.length > 80) return { ok: false, error: "Invalid product" };
    const quantity = Number.isInteger(row.quantity)
      ? row.quantity
      : Number.isInteger(row.qty)
        ? row.qty
        : Number(row.quantity ?? row.qty);
    if (!Number.isInteger(quantity) || (quantity as number) < 1 || (quantity as number) > 99) {
      return { ok: false, error: "Số lượng sản phẩm không hợp lệ" };
    }
    const campaignId = typeof row.campaignId === "string" ? row.campaignId.trim() : "";
    const existing = merged.get(rewardId);
    if (existing) {
      if (campaignId && existing.campaignId && campaignId !== existing.campaignId) {
        return { ok: false, error: "The same product cannot belong to two campaigns" };
      }
      const nextQty = existing.quantity + (quantity as number);
      if (nextQty > 99) return { ok: false, error: "Số lượng sản phẩm không hợp lệ" };
      existing.quantity = nextQty;
      if (!existing.campaignId && campaignId) existing.campaignId = campaignId;
    } else {
      merged.set(rewardId, { rewardId, quantity: quantity as number, campaignId });
    }
  }
  if (merged.size > CART_MAX_LINES) {
    return { ok: false, error: `A cart can include at most ${CART_MAX_LINES} products per checkout` };
  }
  return { ok: true, lines: [...merged.values()] };
}

export function cartCodAllowed(lines: Array<{ fulfillmentType: string; availability: string; isPreorder: boolean }>) {
  return lines.length > 0 && lines.every((line) => (
    line.fulfillmentType === "PHYSICAL" && line.availability === "AVAILABLE" && !line.isPreorder
  ));
}

export function cartExpressFee(anyPhysical: boolean, shipping: "STANDARD" | "EXPRESS") {
  return anyPhysical && shipping === "EXPRESS" ? CART_EXPRESS_FEE : 0;
}

export function sumChargeAmounts(lines: Array<{ chargeAmount: unknown }>) {
  return lines.reduce((sum, line) => sum + Math.round(Number(line.chargeAmount) || 0), 0);
}

export function attachCartShipping<T extends {
  chargeAmount: number;
  totalAmount: number;
  orderTotalAmount: number;
  shippingFee: number;
}>(lines: T[], fee: number, physicalIndex: number): T[] {
  if (fee <= 0 || lines.length === 0) return lines;
  const index = physicalIndex >= 0 && physicalIndex < lines.length ? physicalIndex : 0;
  return lines.map((line, i) => (i !== index ? line : {
    ...line,
    chargeAmount: line.chargeAmount + fee,
    totalAmount: line.totalAmount + fee,
    orderTotalAmount: line.orderTotalAmount + fee,
    shippingFee: line.shippingFee + fee,
  }));
}

export type GroupLine = {
  id: string;
  status: string;
  paymentProvider: string | null;
  chargeAmount: unknown;
};

export type GroupPlan =
  | { action: "settle"; ids: string[]; expected: number }
  | { action: "already-settled"; expected: number }
  | { action: "amount-mismatch"; expected: number; paid: number }
  | { action: "not-pending"; expected: number };

/** One bank transfer pays every non-COD line. A retry settles only the lines still pending. */
export function planGroupSettlement(lines: GroupLine[], paid: number): GroupPlan {
  const payable = lines.filter((line) => line.paymentProvider !== "COD");
  const expected = sumChargeAmounts(payable);
  if (!payable.length || !Number.isFinite(expected)) return { action: "not-pending", expected: 0 };
  if (payable.some((line) => line.status !== "PENDING" && line.status !== "SUCCESS")) {
    return { action: "not-pending", expected };
  }
  const pending = payable.filter((line) => line.status === "PENDING");
  if (!pending.length) return { action: "already-settled", expected };
  if (!Number.isFinite(paid) || Math.round(paid) !== expected) {
    return { action: "amount-mismatch", expected, paid: Math.round(Number(paid)) };
  }
  return { action: "settle", ids: pending.map((line) => line.id), expected };
}
