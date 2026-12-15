"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SettleButton({ pledgeId }: { pledgeId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const settle = async () => {
    if (!confirm("Confirm funds are in the intermediary account and issue documents?")) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/pledges/${pledgeId}/settle`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not reconcile");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reconciliation error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={settle}
        disabled={loading}
        className="rounded-full bg-emerald-600 px-3 py-1.5 text-[0.625rem] font-black uppercase tracking-widest text-white disabled:opacity-50"
      >
        {loading ? "..." : "Reconciliation"}
      </button>
      {error ? <p className="mt-1 text-[0.625rem] text-red-600">{error}</p> : null}
    </div>
  );
}
