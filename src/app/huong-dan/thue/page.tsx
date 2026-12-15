import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getBrandConfig } from "@/lib/brand-config";

export default async function CreatorTaxGuidePage() {
  const { brandName } = await getBrandConfig();
  return (
    <div className="max-w-4xl mx-auto px-6 py-16 pb-32 md:pb-16 min-h-screen">
      <Link
        href="/huong-dan/creator"
        className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-pgreen mb-8 transition"
      >
        <ArrowLeft size={16} />
        Classification guide
      </Link>

      <p className="text-xs font-black uppercase tracking-widest text-pgreen mb-3">
        Guide — not legal advice
      </p>
      <h1 className="font-display text-4xl md:text-5xl font-black text-gray-900 mb-4 tracking-tight">
        Tax, documents, and the books
      </h1>
      <p className="text-gray-500 text-lg leading-relaxed mb-10">
        Three money flows on the marketplace: support with no reward, a reward that ships now, and a reward that is pre-ordered.
        This page covers documents and the books. The percentages are the 2026 legal framework for comparison,
        not a promise that the marketplace withholds tax for you. Pre-orders do not settle tax automatically yet.
      </p>

      <section className="bg-amber-50 border border-amber-200 rounded-4xl p-6 mb-8 text-sm text-amber-950 leading-relaxed">
        {brandName} does <strong>not yet</strong> withhold, file, or pay tax on your behalf the way Shopee does. Creators track
        their own revenue, invoices, and returns. The marketplace issues a <strong>support certificate</strong> / <strong>payment receipt</strong>
        (not a VAT invoice), a CSV statement, and the Vault.
      </section>

      <section className="bg-white rounded-4xl border border-gray-100 p-8 mb-6">
        <h2 className="text-xl font-black text-gray-900 mb-4">Three money flows</h2>
        <ul className="text-sm text-gray-700 space-y-2 list-disc pl-5">
          <li><strong>Support without a reward:</strong> Guests (including those not signed in) enter an email. After reconciliation, a certificate is issued <code>TT-UH-YYYYMM-XXXX</code>, emailed to them; signing in with that email opens the Vault.</li>
          <li><strong>With reward — ships now:</strong> In-stock items. Buyers pay the listed price and do not see a +VAT line. The platform issues a payment receipt. Creators issue their own VAT invoice if eligible.</li>
          <li><strong>With reward — preorder:</strong> shares checkout/escrow, <strong>not yet</strong> auto-issue tax documents. To be decided later.</li>
        </ul>
      </section>

      <section className="bg-white rounded-4xl border border-gray-100 p-8 mb-6">
        <h2 className="text-xl font-black text-gray-900 mb-4">Who handles tax</h2>
        <ul className="text-sm text-gray-700 space-y-2 list-disc pl-5">
          <li>Individual / household: VAT + business personal income tax when yearly revenue exceeds the legal threshold (1 billion VND/year from 2026).</li>
          <li>Company: VAT + corporate income tax by legal entity; it issues invoices to buyers itself.</li>
          <li>Retail buyers do not see “+10% VAT” on the price — tax sits with the Creator, and the listed price is the amount due.</li>
        </ul>
      </section>

      <section className="bg-white rounded-4xl border border-gray-100 p-8 mb-6">
        <h2 className="text-xl font-black text-gray-900 mb-4">In-stock goods on the marketplace</h2>
        <p className="text-sm text-gray-600 mb-4">
          Only goods that ship now are in scope for this page.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="text-xs uppercase tracking-wider text-gray-400 border-b">
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Receive goods</th>
                <th className="py-2">Tax classification guidance</th>
              </tr>
            </thead>
            <tbody className="text-gray-700">
              <tr className="border-b border-gray-50">
                <td className="py-3 pr-3 font-semibold">Physical</td>
                <td className="py-3 pr-3">Ship / COD</td>
                <td className="py-3">Goods</td>
              </tr>
              <tr className="border-b border-gray-50">
                <td className="py-3 pr-3 font-semibold">File download</td>
                <td className="py-3 pr-3">Vault (DOWNLOAD)</td>
                <td className="py-3">Prepacked goods (ebooks, photos, videos)</td>
              </tr>
              <tr className="border-b border-gray-50">
                <td className="py-3 pr-3 font-semibold">License key</td>
                <td className="py-3 pr-3">Vault (LICENSE_KEY)</td>
                <td className="py-3">Prepacked goods</td>
              </tr>
              <tr className="border-b border-gray-50">
                <td className="py-3 pr-3 font-semibold">Digital stories</td>
                <td className="py-3 pr-3">Vault (read / file)</td>
                <td className="py-3">Prepacked goods</td>
              </tr>
              <tr>
                <td className="py-3 pr-3 font-semibold">Send email</td>
                <td className="py-3 pr-3">EMAIL</td>
                <td className="py-3">Goods if the file is ready; a service if made to order</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="bg-white rounded-4xl border border-gray-100 p-8 mb-6">
        <h2 className="text-xl font-black text-gray-900 mb-4">Invoices and documents</h2>
        <ul className="text-sm text-gray-700 space-y-2 list-disc pl-5">
          <li>No-reward support: certificate <code>/chung-tu</code>, no VAT invoice is issued.</li>
          <li>Reward ships now: VAT invoice issued by <strong>Creator</strong> issued to the buyer — view <code>/hoa-don/[number]</code>.</li>
          <li>Platform service fee: VAT invoice <strong>Platform → Creator</strong> (serial 1C26TTF).</li>
          <li>Households / individuals with yearly revenue over 1 billion: e-invoices and filing required.</li>
          <li>The 8% service fee is deducted from the Creator, not added to the backer price. A tax-authority code exists only after filing with the tax office — this is currently an internal document in the correct form.</li>
          <li>Creators view the ledger at <Link href="/dashboard/creator/thue" className="text-pgreen font-bold hover:underline">/dashboard/creator/thue</Link>. Look up the invoice number at <Link href="/lookup" className="text-pgreen font-bold hover:underline">/lookup</Link>.</li>
        </ul>
      </section>

      <p className="text-sm text-gray-500 leading-relaxed">
        Binding terms:{" "}
        <Link href="/policy/creator" className="text-pgreen font-bold hover:underline">
          Creator terms
        </Link>
        . A/B classification:{" "}
        <Link href="/huong-dan/creator" className="text-pgreen font-bold hover:underline">
          campaign guide
        </Link>
        .
      </p>
    </div>
  );
}
