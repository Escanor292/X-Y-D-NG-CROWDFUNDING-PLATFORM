import { prisma } from "@/lib/prisma";
import { grantDigitalWarehouseItem } from "@/lib/digital-warehouse";
import { createBackerInvoice, createPlatformFeeInvoice } from "@/lib/invoice-generator";
import { estimatePlatformFee } from "@/lib/tax/money-flow";
import { issueTaxDocumentForPledge, sendCertificateEmail } from "@/lib/tax/certificate";

/**
 * Called after a pledge is SUCCESS. Idempotent.
 * - Estimate the platform fee on the creator's amount (not added to the backer's price)
 * - Issue a certificate (no reward) or a receipt (immediate fulfillment)
 * - Send email when an address is available
 * - Put digital assets / documents into the library
 */
export async function onPledgeSuccess(pledgeId: string) {
  const pledge = await prisma.pledges.findUnique({
    where: { id: pledgeId },
    include: {
      campaigns: { select: { feeRate: true, title: true } },
    },
  });

  if (!pledge || pledge.status !== "SUCCESS") {
    return { ok: false as const, reason: "not-success" as const };
  }

  if (pledge.userId) {
    const campaignTitle = pledge.campaigns?.title?.trim();
    const recent = await prisma.notifications.findMany({
      where: {
        userId: pledge.userId,
        type: "PAYMENT_SUCCESS",
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      },
      select: { payload: true },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    const already = recent.some((item) => {
      const payload = typeof item.payload === "string"
        ? (() => { try { return JSON.parse(item.payload); } catch { return null; } })()
        : item.payload;
      return payload?.pledgeId === pledge.id;
    });
    if (!already) {
      await prisma.notifications.create({
        data: {
          userId: pledge.userId,
          type: "PAYMENT_SUCCESS",
          title: "Pledge successful",
          message: campaignTitle ? `You just supported “${campaignTitle}”.` : "Your pledge went through.",
          payload: JSON.stringify({
            href: `/purchases?item=${encodeURIComponent(pledge.id)}`,
            pledgeId: pledge.id,
          }),
        },
      });
    }
  }

  const gross = Number(pledge.amount);
  const estimatedFee = estimatePlatformFee(gross, pledge.campaigns?.feeRate ?? 0.08);
  if (Number(pledge.platformFee) === 0 && estimatedFee > 0) {
    await prisma.pledges.update({
      where: { id: pledge.id },
      data: { platformFee: estimatedFee, updatedAt: new Date() },
    });
  }

  let tax: Awaited<ReturnType<typeof issueTaxDocumentForPledge>>;
  try {
    tax = await issueTaxDocumentForPledge(pledge.id);
  } catch (error) {
    console.error("[TAX] issue failed", error);
    tax = { issued: false as const, reason: "pledge-not-success" as const };
  }

  if (tax.issued && tax.certificate.guestEmail) {
    try {
      await sendCertificateEmail(tax.certificate.code);
    } catch (error) {
      console.error("[TAX] certificate email failed", error);
    }
  }

  if (tax.issued && tax.certificate.documentKind === "RECEIPT") {
    try {
      await createBackerInvoice(pledge.id);
    } catch (error) {
      console.error("[TAX] backer receipt failed", error);
    }
  }

  try {
    await createPlatformFeeInvoice(pledge.id);
  } catch (error) {
    console.error("[TAX] platform fee invoice failed", error);
  }

  await grantDigitalWarehouseItem(pledge.id);

  return { ok: true as const, tax };
}
