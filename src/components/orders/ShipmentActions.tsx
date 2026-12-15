'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FlaskConical, Truck, CheckCircle2, AlertTriangle, RotateCcw, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const CARRIERS = [
  { value: 'Giao Hàng Tiết Kiệm (GHTK)', label: 'GHTK (Economy Delivery)' },
  { value: 'Viettel Post', label: 'Viettel Post' },
  { value: 'Giao Hàng Nhanh (GHN)', label: 'GHN (Express Delivery)' },
  { value: 'Shopee Express (SPX)', label: 'Shopee Express (SPX)' },
  { value: 'J&T Express', label: 'J&T Express' },
];

interface ShipmentActionsProps {
  pledgeId: string;
  status: string;
  currentCarrier?: string | null;
  currentTrackingNumber?: string | null;
}

export default function ShipmentActions({
  pledgeId,
  status,
  currentCarrier,
  currentTrackingNumber,
}: ShipmentActionsProps) {
  const router = useRouter();
  const [carrier, setCarrier] = useState(currentCarrier || CARRIERS[0].value);
  const [busy, setBusy] = useState(false);

  const simulateStep = async (targetStatus: 'SHIPPED' | 'DELIVERED' | 'DELIVERY_FAILED' | 'RETURNED') => {
    setBusy(true);
    try {
      const response = await fetch(`/api/orders/${pledgeId}/simulate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetStatus,
          carrier,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Could not run simulation');
      toast.success(data.message || 'Simulation status updated');
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Simulation failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-8 rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/50 p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-sm">
            <FlaskConical className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900">Simulate post office & shipping</h4>
            <p className="text-[0.6875rem] text-slate-500">
              Enabled from Admin simulation mode. Click to simulate courier and warehouse progress.
            </p>
          </div>
        </div>

        {/* Simulated carrier */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-600 whitespace-nowrap">Carrier:</span>
          <select
            value={carrier}
            onChange={(e) => setCarrier(e.target.value)}
            disabled={busy}
            className="text-xs font-bold rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            {CARRIERS.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Simulated action buttons */}
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          onClick={() => simulateStep('SHIPPED')}
          disabled={busy || status === 'SHIPPED'}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold shadow-sm transition active:scale-95 ${
            status === 'SHIPPED'
              ? 'bg-blue-100 text-blue-700 opacity-70 cursor-not-allowed'
              : 'bg-blue-600 hover:bg-blue-700 text-white'
          }`}
        >
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Truck className="w-3.5 h-3.5" />}
          <span>1. Dispatched from the post office (In transit)</span>
        </button>

        <button
          type="button"
          onClick={() => simulateStep('DELIVERED')}
          disabled={busy || status === 'DELIVERED'}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold shadow-sm transition active:scale-95 ${
            status === 'DELIVERED'
              ? 'bg-emerald-100 text-emerald-800 opacity-70 cursor-not-allowed'
              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
          }`}
        >
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
          <span>2. Delivered successfully</span>
        </button>

        <button
          type="button"
          onClick={() => simulateStep('DELIVERY_FAILED')}
          disabled={busy || status === 'DELIVERY_FAILED'}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 transition shadow-sm active:scale-95"
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Delivery failed</span>
        </button>

        <button
          type="button"
          onClick={() => simulateStep('RETURNED')}
          disabled={busy || status === 'RETURNED'}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition shadow-sm active:scale-95"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Return goods to</span>
        </button>
      </div>

      {currentTrackingNumber && (
        <p className="text-[0.6875rem] text-slate-500 italic">
          * This order already has a tracking number: <strong className="font-mono text-slate-700">{currentTrackingNumber}</strong>. Click "View movement map" above to see the parcel update in real time.
        </p>
      )}
    </div>
  );
}
