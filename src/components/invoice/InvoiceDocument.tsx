import { DEFAULT_BRAND_NAME } from "@/lib/brand-shared";

export type InvoiceDocumentData = {
  invoiceNumber: string;
  issuedAt: string;
  transactionId?: string | null;
  paymentMethod?: string | null;
  backerName: string;
  backerEmail?: string | null;
  backerPhone?: string | null;
  companyName?: string | null;
  backerTaxCode?: string | null;
  backerAddress?: string | null;
  backerIdCard?: string | null;
  backerBank?: string | null;
  budgetRelationCode?: string | null;
  campaignTitle: string;
  itemUnit?: string | null;
  quantity?: number;
  amount: number;
  tipAmount?: number;
  platformFee?: number;
  vatAmount?: number;
  vatRateLabel?: string | null;
  totalAmount: number;
  amountWords?: string | null;
  sellerName?: string | null;
  sellerTaxCode?: string | null;
  sellerAddress?: string | null;
  sellerPhone?: string | null;
  sellerBank?: string | null;
  invoiceSymbol?: string | null;
  taxAuthorityCode?: string | null;
  lookupCode?: string | null;
  kind?: "SALE" | "PLATFORM_FEE" | null;
};

function money(amount: number) {
  return new Intl.NumberFormat("vi-VN").format(Math.round(amount || 0));
}

function Field({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="grid grid-cols-[9.5rem_1fr] gap-2 border-b border-gray-300 py-0.5 text-[0.75rem] sm:grid-cols-[11rem_1fr] sm:text-[0.8125rem]">
      <span className="text-gray-500">{label}:</span>
      <span className="font-medium text-gray-900">{value || "\u00a0"}</span>
    </div>
  );
}

export function InvoiceDocument({
  data,
  brandName = DEFAULT_BRAND_NAME,
}: {
  data: InvoiceDocumentData;
  brandName?: string;
}) {
  const safeBrandName = brandName.trim() || DEFAULT_BRAND_NAME;
  const qty = data.quantity && data.quantity > 0 ? data.quantity : 1;
  const goods = data.amount;
  const vat = data.vatAmount || 0;
  const total = data.totalAmount || goods + vat;
  const symbol = data.invoiceSymbol || "1C26TTF";
  const sellerName = data.sellerName || `${safeBrandName} Platform Limited Liability Company`;
  const number = data.invoiceNumber.replace(/^(INV-|PI-|TTF-)/i, "");
  const vatLabel = data.vatRateLabel || (vat > 0 ? "8%" : "Not subject to VAT");
  const kindLabel = data.kind === "PLATFORM_FEE" ? "Platform service-fee invoice" : "Sales invoice / gift receipt";

  return (
    <article className="relative mx-auto w-full max-w-[210mm] overflow-hidden bg-white px-4 py-5 text-gray-900 shadow-[0_18px_50px_rgba(26,31,28,0.12)] print:shadow-none sm:px-8 sm:py-7">
      <p className="text-center text-[0.5625rem] leading-relaxed text-gray-500 sm:text-[0.625rem]">
        E-invoice software provider: VNPT Business Center — Telecommunications Services Corporation branch.
      </p>

      <header className="mt-3 grid gap-3 border-b-2 border-red-700 pb-3 sm:grid-cols-[1fr_2fr_1fr] sm:items-start">
        <div className="flex items-center gap-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-emerald-800 font-black text-emerald-800">
            TT
          </div>
          <div>
            <p className="text-sm font-black leading-tight text-emerald-800">{safeBrandName.toLocaleUpperCase("vi-VN")}</p>
            <p className="text-[0.625rem] uppercase tracking-wider text-gray-500">Crowdfunding</p>
          </div>
        </div>
        <div className="text-center">
          <h1 className="text-xl font-black uppercase leading-tight text-red-700 sm:text-2xl">
            Value-added tax invoice
          </h1>
          <p className="mt-1 text-sm">{data.issuedAt}</p>
          <p className="mt-0.5 text-[0.6875rem] text-gray-500">{kindLabel}</p>
        </div>
        <div className="text-right text-[0.75rem] leading-relaxed sm:text-[0.8125rem]">
          <p>
            Serial: <strong>{symbol}</strong>
          </p>
          <p>
            No.: <strong className="text-red-700">{number}</strong>
          </p>
        </div>
      </header>

      <section className="mt-4 space-y-0.5 text-[0.75rem] sm:text-[0.8125rem]">
        <p>
          <span className="text-gray-500">Seller:</span>{" "}
          <strong className="uppercase">{sellerName}</strong>
        </p>
        <p>
          <span className="text-gray-500">Tax ID:</span>{" "}
          <strong>{data.sellerTaxCode || "—"}</strong>
        </p>
        <p>
          <span className="text-gray-500">Address:</span> {data.sellerAddress || "—"}
        </p>
        <p>
          <span className="text-gray-500">Phone:</span> {data.sellerPhone || "—"}
        </p>
        <p>
          <span className="text-gray-500">Account number:</span> {data.sellerBank || "—"}
        </p>
      </section>

      <section className="mt-4 border border-gray-400">
        <Field label="Buyer full name" value={data.backerName} />
        <Field label="Company name" value={data.companyName} />
        <Field label="Tax ID" value={data.backerTaxCode} />
        <Field label="Address" value={data.backerAddress} />
        <Field label="Citizen ID" value={data.backerIdCard} />
        <Field label="Payment method" value={data.paymentMethod} />
        <Field label="Budget-related unit code" value={data.budgetRelationCode} />
        <Field label="Account number" value={data.backerBank} />
      </section>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[540px] border-collapse border border-gray-800 text-left text-[0.75rem] sm:text-[0.8125rem]">
          <thead>
            <tr className="bg-gray-50">
              <th className="border border-gray-800 px-2 py-1.5">No.</th>
              <th className="border border-gray-800 px-2 py-1.5">Goods and services</th>
              <th className="border border-gray-800 px-2 py-1.5">Unit</th>
              <th className="border border-gray-800 px-2 py-1.5 text-right">Quantity</th>
              <th className="border border-gray-800 px-2 py-1.5 text-right">Unit price</th>
              <th className="border border-gray-800 px-2 py-1.5 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-gray-800 px-2 py-2 text-center">1</td>
              <td className="border border-gray-800 px-2 py-2">{data.campaignTitle}</td>
              <td className="border border-gray-800 px-2 py-2">{data.itemUnit || "Time"}</td>
              <td className="border border-gray-800 px-2 py-2 text-right">{qty}</td>
              <td className="border border-gray-800 px-2 py-2 text-right">{money(goods / qty)}</td>
              <td className="border border-gray-800 px-2 py-2 text-right">{money(goods)}</td>
            </tr>
            {data.tipAmount && data.tipAmount > 0 ? (
              <tr>
                <td className="border border-gray-800 px-2 py-2 text-center">2</td>
                <td className="border border-gray-800 px-2 py-2">Tip to support the platform</td>
                <td className="border border-gray-800 px-2 py-2">Time</td>
                <td className="border border-gray-800 px-2 py-2 text-right">1</td>
                <td className="border border-gray-800 px-2 py-2 text-right">{money(data.tipAmount)}</td>
                <td className="border border-gray-800 px-2 py-2 text-right">{money(data.tipAmount)}</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <section className="mt-3 space-y-1 text-[0.8125rem]">
        <div className="flex justify-between">
          <span>Goods total:</span>
          <strong>{money(goods + (data.tipAmount || 0))}</strong>
        </div>
        <div className="flex justify-between">
          <span>VAT rate: {vatLabel}</span>
          <span>
            VAT: <strong>{money(vat)}</strong>
          </span>
        </div>
        <div className="flex justify-between border-t border-gray-200 pt-1 text-[0.9375rem]">
          <span>Total amount due:</span>
          <strong>{money(total)}</strong>
        </div>
        {data.amountWords ? (
          <p className="text-[0.75rem] italic text-gray-600">Amount in words: {data.amountWords}</p>
        ) : null}
      </section>

      <section className="mt-8 grid grid-cols-3 gap-2 text-center text-[0.6875rem] sm:text-[0.75rem]">
        <div>
          <p className="font-semibold">Buyer</p>
          <p className="text-gray-500">(Sign and print your full name)</p>
        </div>
        <div>
          <p className="font-semibold">Seller</p>
          <p className="text-gray-500">(Sign, stamp, and print your full name)</p>
        </div>
        <div>
          <p className="font-semibold">Head of unit</p>
          <p className="text-gray-500">(Sign, stamp, and print your full name)</p>
        </div>
      </section>

      <footer className="mt-6 space-y-1 text-center text-[0.625rem] text-gray-500 sm:text-[0.6875rem]">
        <p>(Verify when issuing, delivering, and receiving the invoice)</p>
        {data.taxAuthorityCode ? <p>Tax authority code: {data.taxAuthorityCode}</p> : (
          <p>Tax authority code: not sent to the tax authority — an internal document in the e-invoice format.</p>
        )}
        <p>Lookup code: {data.lookupCode || data.invoiceNumber}</p>
        <p>Transaction code: {data.transactionId || "—"}</p>
        {data.backerEmail ? <p>Buyer email: {data.backerEmail}</p> : null}
        {data.backerPhone ? <p>Buyer phone: {data.backerPhone}</p> : null}
      </footer>
    </article>
  );
}
