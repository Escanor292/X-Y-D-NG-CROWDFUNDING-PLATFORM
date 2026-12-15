import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { InvoiceDocument, type InvoiceDocumentData } from "@/components/invoice/InvoiceDocument";
import { getVatInvoiceView } from "@/lib/invoice-generator";
import { getBrandConfig } from "@/lib/brand-config";
import PrintInvoiceButton from "./PrintInvoiceButton";

export const dynamic = "force-dynamic";

function maskText(value?: string | null, visibleTail = 4) {
  if (!value) return null;
  if (value.length <= visibleTail) return "****";
  return `${"*".repeat(Math.min(8, value.length - visibleTail))}${value.slice(-visibleTail)}`;
}

function maskEmail(email?: string | null) {
  if (!email || !email.includes("@")) return maskText(email, 2);
  const [local, domain] = email.split("@");
  return `${local.slice(0, 2)}***@${domain}`;
}

function redactInvoiceForPublic(data: InvoiceDocumentData): InvoiceDocumentData {
  return {
    ...data,
    backerEmail: maskEmail(data.backerEmail),
    backerPhone: maskText(data.backerPhone, 3),
    backerAddress: data.backerAddress ? "[Ẩn vì quyền riêng tư — đăng nhập chủ sở hữu để xem]" : null,
    backerTaxCode: maskText(data.backerTaxCode, 3),
    backerIdCard: maskText(data.backerIdCard, 4),
    backerBank: maskText(data.backerBank, 4),
  };
}

export default async function VatInvoicePage({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  const { number } = await params;
  const decoded = decodeURIComponent(number);
  const [data, brand] = await Promise.all([
    getVatInvoiceView(decoded),
    getBrandConfig(),
  ]);
  if (!data) notFound();

  const session = await auth().catch(() => null);
  const user = session?.user as { id?: string; role?: string; isAdmin?: boolean } | undefined;
  let canViewFullPii = Boolean(user?.role === "ADMIN" || user?.isAdmin);

  if (!canViewFullPii && user?.id) {
    const [backerInv, platformInv] = await Promise.all([
      prisma.backer_invoices.findUnique({
        where: { invoiceNumber: data.invoiceNumber },
        select: { pledges: { select: { userId: true } } },
      }),
      prisma.platform_invoices.findUnique({
        where: { invoiceNumber: data.invoiceNumber },
        select: { creatorId: true },
      }),
    ]);
    if (backerInv?.pledges?.userId === user.id || platformInv?.creatorId === user.id) {
      canViewFullPii = true;
    }
  }

  const viewData = canViewFullPii ? data : redactInvoiceForPublic(data);

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-16 print:bg-white print:px-0 print:py-0">
      <div className="mx-auto max-w-[210mm] space-y-4 print:space-y-0">
        {!canViewFullPii && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 print:hidden">
            Để tuân thủ Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15, thông tin cá nhân (email, SĐT, địa chỉ, MST, CCCD) trên bản tra cứu công khai đã được che mờ.{" "}
            <Link href={`/auth/login?callbackUrl=${encodeURIComponent(`/hoa-don/${encodeURIComponent(data.invoiceNumber)}`)}`} className="font-bold underline">
              Đăng nhập tài khoản chủ sở hữu
            </Link>{" "}
            để xem đầy đủ.
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-pgreen">VAT invoice</p>
            <h1 className="text-2xl font-black text-gray-900">{viewData.invoiceNumber}</h1>
          </div>
          <div className="flex gap-2">
            <PrintInvoiceButton />
            <Link href={`/lookup?transactionId=${encodeURIComponent(viewData.lookupCode || viewData.invoiceNumber)}`} className="rounded-full border px-4 py-2 text-sm font-bold text-gray-600">
              Lookup
            </Link>
          </div>
        </div>
        <InvoiceDocument data={viewData} brandName={brand.brandName} />
      </div>
    </main>
  );
}
