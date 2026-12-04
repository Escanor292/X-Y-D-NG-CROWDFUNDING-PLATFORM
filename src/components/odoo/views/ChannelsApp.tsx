"use client";

import Link from "next/link";
import { ArrowRight, Globe } from "lucide-react";

interface Props {
  activeSubTab: string;
  setActiveSubTab: (tab: string) => void;
  user?: any;
}

/** The ERP does not keep a second multi-channel dashboard. Every action lives in the creator hub. */
export function ChannelsApp(_props: Props) {
  return (
    <div className="p-6">
      <div className="mx-auto max-w-xl rounded-3xl border border-gray-100 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-pgreen/10 text-pgreen">
          <Globe size={22} />
        </div>
        <h2 className="font-display text-2xl font-black text-gray-900">Sales across channels</h2>
        <p className="mt-2 text-sm leading-relaxed text-gray-500">
          The marketplace, your own site, the Shopee sandbox, and POS share the creator's product inventory.
          This screen used to repeat those buttons with fake numbers.
        </p>
        <Link
          href="/dashboard/creator/channels"
          className="mt-6 inline-flex items-center gap-2 rounded-2xl gradient-green px-5 py-3 text-sm font-bold text-white"
        >
          Open the multi-channel sales hub
          <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
