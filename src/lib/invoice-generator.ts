import { prisma } from "@/lib/prisma";
import { decryptField } from "@/lib/compliance/field-crypto";

import type { InvoiceDocumentData } from "@/components/invoice/InvoiceDocument";

import { estimateVatOnPlatformFee } from "@/lib/tax/money-flow";

import { numberToVietnameseWords } from "@/lib/utils";

import { readIntegrationSettings, resolvePlatformLegalName } from "@/lib/integration-settings";
import { getConfiguredBrandName } from "@/lib/brand-config";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}



function randomSerial(length = 5) {

  return Math.random().toString(36).substring(2, 2 + length).toUpperCase();

}



function ymd(date = new Date()) {

  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");

  return `${year}${month}${day}`;

}



export function generateInvoiceNumber(): string {

  return `INV-${ymd()}-${randomSerial()}`;

}



export function generatePlatformInvoiceNumber(): string {

  return `PI-${ymd()}-${randomSerial()}`;

}



export async function platformSeller() {

  const [settings, brandName] = await Promise.all([
    readIntegrationSettings(),
    getConfiguredBrandName(),
  ]);

  const escrow = await (await import("@/lib/payment/escrow-account")).getEscrowBankAccount();

  return {

    name: resolvePlatformLegalName(settings, brandName),

    taxCode: settings.platformTaxCode,

    address: settings.platformLegalAddress || "Vietnam",

    phone: settings.platformPhone || "hello@fund.fitlhu.com",

    bank: [escrow.accountNumber, escrow.bankName, escrow.accountHolder].filter(Boolean).join(" · "),

    invoiceSymbol: settings.platformInvoiceSymbol || "1C26TTF",

  };

}



export function extractTaxCode(value?: string | null) {

  if (!value) return "";

  const org = value.match(/ORG:([0-9]{10,13})/i);

  if (org) return org[1];

  const mst = value.match(/MST:([0-9]{10,13})/i);

  if (mst) return mst[1];

  const digits = value.replace(/\s+/g, "");

  if (/^[0-9]{10}([0-9]{3})?$/.test(digits)) return digits;

  return "";

}



function formatIssuedAt(date: Date) {

  return new Intl.DateTimeFormat("vi-VN", {

    year: "numeric",

    month: "2-digit",

    day: "2-digit",

    hour: "2-digit",

    minute: "2-digit",

  }).format(date);

}



/**

 * Create a VAT invoice from creator to backer (GIFT_NOW). Idempotent by pledgeId.

 */

export async function createBackerInvoice(pledgeId: string) {

  const pledge = await prisma.pledges.findUnique({

    where: { id: pledgeId },

    include: {

      campaigns: {

        select: {

          title: true,

          creatorId: true,

          users: {

            select: {

              name: true,

              displayName: true,

              phone: true,

              bankAccount: true,

              bankName: true,

              businessLicense: true,

              shippingAddress: true,

              isOrganization: true,

              kyc_info: {

                select: {

                  fullName: true,

                  occupation: true,

                  currentAddress: true,

                  permanentAddress: true,

                  idCardNumber: true,

                },

              },

            },

          },

        },

      },

      rewards: { select: { title: true } },

      users: {

        select: {

          name: true,

          email: true,

          phone: true,

          shippingAddress: true,

          businessLicense: true,

          bankAccount: true,

          bankName: true,

          idCard: true,

          isOrganization: true,

          kyc_info: {

            select: {

              fullName: true,

              occupation: true,

              currentAddress: true,

              permanentAddress: true,

              idCardNumber: true,

            },

          },

        },

      },

    },

  });



  if (!pledge) {

    throw new Error("Pledge not found");

  }



  const existing = await prisma.backer_invoices.findUnique({

    where: { pledgeId },

  });



  if (existing) {

    return existing;

  }



  const buyer = pledge.users;

  const buyerTax = extractTaxCode(buyer?.kyc_info?.occupation) || extractTaxCode(buyer?.businessLicense);

  const buyerAddress =

    pledge.shippingAddress ||

    buyer?.kyc_info?.currentAddress ||

    buyer?.kyc_info?.permanentAddress ||

    buyer?.shippingAddress ||

    null;



  const brandName = await getConfiguredBrandName();

  const invoice = await prisma.backer_invoices.create({

    data: {

      id: crypto.randomUUID(),

      invoiceNumber: generateInvoiceNumber(),

      pledgeId: pledge.id,

      backerName: pledge.displayName || buyer?.kyc_info?.fullName || buyer?.name || "Guest",

      backerEmail: pledge.email || buyer?.email || null,

      backerPhone: pledge.phoneNumber || buyer?.phone || null,

      backerAddress: buyerAddress,

      backerTaxCode: buyerTax || null,

      companyName: buyer?.isOrganization ? (buyer.name || buyer.kyc_info?.fullName || null) : null,

      amount: pledge.amount,

      tipAmount: pledge.tipAmount,

      platformFee: pledge.platformFee,

      vatAmount: pledge.vatAmount,

      totalAmount: pledge.totalAmount,

      campaignTitle: pledge.rewards?.title || pledge.campaigns?.title || `${brandName} product`,

      paymentMethod: pledge.paymentProvider,

      transactionId: pledge.transactionId,

      status: "PAID",

      updatedAt: new Date(),

    },

  });



  return invoice;

}



/**

 * Marketplace service-fee invoice: platform to creator. Schema unchanged.

 */

export async function createPlatformFeeInvoice(pledgeId: string) {

  const pledge = await prisma.pledges.findUnique({

    where: { id: pledgeId },

    include: {

      campaigns: { select: { id: true, title: true, creatorId: true, feeRate: true } },

    },

  });

  if (!pledge?.campaignId || !pledge.campaigns?.creatorId) return null;



  const fee = Number(pledge.platformFee || 0);

  if (fee <= 0) return null;



  const existing = await prisma.platform_invoices.findFirst({

    where: {

      campaignId: pledge.campaignId,

      creatorId: pledge.campaigns.creatorId,

      paymentMethod: `pledge:${pledge.id}`,

    },

  });

  if (existing) return existing;



  const vat = estimateVatOnPlatformFee(fee);

  return prisma.platform_invoices.create({

    data: {

      id: crypto.randomUUID(),

      invoiceNumber: generatePlatformInvoiceNumber(),

      campaignId: pledge.campaignId,

      creatorId: pledge.campaigns.creatorId,

      amount: fee,

      vatAmount: vat,

      totalAmount: fee + vat,

      status: "PENDING",

      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),

      paymentMethod: `pledge:${pledge.id}`,

      updatedAt: new Date(),

    },

  });

}



export async function mapBackerInvoiceToDocument(

  invoice: {

    invoiceNumber: string;

    issuedAt: Date;

    transactionId: string;

    paymentMethod: string;

    backerName: string;

    backerEmail?: string | null;

    backerPhone?: string | null;

    companyName?: string | null;

    backerTaxCode?: string | null;

    backerAddress?: string | null;

    campaignTitle: string;

    amount: unknown;

    tipAmount?: unknown;

    platformFee?: unknown;

    vatAmount?: unknown;

    totalAmount: unknown;

  },

  extras?: {

    sellerName?: string | null;

    sellerTaxCode?: string | null;

    sellerAddress?: string | null;

    sellerPhone?: string | null;

    sellerBank?: string | null;

    backerIdCard?: string | null;

    backerBank?: string | null;

    quantity?: number;

  },
): Promise<InvoiceDocumentData> {
  const amount = Number(invoice.amount);

  const vat = Number(invoice.vatAmount || 0);

  const total = Number(invoice.totalAmount);

  const seller = await platformSeller();

  return {

    invoiceNumber: invoice.invoiceNumber,

    issuedAt: formatIssuedAt(invoice.issuedAt),

    transactionId: invoice.transactionId,

    paymentMethod: invoice.paymentMethod,

    backerName: invoice.backerName,

    backerEmail: invoice.backerEmail,

    backerPhone: invoice.backerPhone,

    companyName: invoice.companyName,

    backerTaxCode: invoice.backerTaxCode,

    backerAddress: invoice.backerAddress,

    backerIdCard: extras?.backerIdCard || null,

    backerBank: extras?.backerBank || null,

    campaignTitle: invoice.campaignTitle,

    quantity: extras?.quantity || 1,

    amount,

    tipAmount: Number(invoice.tipAmount || 0),

    platformFee: Number(invoice.platformFee || 0),

    vatAmount: vat,

    vatRateLabel: vat > 0 ? "8%" : "Not taxable",

    totalAmount: total,

    amountWords: numberToVietnameseWords(total),

    sellerName: extras?.sellerName || seller.name,

    sellerTaxCode: extras?.sellerTaxCode || seller.taxCode,

    sellerAddress: extras?.sellerAddress || seller.address,

    sellerPhone: extras?.sellerPhone || seller.phone,

    sellerBank: extras?.sellerBank || seller.bank,

    invoiceSymbol: seller.invoiceSymbol,

    lookupCode: invoice.invoiceNumber,

    kind: "SALE",

  };

}



export async function getVatInvoiceView(number: string): Promise<InvoiceDocumentData | null> {

  const code = number.trim();

  if (!code) return null;



  const backer = await prisma.backer_invoices.findUnique({

    where: { invoiceNumber: code },

    include: {

      pledges: {

        include: {

          users: {

            select: {

              idCard: true,

              bankAccount: true,

              bankName: true,

              kyc_info: { select: { idCardNumber: true } },

            },

          },

          campaigns: {

            select: {

              users: {

                select: {

                  name: true,

                  displayName: true,

                  phone: true,

                  bankAccount: true,

                  bankName: true,

                  businessLicense: true,

                  shippingAddress: true,

                  kyc_info: {

                    select: {

                      fullName: true,

                      occupation: true,

                      currentAddress: true,

                      permanentAddress: true,

                    },

                  },

                },

              },

            },

          },

        },

      },

    },

  });



  if (backer) {

    const creator = backer.pledges.campaigns?.users;

    const sellerTax = extractTaxCode(creator?.kyc_info?.occupation) || extractTaxCode(creator?.businessLicense);

    const sellerBank = [creator?.bankAccount ? decryptField(creator.bankAccount, "user-bank") : null, creator?.bankName].filter(Boolean).join(" · ");

    return await mapBackerInvoiceToDocument(backer, {

      sellerName: creator?.kyc_info?.fullName || creator?.displayName || creator?.name,

      sellerTaxCode: sellerTax,

      sellerAddress: creator?.kyc_info?.currentAddress || creator?.kyc_info?.permanentAddress || creator?.shippingAddress,

      sellerPhone: creator?.phone,

      sellerBank,

      backerIdCard: backer.pledges.users?.kyc_info?.idCardNumber
        ? decryptField(backer.pledges.users.kyc_info.idCardNumber, "kyc-id")
        : backer.pledges.users?.idCard
          ? decryptField(backer.pledges.users.idCard, "kyc-id")
          : null,

      backerBank: [backer.pledges.users?.bankAccount ? decryptField(backer.pledges.users.bankAccount, "user-bank") : null, backer.pledges.users?.bankName].filter(Boolean).join(" · "),

      quantity: backer.pledges.quantity,

    });

  }



  const fee = await prisma.platform_invoices.findUnique({

    where: { invoiceNumber: code },

    include: {

      users: {

        select: {

          name: true,

          displayName: true,

          phone: true,

          email: true,

          shippingAddress: true,

          businessLicense: true,

          bankAccount: true,

          bankName: true,

          idCard: true,

          isOrganization: true,

          kyc_info: {

            select: {

              fullName: true,

              occupation: true,

              currentAddress: true,

              permanentAddress: true,

              idCardNumber: true,

            },

          },

        },

      },

      campaigns: { select: { title: true } },

    },

  });



  if (!fee) return null;



  const seller = await platformSeller();

  const creator = fee.users;

  const buyerTax = extractTaxCode(creator.kyc_info?.occupation) || extractTaxCode(creator.businessLicense);

  const total = Number(fee.totalAmount);

  const vat = Number(fee.vatAmount);

  return {

    invoiceNumber: fee.invoiceNumber,

    issuedAt: formatIssuedAt(fee.createdAt),

    transactionId: fee.paymentMethod,

    paymentMethod: "Deduct platform service fee",

    backerName: creator.kyc_info?.fullName || creator.displayName || creator.name,

    backerEmail: creator.email,

    backerPhone: creator.phone,

    companyName: creator.isOrganization ? (creator.displayName || creator.name) : null,

    backerTaxCode: buyerTax || null,

    backerAddress: creator.kyc_info?.currentAddress || creator.kyc_info?.permanentAddress || creator.shippingAddress,

    backerIdCard: creator.kyc_info?.idCardNumber
      ? decryptField(creator.kyc_info.idCardNumber, "kyc-id")
      : creator.idCard
        ? decryptField(creator.idCard, "kyc-id")
        : null,

    backerBank: [creator.bankAccount ? decryptField(creator.bankAccount, "user-bank") : null, creator.bankName].filter(Boolean).join(" · "),

    campaignTitle: `Marketplace service fee · ${fee.campaigns?.title || "campaign"}`,

    itemUnit: "Plan",

    quantity: 1,

    amount: Number(fee.amount),

    vatAmount: vat,

    vatRateLabel: vat > 0 ? "8%" : "Not taxable",

    totalAmount: total,

    amountWords: numberToVietnameseWords(total),

    sellerName: seller.name,

    sellerTaxCode: seller.taxCode,

    sellerAddress: seller.address,

    sellerPhone: seller.phone,

    sellerBank: seller.bank,

    invoiceSymbol: seller.invoiceSymbol,

    lookupCode: fee.invoiceNumber,

    kind: "PLATFORM_FEE",

  };

}



export async function generateInvoiceHTML(invoice: InvoiceDocumentData | Record<string, any>): Promise<string> {

  const data: InvoiceDocumentData = "sellerName" in invoice || "campaignTitle" in invoice

    ? await mapLoose(invoice)

    : await mapLoose(invoice);



  const formatVND = (amount: number) =>

    new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount);



  return `

<!DOCTYPE html>

<html lang="en">

<head>

  <meta charset="UTF-8">

  <title>Invoice ${escapeHtml(data.invoiceNumber)}</title>

  <style>

    body { font-family: Arial, sans-serif; background: #f5f5f5; padding: 24px; }

    .sheet { max-width: 800px; margin: 0 auto; background: white; padding: 36px; }

    h1 { color: #b91c1c; text-align: center; text-transform: uppercase; }

    table { width: 100%; border-collapse: collapse; margin-top: 16px; }

    th, td { border: 1px solid #111; padding: 8px; font-size: 13px; }

    .muted { color: #666; font-size: 12px; }

  </style>

</head>

<body>

  <div class="sheet">

    <p class="muted" style="text-align:center">E-invoice software provider: VNPT</p>

    <h1>Value-added tax invoice</h1>

    <p style="text-align:center">Series: ${escapeHtml(data.invoiceSymbol || "1C26TTF")} · No.: ${escapeHtml(data.invoiceNumber)}</p>

    <p><strong>Seller:</strong> ${escapeHtml(data.sellerName || "")}</p>

    <p><strong>Tax ID:</strong> ${escapeHtml(data.sellerTaxCode || "—")}</p>

    <p><strong>Address:</strong> ${escapeHtml(data.sellerAddress || "—")}</p>

    <p><strong>Buyer:</strong> ${escapeHtml(data.backerName)}</p>

    <p><strong>Tax ID:</strong> ${escapeHtml(data.backerTaxCode || "—")} · <strong>National ID:</strong> ${escapeHtml(data.backerIdCard || "—")}</p>

    <p><strong>Address:</strong> ${escapeHtml(data.backerAddress || "—")}</p>

    <table>

      <tr><th>No.</th><th>Goods and services</th><th>Unit</th><th>Qty</th><th>Amount</th></tr>

      <tr><td>1</td><td>${escapeHtml(data.campaignTitle)}</td><td>${escapeHtml(data.itemUnit || "Service")}</td><td>${data.quantity || 1}</td><td>${formatVND(Number(data.amount))}</td></tr>

    </table>

    <p>VAT rate: ${escapeHtml(data.vatRateLabel || (Number(data.vatAmount) > 0 ? "8%" : "Not taxable"))} · Tax: ${formatVND(Number(data.vatAmount || 0))}</p>

    <p><strong>Total: ${formatVND(Number(data.totalAmount))}</strong></p>

    <p><em>${escapeHtml(data.amountWords || "")}</em></p>

    <p class="muted">Lookup code: ${escapeHtml(data.lookupCode || data.invoiceNumber)} · Tax authority code: ${escapeHtml(data.taxAuthorityCode || "not yet sent to the tax authority")}</p>

  </div>

</body>

</html>

  `;

}



async function mapLoose(invoice: Record<string, any>): Promise<InvoiceDocumentData> {

  if (invoice.sellerName || invoice.kind) return invoice as InvoiceDocumentData;

  return await mapBackerInvoiceToDocument(invoice as any);

}



export async function getBackerInvoice(pledgeId: string) {

  return prisma.backer_invoices.findUnique({

    where: { pledgeId },

  });

}



export async function getBackerInvoiceByNumber(invoiceNumber: string) {

  return prisma.backer_invoices.findUnique({

    where: { invoiceNumber },

  });

}

