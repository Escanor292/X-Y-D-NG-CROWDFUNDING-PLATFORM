"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { EkycWizard } from "@/components/kyc/EkycWizard";
import { ManualKycForm } from "@/components/kyc/ManualKycForm";
import { useBrandName } from "@/i18n";

function KycInner() {
  const brandName = useBrandName();
  const params = useSearchParams();
  const nextHref = params.get("next") || "/dashboard";
  const [ekycEnabled, setEkycEnabled] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/kyc/mode")
      .then((r) => r.json())
      .then((data) => setEkycEnabled(data.ekycEnabled !== false))
      .catch(() => setEkycEnabled(true));
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50/40 px-4 py-12">
      <div className="mx-auto max-w-3xl">
        <p className="mb-2 text-xs font-black uppercase tracking-widest text-emerald-700">{brandName}</p>
        <h1 className="mb-2 text-4xl font-black text-gray-900">
          {ekycEnabled === false ? "Identity verification" : "Digital identity verification"}
        </h1>
        <p className="mb-4 text-gray-600">
          {ekycEnabled === false
            ? "Submit ID card photos. Admin reviews the application manually."
            : "Photograph your ID and a portrait. The system reads the code on the card to fill the form, then an admin reviews it."}
        </p>
        <div className="mb-8 flex flex-wrap gap-3 text-sm">
          <Link className="font-bold text-emerald-700 underline" href="/upgrade/individual">Upgrade to fundraise (individual)</Link>
          {ekycEnabled !== false && (
            <Link className="font-bold text-emerald-700 underline" href="/kyc/to-chuc">Organization verification</Link>
          )}
        </div>
        {ekycEnabled === null ? (
          <div className="rounded-3xl border bg-white p-8 text-gray-400">Loading identity mode...</div>
        ) : ekycEnabled ? (
          <EkycWizard nextHref={nextHref} />
        ) : (
          <ManualKycForm nextHref={nextHref} />
        )}
      </div>
    </div>
  );
}

export default function KycPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-gray-400">Loading...</div>}>
      <KycInner />
    </Suspense>
  );
}
