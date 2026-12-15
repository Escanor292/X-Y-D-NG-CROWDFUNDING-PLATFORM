import { DEFAULT_BRAND_NAME } from "@/lib/brand-shared";

export interface TrackingCheckpoint {
  id: string;
  title: string;
  description: string;
  locationName: string;
  lat: number;
  lng: number;
  time: string;
  status: "COMPLETED" | "ACTIVE" | "PENDING";
  kind: "ORIGIN" | "HUB" | "LOCAL_POST" | "DELIVERY" | "DESTINATION";
  isReturn?: boolean;
}

export interface ShippingTrackingData {
  pledgeId: string;
  trackingNumber: string | null;
  shippingProvider: string;
  carrierWebsiteUrl: string | null;
  estimatedDelivery: string;
  shippingAddress: string | null;
  recipientName: string;
  fulfillmentStatus: string;
  checkpoints: TrackingCheckpoint[];
  routeCoordinates: [number, number][];
  currentCheckpointIndex: number;
  failureReason?: string | null;
}

const PROVINCE_COORDS: Record<string, [number, number]> = {
  "hà nội": [21.0285, 105.8542],
  "hồ chí minh": [10.8231, 106.6297],
  "tp.hcm": [10.8231, 106.6297],
  "sài gòn": [10.8231, 106.6297],
  "đà nẵng": [16.0544, 108.2022],
  "hải phòng": [20.8449, 106.6881],
  "cần thơ": [10.0452, 105.7469],
  "huế": [16.4637, 107.5909],
  "thừa thiên huế": [16.4637, 107.5909],
  "bình dương": [11.1667, 106.6667],
  "đồng nai": [11.0506, 107.0379],
  "khánh hòa": [12.2388, 109.1967],
  "nha trang": [12.2388, 109.1967],
  "nghệ an": [19.2343, 104.9200],
  "vinh": [18.6738, 105.6813],
  "quảng ninh": [21.0064, 107.2925],
  "lâm đồng": [11.9404, 108.4583],
  "đà lạt": [11.9404, 108.4583],
  "đắk lắk": [12.6667, 108.0500],
  "buôn ma thuột": [12.6667, 108.0500],
  "an giang": [10.3759, 105.4185],
  "kiên giang": [10.0136, 105.0809],
  "tiền giang": [10.4493, 106.3421],
  "bắc ninh": [21.1861, 106.0763],
  "hưng yên": [20.6464, 106.0511],
  "thái nguyên": [21.5942, 105.8482],
  "thanh hóa": [19.8067, 105.7852],
  "quảng nam": [15.5394, 108.0191],
  "bình định": [14.1667, 109.0000],
  "quy nhơn": [13.7820, 109.2197],
  "bà rịa - vũng tàu": [10.5417, 107.2429],
  "vũng tàu": [10.3460, 107.0843],
  "long an": [10.6956, 106.2431],
  "nam định": [20.4344, 106.1773],
  "hải dương": [20.9373, 106.3146],
  "quảng bình": [17.4690, 106.6223],
  "quảng ngãi": [15.1205, 108.7923],
  "gia lai": [13.9833, 108.0000],
  "bình thuận": [11.0904, 108.0722],
  "phú yên": [13.0882, 109.0929],
  "hà tĩnh": [18.3560, 105.9059],
  "vĩnh long": [10.2537, 105.9722],
  "đồng tháp": [10.5284, 105.6706],
  "bến tre": [10.2433, 106.3753],
  "trà vinh": [9.9347, 106.3455],
  "sóc trăng": [9.6033, 105.9800],
  "bạc liêu": [9.2941, 105.7278],
  "cà mau": [9.1769, 105.1500],
};

function normalizeVietnamese(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

export function resolveProvinceCoords(addressText: string): { name: string; coords: [number, number] } {
  const normalized = normalizeVietnamese(addressText);
  for (const [key, coords] of Object.entries(PROVINCE_COORDS)) {
    if (normalized.includes(normalizeVietnamese(key))) {
      return { name: key.toUpperCase(), coords };
    }
  }
  // Default to Ho Chi Minh City when the address is not recognized
  return { name: "TP. HỒ CHÍ MINH", coords: [10.8231, 106.6297] };
}

export function resolveCarrierUrl(carrier: string, trackingNumber?: string | null): string | null {
  if (!trackingNumber) return null;
  const c = carrier.toLowerCase();
  const code = encodeURIComponent(trackingNumber.trim());

  if (c.includes("savings") || c.includes("ghtk")) {
    return `https://i.ghtk.vn/${code}`;
  }
  if (c.includes("nhanh") || c.includes("ghn")) {
    return `https://donhang.ghn.vn/?order_code=${code}`;
  }
  if (c.includes("viettel")) {
    return `https://viettelpost.vn/tra-cuu-hanh-trinh-don-hang?id=${code}`;
  }
  if (c.includes("vnpost") || c.includes("post office")) {
    return `http://www.vnpost.vn/vi-vn/dinh-vi/buu-pham?key=${code}`;
  }
  if (c.includes("shopee") || c.includes("spx")) {
    return `https://spx.vn/track-detail?tracking_number=${code}`;
  }
  if (c.includes("ninja")) {
    return `https://www.ninjavan.co/vi-vn/tracking?id=${code}`;
  }
  if (c.includes("j&t") || c.includes("jt")) {
    return `https://jtexpress.vn/vi/tracking?billcode=${code}`;
  }
  // Default multi-carrier lookup via parcelsapp
  return `https://parcelsapp.com/vi/tracking/${code}`;
}

export function generateTrackingData(params: {
  pledgeId: string;
  trackingNumber: string | null;
  shippingProvider: string | null;
  shippingAddress: string | null;
  recipientName: string;
  fulfillmentStatus: string;
  createdAt: Date;
  handedToCarrierAt: Date | null;
  receivedAt: Date | null;
  failureReason?: string | null;
  destinationCoords?: [number, number] | null;
  /** Toạ độ kho lấy hàng của chủ dự án (geocode từ địa chỉ), nếu có. */
  originCoords?: [number, number] | null;
  originLabel?: string | null;
  brandName?: string | null;
}): ShippingTrackingData {
  const {
    pledgeId,
    trackingNumber,
    shippingProvider = "Post office delivery",
    shippingAddress = "Default shipping address",
    recipientName,
    fulfillmentStatus,
    createdAt,
    handedToCarrierAt,
    receivedAt,
    failureReason,
    destinationCoords,
    originCoords: providedOriginCoords,
    originLabel,
    brandName,
  } = params;

  const providerName = shippingProvider || "Partner carrier";
  const carrierUrl = resolveCarrierUrl(providerName, trackingNumber);

  // Điểm lấy hàng: địa chỉ geocode của chủ dự án nếu có, không thì kho nền tảng ở TP.HCM.
  const hasOriginCoords =
    Array.isArray(providedOriginCoords) &&
    providedOriginCoords.length === 2 &&
    Number.isFinite(providedOriginCoords[0]) &&
    Number.isFinite(providedOriginCoords[1]);
  const safeBrand = brandName?.trim() || DEFAULT_BRAND_NAME;
  const originName = originLabel?.trim() || `${safeBrand} fulfillment hub (Ho Chi Minh City)`;
  const originCoords: [number, number] = hasOriginCoords
    ? [providedOriginCoords![0], providedOriginCoords![1]]
    : [10.7769, 106.7009];

  // Parcel destination from the user's address (prefer exact Goong geocoding when available)
  const dest = resolveProvinceCoords(shippingAddress || "Hà Nội");
  const hasExactCoords =
    Array.isArray(destinationCoords) &&
    destinationCoords.length === 2 &&
    Number.isFinite(destinationCoords[0]) &&
    Number.isFinite(destinationCoords[1]);
  const destCoords: [number, number] = hasExactCoords ? [destinationCoords![0], destinationCoords![1]] : dest.coords;

  // Midpoint hub between origin and destination
  const midLat = (originCoords[0] + destCoords[0]) / 2 + 0.15;
  const midLng = (originCoords[1] + destCoords[1]) / 2;
  const hubCoords: [number, number] = [midLat, midLng];

  // Delivery post office near the recipient
  const localHubLat = destCoords[0] + (destCoords[0] > originCoords[0] ? -0.06 : 0.06);
  const localHubLng = destCoords[1] + 0.04;
  const localHubCoords: [number, number] = [localHubLat, localHubLng];

  const now = new Date();
  const createdTimeStr = createdAt ? new Date(createdAt).toLocaleString("vi-VN") : "Yesterday";
  const handedTimeStr = handedToCarrierAt ? new Date(handedToCarrierAt).toLocaleString("vi-VN") : "Today 08:30";
  const receivedTimeStr = receivedAt ? new Date(receivedAt).toLocaleString("vi-VN") : now.toLocaleString("vi-VN");

  let checkpoints: TrackingCheckpoint[] = [];
  let currentCheckpointIndex = 0;

  if (fulfillmentStatus === "DELIVERED") {
    currentCheckpointIndex = 3;
    checkpoints = [
      {
        id: "cp-1",
        title: "Parcel accepted",
        description: `The courier picked up the parcel from the creator and checked it in at ${providerName}`,
        locationName: originName,
        lat: originCoords[0],
        lng: originCoords[1],
        time: createdTimeStr,
        status: "COMPLETED",
        kind: "ORIGIN",
      },
      {
        id: "cp-2",
        title: "Left the sorting hub",
        description: "The parcel was auto-sorted and sent to the delivery post office",
        locationName: "Central sorting hub (estimated position)",
        lat: hubCoords[0],
        lng: hubCoords[1],
        time: handedTimeStr,
        status: "COMPLETED",
        kind: "HUB",
      },
      {
        id: "cp-3",
        title: "Courier is out for delivery",
        description: "The courier contacted the recipient and is delivering the parcel in person",
        locationName: `Delivery post office ${dest.name} (estimated position)`,
        lat: localHubCoords[0],
        lng: localHubCoords[1],
        time: "Today 09:15",
        status: "COMPLETED",
        kind: "LOCAL_POST",
      },
      {
        id: "cp-4",
        title: "Delivered",
        description: `Recipient ${recipientName} signed for the parcel`,
        locationName: shippingAddress || dest.name,
        lat: destCoords[0],
        lng: destCoords[1],
        time: receivedTimeStr,
        status: "COMPLETED",
        kind: "DESTINATION",
      },
    ];
  } else if (fulfillmentStatus === "SHIPPED") {
    currentCheckpointIndex = 2;
    checkpoints = [
      {
        id: "cp-1",
        title: "Parcel accepted",
        description: `Carrier ${providerName} accepted the parcel from the creator`,
        locationName: originName,
        lat: originCoords[0],
        lng: originCoords[1],
        time: createdTimeStr,
        status: "COMPLETED",
        kind: "ORIGIN",
      },
      {
        id: "cp-2",
        title: "Passed the sorting hub",
        description: "The parcel has been bagged and forwarded to another province",
        locationName: "Central sorting hub (estimated position)",
        lat: hubCoords[0],
        lng: hubCoords[1],
        time: handedTimeStr,
        status: "COMPLETED",
        kind: "HUB",
      },
      {
        id: "cp-3",
        title: "In transit to the delivery hub",
        description: `The parcel is on its way to the delivery post office in ${dest.name}`,
        locationName: `Transit hub ${dest.name} (estimated position)`,
        lat: localHubCoords[0],
        lng: localHubCoords[1],
        time: "Expected today",
        status: "ACTIVE",
        kind: "LOCAL_POST",
      },
      {
        id: "cp-4",
        title: "Deliver to the recipient",
        description: "The courier will contact you before delivery",
        locationName: shippingAddress || dest.name,
        lat: destCoords[0],
        lng: destCoords[1],
        time: "Awaiting dispatch",
        status: "PENDING",
        kind: "DESTINATION",
      },
    ];
  } else if (fulfillmentStatus === "DELIVERY_FAILED" || fulfillmentStatus === "RETURNED") {
    const isReturned = fulfillmentStatus === "RETURNED";
    const reason = failureReason || (isReturned
      ? "The post office is returning it to the sender's warehouse because the storage period expired"
      : "The courier tried several times but could not reach the recipient");

    currentCheckpointIndex = isReturned ? 5 : 4;

    checkpoints = [
      {
        id: "cp-1",
        title: "Parcel accepted",
        description: `The courier picked up the parcel from the creator and checked it in at ${providerName}`,
        locationName: originName,
        lat: originCoords[0],
        lng: originCoords[1],
        time: createdTimeStr,
        status: "COMPLETED",
        kind: "ORIGIN",
      },
      {
        id: "cp-2",
        title: "Left the sorting hub",
        description: "The parcel was auto-sorted and sent to the delivery post office",
        locationName: "Central sorting hub (estimated position)",
        lat: hubCoords[0],
        lng: hubCoords[1],
        time: handedTimeStr,
        status: "COMPLETED",
        kind: "HUB",
      },
      {
        id: "cp-3",
        title: "Courier attempted delivery",
        description: "The courier reached the address but could not complete delivery",
        locationName: `Delivery post office ${dest.name} (estimated position)`,
        lat: localHubCoords[0],
        lng: localHubCoords[1],
        time: "Today",
        status: "COMPLETED",
        kind: "LOCAL_POST",
      },
      {
        id: "cp-4",
        title: isReturned ? "Delivery unsuccessful" : "Returning",
        description: reason,
        locationName: shippingAddress || dest.name,
        lat: destCoords[0],
        lng: destCoords[1],
        time: "Today",
        status: isReturned ? "COMPLETED" : "ACTIVE",
        kind: "DESTINATION",
      },
      {
        id: "cp-5",
        title: "Returning to the seller",
        description: "The parcel is being returned to the sender's warehouse on the gold route",
        locationName: "Central sorting hub (estimated position)",
        lat: hubCoords[0],
        lng: hubCoords[1],
        time: "Returning",
        status: isReturned ? "COMPLETED" : "ACTIVE",
        kind: "HUB",
        isReturn: true,
      },
      {
        id: "cp-6",
        title: "Returned to the seller",
        description: isReturned
          ? "The parcel is back at the creator's warehouse. You can contact them to follow up."
          : "Expected back at the seller warehouse in 1-2 days",
        locationName: originName,
        lat: originCoords[0],
        lng: originCoords[1],
        time: isReturned ? "Refunded" : "Pending",
        status: isReturned ? "COMPLETED" : "PENDING",
        kind: "ORIGIN",
        isReturn: true,
      },
    ];
  } else {
    // PROCESSING or AWAITING_PAYMENT
    currentCheckpointIndex = 0;
    checkpoints = [
      {
        id: "cp-1",
        title: "The creator is preparing the reward",
        description: "Order confirmed. The creator is finishing the product and packing it.",
        locationName: originName,
        lat: originCoords[0],
        lng: originCoords[1],
        time: createdTimeStr,
        status: "ACTIVE",
        kind: "ORIGIN",
      },
      {
        id: "cp-2",
        title: "Handed off to the carrier",
        description: `Carrier ${providerName} will pick up the parcel once packing is finished`,
        locationName: "Accepted at the post office",
        lat: hubCoords[0],
        lng: hubCoords[1],
        time: "Awaiting pickup",
        status: "PENDING",
        kind: "HUB",
      },
      {
        id: "cp-3",
        title: "At the sorting hub",
        description: "The parcel will be weighed and assigned a route",
        locationName: `Delivery post office ${dest.name} (estimated position)`,
        lat: localHubCoords[0],
        lng: localHubCoords[1],
        time: "Awaiting acceptance",
        status: "PENDING",
        kind: "LOCAL_POST",
      },
      {
        id: "cp-4",
        title: "Deliver to the recipient address",
        description: "Hand-deliver to the recipient with a handover record",
        locationName: shippingAddress || dest.name,
        lat: destCoords[0],
        lng: destCoords[1],
        time: "Awaiting delivery",
        status: "PENDING",
        kind: "DESTINATION",
      },
    ];
  }

  const routeCoordinates: [number, number][] = checkpoints.map((c) => [c.lat, c.lng]);

  let estimated = "Expected in 2 - 4 business days";
  if (fulfillmentStatus === "DELIVERED") estimated = "Delivered successfully";
  else if (fulfillmentStatus === "DELIVERY_FAILED") estimated = "Delivery unsuccessful — returning";
  else if (fulfillmentStatus === "RETURNED") estimated = "Returned to the seller";

  return {
    pledgeId,
    trackingNumber,
    shippingProvider: providerName,
    carrierWebsiteUrl: carrierUrl,
    estimatedDelivery: estimated,
    shippingAddress,
    recipientName,
    fulfillmentStatus,
    checkpoints,
    routeCoordinates,
    currentCheckpointIndex,
    failureReason: failureReason || null,
  };
}
