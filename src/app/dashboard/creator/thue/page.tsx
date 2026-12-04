import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { creatorTaxReport } from "@/lib/tax/ledger";
import { moneyFlowLabel, type MoneyFlow } from "@/lib/tax/money-flow";
import { formatVND } from "@/lib/utils";

export default async function CreatorTaxPage({
  searchParams,
}: {
  searchParams?: Promise<{ year?: string }>;
}) {
  const session = await auth();
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) redirect("/auth/login?callbackUrl=/dashboard/creator/thue");

  const params = searchParams ? await searchParams : {};
  const year = Number(params.year || new Date().getFullYear());
  const report = await creatorTaxReport(userId, Number.isFinite(year) ? year : new Date().getFullYear());
  const flows: MoneyFlow[] = ["NO_GIFT", "GIFT_NOW", "PREORDER"];
  const feeInvoices = await prisma.platform_invoices.findMany({
    where: { creatorId: userId },
    include: { campaigns: { select: { title: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return (
    <main className="min-h-screen bg-slate-50/50 px-6 py-24">
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Link href="/dashboard/creator" className="text-sm font-bold text-gray-400 hover:text-pgreen">
              ← Dashboard Creator
            </Link>
            <h1 className="mt-3 font-display text-4xl font-black text-gray-900">Tax ledger / statement</h1>
            <p className="mt-2 max-w-2xl text-sm text-gray-500">
              The marketplace does not withhold or file tax for you. This ledger: the buyer pays the listed price,
              and the estimated service fee is deducted on the creator side. Support with no reward = a certificate.
              A reward sold for immediate delivery = a VAT invoice from creator to backer. The platform fee = an invoice from the platform to the creator.
            </p>
          </div>
          <a
            href={`/api/creator/thue?year=${report.year}`}
            className="rounded-full bg-pgreen px-5 py-2.5 text-sm font-bold text-white"
          >
            Download CSV {report.year}
          </a>
        </div>

        {report.threshold.overThreshold ? (
          <div className="rounded-3xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
            Revenue in {report.year} is over the 1 billion VND threshold. A household or individual business needs e-invoices and must file under current law.
          </div>
        ) : (
          <div className="rounded-3xl border border-emerald-100 bg-white p-5 text-sm text-gray-600">
            Recorded revenue {formatVND(report.totals.gross)} / 1,000,000,000₫ household-business threshold for {report.year}.
            {formatVND(report.threshold.remaining)} left before the threshold.
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-4">
          <div className="rounded-4xl bg-white p-6 border border-gray-100">
            <div className="text-xs font-black uppercase tracking-widest text-gray-400">Revenue</div>
            <div className="mt-2 text-2xl font-black">{formatVND(report.totals.gross)}</div>
          </div>
          <div className="rounded-4xl bg-white p-6 border border-gray-100">
            <div className="text-xs font-black uppercase tracking-widest text-gray-400">Estimated platform fee</div>
            <div className="mt-2 text-2xl font-black">{formatVND(report.totals.fee)}</div>
          </div>
          <div className="rounded-4xl bg-white p-6 border border-gray-100">
            <div className="text-xs font-black uppercase tracking-widest text-gray-400">Estimated net</div>
            <div className="mt-2 text-2xl font-black text-pgreen">{formatVND(report.totals.net)}</div>
          </div>
          <div className="rounded-4xl bg-white p-6 border border-gray-100">
            <div className="text-xs font-black uppercase tracking-widest text-gray-400">Withheld on your behalf</div>
            <div className="mt-2 text-2xl font-black">0₫</div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {flows.map((flow) => {
            const bucket = report.byFlow[flow] || { count: 0, gross: 0, net: 0 };
            return (
              <div key={flow} className="rounded-4xl border border-gray-100 bg-white p-6">
                <div className="text-sm font-black">{moneyFlowLabel(flow)}</div>
                <p className="mt-2 text-sm text-gray-500">{bucket.count} orders · {formatVND(bucket.gross)}</p>
                {flow === "PREORDER" ? (
                  <p className="mt-2 text-xs text-amber-700">Pre-orders are not included in automatic tax settlement yet.</p>
                ) : null}
              </div>
            );
          })}
        </div>

        <div className="overflow-x-auto rounded-4xl border border-gray-100 bg-white">
          <table className="w-full min-w-[34rem] text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-400">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Revenue</th>
                <th className="px-4 py-3 text-right">Estimated fee</th>
                <th className="px-4 py-3">Document</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((row) => (
                <tr key={row.pledgeId} className="border-t border-gray-50">
                  <td className="px-4 py-3 text-gray-500">{new Date(row.createdAt).toLocaleDateString("vi-VN")}</td>
                  <td className="px-4 py-3">
                    <div className="font-semibold">{row.rewardTitle}</div>
                    <div className="text-xs text-gray-400">{row.campaignTitle}</div>
                  </td>
                  <td className="px-4 py-3">{moneyFlowLabel(row.flow)}</td>
                  <td className="px-4 py-3 text-right font-semibold">{formatVND(row.gross)}</td>
                  <td className="px-4 py-3 text-right">{formatVND(row.platformFee)}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      {row.certificateCode ? (
                        <Link href={`/chung-tu/${row.certificateCode}`} className="font-mono text-xs text-pgreen hover:underline">
                          {row.certificateCode}
                        </Link>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                      {row.invoiceNumber ? (
                        <Link href={`/hoa-don/${encodeURIComponent(row.invoiceNumber)}`} className="font-mono text-xs text-red-700 hover:underline">
                          Inv. {row.invoiceNumber}
                        </Link>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
              {report.rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-gray-400">No successful orders this year.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <p className="text-sm text-gray-500">
          See the legal framework:{" "}
          <Link href="/huong-dan/thue" className="font-bold text-pgreen hover:underline">tax guide</Link>.
        </p>

        <section className="overflow-x-auto rounded-4xl border border-gray-100 bg-white">
          <div className="border-b border-gray-100 px-4 py-3 text-sm font-black">Platform fee invoice (Platform → Creator)</div>
          <table className="w-full min-w-[34rem] text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase tracking-wider text-gray-400">
              <tr>
                <th className="px-4 py-3">Invoice no.</th>
                <th className="px-4 py-3">Campaign</th>
                <th className="px-4 py-3 text-right">Fee</th>
                <th className="px-4 py-3 text-right">VAT</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {feeInvoices.map((invoice) => (
                <tr key={invoice.id} className="border-t border-gray-50">
                  <td className="px-4 py-3">
                    <Link href={`/hoa-don/${encodeURIComponent(invoice.invoiceNumber)}`} className="font-mono text-xs text-red-700 hover:underline">
                      {invoice.invoiceNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{invoice.campaigns?.title}</td>
                  <td className="px-4 py-3 text-right">{formatVND(Number(invoice.amount))}</td>
                  <td className="px-4 py-3 text-right">{formatVND(Number(invoice.vatAmount))}</td>
                  <td className="px-4 py-3 text-xs">{invoice.status}</td>
                </tr>
              ))}
              {feeInvoices.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-400">No platform fee invoices yet.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  );
}
