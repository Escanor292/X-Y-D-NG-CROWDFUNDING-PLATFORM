import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function CreatorGuidePage() {
  return (
    <div className="max-w-4xl mx-auto px-6 py-16 pb-32 md:pb-16 min-h-screen">
      <Link
        href="/policy"
        className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-pgreen mb-8 transition"
      >
        <ArrowLeft size={16} />
        Policy center
      </Link>

      <p className="text-xs font-black uppercase tracking-widest text-pgreen mb-3">
        A guide — not legal advice
      </p>
      <h1 className="font-display text-4xl md:text-5xl font-black text-gray-900 mb-4 tracking-tight">
        Three money flows on the marketplace
      </h1>
      <p className="text-gray-500 text-lg leading-relaxed mb-10">
        There is no fourth type called “in development”. Support without a reward is one flow. A reward is either ship now or pre-order.
      </p>

      <div className="grid md:grid-cols-3 gap-4 mb-10">
        <section className="bg-white rounded-4xl border border-gray-100 p-7">
          <p className="text-xs font-black uppercase tracking-widest text-gray-400 mb-2">Group A</p>
          <h2 className="text-xl font-black text-gray-900 mb-3">No-reward support</h2>
          <ul className="text-sm text-gray-600 space-y-2 list-disc pl-5">
            <li>Could not create reward.</li>
            <li>The backer does not receive a file, key, goods, or credit.</li>
            <li>ONLINE payment.</li>
          </ul>
        </section>
        <section className="bg-white rounded-4xl border border-pgreen/20 p-7">
          <p className="text-xs font-black uppercase tracking-widest text-pgreen mb-2">Group B — ships now</p>
          <h2 className="text-xl font-black text-gray-900 mb-3">With reward, in stock</h2>
          <ul className="text-sm text-gray-600 space-y-2 list-disc pl-5">
            <li>Once paid, it ships or goes to your Library.</li>
            <li>Physical items can be COD.</li>
            <li>In-stock goods tax uses this flow.</li>
          </ul>
        </section>
        <section className="bg-white rounded-4xl border border-amber-200 p-7">
          <p className="text-xs font-black uppercase tracking-widest text-amber-700 mb-2">Group B — pre-order</p>
          <h2 className="text-xl font-black text-gray-900 mb-3">With reward, ships later</h2>
          <ul className="text-sm text-gray-600 space-y-2 list-disc pl-5">
            <li>There is an expected delivery date, and a deposit can be collected.</li>
            <li>This is still a sale, not support without a reward.</li>
            <li>Tax / withholding — see later.</li>
          </ul>
        </section>
      </div>

      <section className="bg-white rounded-4xl border border-gray-100 p-8 mb-6">
        <h2 className="text-xl font-black text-gray-900 mb-3">How rewards are delivered</h2>
        <ul className="text-sm text-gray-700 space-y-2 list-disc pl-5">
          <li>Physical — ship / COD.</li>
          <li>File downloads, license codes, and digital stories — Library.</li>
          <li>Send email — file by mail.</li>
        </ul>
        <p className="text-sm text-gray-600 mt-4">
          Tax on goods that ship now:{" "}
          <Link href="/huong-dan/thue" className="text-pgreen font-bold hover:underline">
            /huong-dan/thue
          </Link>
          .
        </p>
      </section>

      <section className="bg-cream/60 rounded-4xl border border-gray-100 p-8 mb-6">
        <h2 className="text-xl font-black text-gray-900 mb-3">Checklist before going public</h2>
        <ul className="text-sm text-gray-700 space-y-2 list-disc pl-5">
          <li>Identity verified.</li>
          <li>If there is no reward, don't create one.</li>
          <li>If there is a reward, choose ship now or preorder — do not leave the date blank for a preorder.</li>
          <li>Don't paste a personal account number when using the intermediary model.</li>
        </ul>
      </section>

      <p className="text-sm text-gray-500 leading-relaxed">
        Binding terms:{" "}
        <Link href="/policy/creator" className="text-pgreen font-bold hover:underline">
          Creator terms
        </Link>
        .
      </p>
    </div>
  );
}
