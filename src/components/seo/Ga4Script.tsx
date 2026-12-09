"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import { normalizeGa4Id } from "@/lib/seo";
import { ANALYTICS_CONSENT_EVENT, getProductAnalyticsConsent } from "@/lib/analytics-client";

export function Ga4Script({ measurementId }: { measurementId?: string | null }) {
  const id = normalizeGa4Id(measurementId);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    setAllowed(getProductAnalyticsConsent());
    const onChange = () => setAllowed(getProductAnalyticsConsent());
    window.addEventListener(ANALYTICS_CONSENT_EVENT, onChange);
    return () => window.removeEventListener(ANALYTICS_CONSENT_EVENT, onChange);
  }, []);

  if (!id || !allowed) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${id}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${id}',{anonymize_ip:true});`}
      </Script>
    </>
  );
}
