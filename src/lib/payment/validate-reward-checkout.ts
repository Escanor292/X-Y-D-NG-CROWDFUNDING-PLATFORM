import { MIN_DONATION_AMOUNT } from "@/lib/payment/pledge-charge";

export function validateRewardCheckout(params: {
  reward: {
    minAmount: unknown;
    maxAmount: unknown;
    maxQuantity: number | null;
    stock: number | null;
    availability: string;
    isPreorder: boolean;
    fulfillmentType: string;
  };
  amount: number;
  quantity: number;
  shippingMethod: string;
  paymentMethod: string;
  shippingAddress: string;
  sessionShippingAddress?: string;
}): { ok: true } | { ok: false; status: number; error: string } {
  const { reward, amount, quantity, shippingMethod, paymentMethod, shippingAddress, sessionShippingAddress } = params;
  const minimumRewardAmount = Math.max(MIN_DONATION_AMOUNT, Number(reward.minAmount));
  if (amount < minimumRewardAmount) {
    return { ok: false, status: 400, error: `The minimum amount for this reward is ${minimumRewardAmount.toLocaleString("vi-VN")}₫` };
  }
  if (reward.maxAmount && amount > Number(reward.maxAmount)) {
    return { ok: false, status: 400, error: "Amount exceeds the reward maximum" };
  }
  if (reward.maxQuantity && quantity > reward.maxQuantity) {
    return { ok: false, status: 400, error: "Quantity exceeds the reward limit" };
  }
  if (!["STANDARD", "EXPRESS", "EMAIL", "DOWNLOAD"].includes(shippingMethod)) {
    return { ok: false, status: 400, error: "Invalid shipping method" };
  }
  if (reward.fulfillmentType === "PHYSICAL" && !["STANDARD", "EXPRESS"].includes(shippingMethod)) {
    return { ok: false, status: 400, error: "Physical products need a shipping method" };
  }
  if (reward.fulfillmentType !== "PHYSICAL" && !["EMAIL", "DOWNLOAD"].includes(shippingMethod)) {
    return { ok: false, status: 400, error: "Digital goods need email or Purchased Library as the delivery method" };
  }
  if (paymentMethod === "COD" && reward.fulfillmentType !== "PHYSICAL") {
    return { ok: false, status: 400, error: "COD applies only to physical products" };
  }
  if (paymentMethod === "COD" && !reward.isPreorder && reward.availability !== "AVAILABLE") {
    return { ok: false, status: 400, error: "COD usually applies only to in-stock physical products" };
  }
  if (reward.stock !== null && reward.stock < quantity) {
    return { ok: false, status: 409, error: "Not enough stock for this product" };
  }
  if (reward.fulfillmentType === "PHYSICAL" && !shippingAddress && !sessionShippingAddress) {
    return { ok: false, status: 400, error: "Please enter a shipping address" };
  }
  return { ok: true };
}
