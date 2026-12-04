import { prisma } from "@/lib/prisma";
import { deliverDigitalForInspection } from "@/lib/payment/release-reward";

const DIGITAL = ["EMAIL", "DOWNLOAD", "LICENSE_KEY", "DIGITAL_COMIC"] as const;

export async function retryStuckDigital(options?: { checkoutGroupId?: string; take?: number }) {
  const stuck = await prisma.pledges.findMany({
    where: {
      status: "SUCCESS",
      fulfillmentStatus: "PROCESSING",
      fulfillmentType: { in: [...DIGITAL] },
      ...(options?.checkoutGroupId ? { checkoutGroupId: options.checkoutGroupId } : {}),
    },
    select: { id: true },
    orderBy: { id: "asc" },
    take: options?.take ?? 30,
  });
  for (const line of stuck) {
    try {
      await deliverDigitalForInspection(line.id);
    } catch (error) {
      console.error("[DIGITAL] redelivery failed", line.id, error instanceof Error ? error.message : "unknown");
    }
  }
  if (!stuck.length) return 0;
  return prisma.pledges.count({
    where: { id: { in: stuck.map((line) => line.id) }, fulfillmentStatus: "PROCESSING" },
  });
}
