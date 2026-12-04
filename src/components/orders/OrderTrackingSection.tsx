'use client';

import { useState } from 'react';
import { Map, Truck, ExternalLink, Copy, Check } from 'lucide-react';
import type { ShippingTrackingData } from '@/lib/shipping-tracker';
import TrackingMapModal from './TrackingMapModal';

interface OrderTrackingSectionProps {
  trackingData: ShippingTrackingData;
  goongMaptilesKey?: string | null;
}

export default function OrderTrackingSection({ trackingData, goongMaptilesKey }: OrderTrackingSectionProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!trackingData.trackingNumber) return;
    navigator.clipboard.writeText(trackingData.trackingNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isShippedOrDelivered = trackingData.fulfillmentStatus === 'SHIPPED' || trackingData.fulfillmentStatus === 'DELIVERED';

  return (
    <>
      <div className="mt-6 rounded-2xl bg-gradient-to-br from-emerald-50/70 via-white to-blue-50/40 p-5 border border-emerald-100/80 shadow-soft">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="flex h-2.5 w-2.5 relative">
                {isShippedOrDelivered && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                )}
                <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${isShippedOrDelivered ? 'bg-emerald-500' : 'bg-amber-400'}`}></span>
              </span>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                {trackingData.shippingProvider}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-slate-800">
                Tracking number: <span className="font-mono font-bold text-slate-900">{trackingData.trackingNumber || "Tracking code not issued"}</span>
              </p>
              {trackingData.trackingNumber && (
                <button
                  onClick={handleCopy}
                  className="text-slate-400 hover:text-emerald-700 transition p-1"
                  title="Copy code"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {trackingData.estimatedDelivery}
            </p>
            {trackingData.failureReason && (
              <p className="text-xs text-amber-700 font-medium mt-1">
                Reason: {trackingData.failureReason}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsModalOpen(true)}
              data-btn-type="gradient"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold text-white shadow-md shadow-emerald-600/20 hover:shadow-lg hover:shadow-emerald-600/30 active:scale-95 transition"
              style={{ background: 'var(--app-btn-gradient-bg, linear-gradient(135deg, var(--app-pgreen, #2E8B57), var(--app-fgreen, #6BCB77)))' }}
            >
              <Map className="w-4 h-4" />
              <span>View tracking map</span>
            </button>

            {trackingData.carrierWebsiteUrl && (
              <a
                href={trackingData.carrierWebsiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition shadow-sm"
                title={`Track on the ${trackingData.shippingProvider} website`}
              >
                <Truck className="w-3.5 h-3.5 text-emerald-600" />
                <ExternalLink className="w-3 h-3 text-slate-400" />
              </a>
            )}
          </div>
        </div>
      </div>

      <TrackingMapModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        data={trackingData}
        goongMaptilesKey={goongMaptilesKey}
      />
    </>
  );
}
