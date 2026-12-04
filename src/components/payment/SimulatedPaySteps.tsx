"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import OnlinePaymentPicker, { type OnlineChannel, type SavedPaymentMethod } from "@/components/campaign/OnlinePaymentPicker";

export default function SimulatedPaySteps({
  pledgeId,
  qrUrl,
  onDone,
}: {
  pledgeId: string;
  qrUrl?: string | null;
  onDone?: (confirmationUrl: string) => void;
}) {
  const router = useRouter();
  const [methods, setMethods] = useState<SavedPaymentMethod[]>([]);
  const [channel, setChannel] = useState<OnlineChannel>("QR");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saveMethod, setSaveMethod] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/payment-methods")
      .then((response) => response.ok ? response.json() : null)
      .then((data) => {
        if (Array.isArray(data?.methods)) setMethods(data.methods);
      })
      .catch(() => undefined);
  }, []);

  async function confirm() {
    if (channel !== "QR" && !selectedId) {
      setError("Add a new card or choose a saved card. VietQR does not need a card.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/payments/simulate-settle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pledgeId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not confirm");
      if (onDone) onDone(data.confirmationUrl);
      else if (data.confirmationUrl) router.push(data.confirmationUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not confirm");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4 rounded-3xl border border-amber-200 bg-amber-50 p-4">
      <p className="text-sm font-semibold text-amber-950">Simulation is on. Complete the payment steps below. No real money is charged.</p>
      <OnlinePaymentPicker
        savedMethods={methods}
        isAuthenticated
        channel={channel}
        selectedPaymentMethodId={selectedId}
        savePaymentMethod={saveMethod}
        onChannelChange={setChannel}
        onSelectSavedMethod={setSelectedId}
        onSavePaymentMethodChange={setSaveMethod}
        onMethodLinked={(method) => {
          setMethods((current) => [method, ...current.filter((item) => item.id !== method.id)]);
          setSelectedId(method.id);
        }}
      />
      {channel === "QR" && qrUrl ? (
        <img src={qrUrl} alt="Simulated VietQR code" className="mx-auto w-56 rounded-2xl border bg-white p-2" />
      ) : null}
      <button type="button" disabled={busy} onClick={confirm} className="h-11 w-full rounded-2xl bg-[#1C432B] text-sm font-bold text-white disabled:opacity-60">
        {busy ? "Recording..." : "Confirm payment"}
      </button>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
    </div>
  );
}
