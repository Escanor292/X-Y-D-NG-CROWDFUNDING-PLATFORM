/** Fulfillment status labels. Kept free of Prisma imports so client components can use them. */
export function fulfillmentLabel(status: string) {
  const labels: Record<string, string> = {
    NOT_APPLICABLE: "Không áp dụng",
    AWAITING_PAYMENT: "Chờ thanh toán",
    PROCESSING: "Đang chuẩn bị hàng",
    SHIPPED: "Đang giao hàng",
    DELIVERED: "Đã giao hàng",
    DELIVERY_FAILED: "Giao không thành công",
    CANCELED: "Đã huỷ",
    RETURN_REQUESTED: "Yêu cầu trả hàng",
    RETURNED: "Đã trả hàng",
  };
  return labels[status] ?? status;
}
