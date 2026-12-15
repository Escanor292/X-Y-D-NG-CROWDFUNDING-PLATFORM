'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import {
  X,
  Truck,
  ExternalLink,
  Copy,
  Check,
  MapPin,
  Clock,
  ShieldCheck,
  CheckCircle2,
  Package,
} from 'lucide-react';
import type { ShippingTrackingData } from '@/lib/shipping-tracker';

const TrackingMapInner = dynamic(() => import('./TrackingMapInner'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[360px] bg-slate-50 flex flex-col items-center justify-center rounded-2xl border border-slate-100 animate-pulse text-slate-400 gap-2">
      <Truck className="w-8 h-8 text-emerald-500 animate-bounce" />
      <span className="text-xs font-semibold">Loading tracking map...</span>
    </div>
  ),
});

interface TrackingMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: ShippingTrackingData;
  goongMaptilesKey?: string | null;
}

export default function TrackingMapModal({ isOpen, onClose, data, goongMaptilesKey }: TrackingMapModalProps) {
  const [copied, setCopied] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(data.currentCheckpointIndex);

  if (!isOpen) return null;

  const handleCopy = () => {
    if (!data.trackingNumber) return;
    navigator.clipboard.writeText(data.trackingNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl bg-white rounded-4xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-emerald-50/50 via-white to-blue-50/30">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-100/70 text-emerald-700 flex items-center justify-center shadow-sm">
              <Truck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900">Delivery route</h2>
                <span className="px-2.5 py-0.5 rounded-full text-[0.6875rem] font-bold bg-emerald-100 text-emerald-800">
                  {data.shippingProvider}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                <span>Expected: <strong className="text-slate-700">{data.estimatedDelivery}</strong></span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-700 flex items-center justify-center transition"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tracking number and address summary */}
        <div className="px-6 py-3 bg-slate-50/70 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500">Tracking number:</span>
            {data.trackingNumber ? (
              <span className="font-mono font-bold text-slate-800 bg-white px-2.5 py-1 rounded-lg border border-slate-200 flex items-center gap-2">
                {data.trackingNumber}
                <button
                  onClick={handleCopy}
                  className="text-slate-400 hover:text-emerald-600 transition"
                  title="Copy code"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </span>
            ) : (
              <span className="italic text-slate-400">Creating postal tracking number</span>
            )}
            {copied && <span className="text-[0.6875rem] text-emerald-600 font-semibold">Copied!</span>}
          </div>

          <div className="flex items-center gap-1.5 text-slate-600 max-w-sm truncate" title={data.shippingAddress || undefined}>
            <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span className="truncate">{data.shippingAddress || "No address yet"}</span>
          </div>
        </div>

        {/* Modal Main Content: Split Map & Timeline */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-0 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
          {/* Left column: Leaflet route map */}
          <div className="lg:col-span-7 p-4 sm:p-5 flex flex-col">
            <div className="flex-1 min-h-[340px] sm:min-h-[400px]">
              <TrackingMapInner
                data={data}
                activeCheckpointIndex={selectedIdx}
                onSelectCheckpoint={setSelectedIdx}
                goongMaptilesKey={goongMaptilesKey}
              />
            </div>
            <p className="text-[0.6875rem] text-slate-400 mt-2 text-center flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Live map of sorting and transit hubs from the carrier
            </p>
          </div>

          {/* Right column: delivery timeline */}
          <div className="lg:col-span-5 p-4 sm:p-6 bg-white overflow-y-auto max-h-[460px]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Transit hub details
            </h3>

            <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200">
              {data.checkpoints.map((cp, idx) => {
                const isSelected = idx === selectedIdx;
                const isCompleted = cp.status === 'COMPLETED';
                const isActive = cp.status === 'ACTIVE';
                const isReturn = Boolean(cp.isReturn);

                return (
                  <div
                    key={cp.id}
                    onClick={() => setSelectedIdx(idx)}
                    className={`relative cursor-pointer transition rounded-xl p-2.5 -ml-2.5 ${
                      isSelected
                        ? isReturn
                          ? 'bg-amber-50/70 border border-amber-200 shadow-sm'
                          : 'bg-emerald-50/70 border border-emerald-200 shadow-sm'
                        : 'hover:bg-slate-50'
                    }`}
                  >
                    {/* Circle icon on the timeline line */}
                    <div className="absolute -left-[19px] top-4">
                      {isCompleted ? (
                        <div className={`w-5 h-5 rounded-full ${isReturn ? 'bg-amber-500' : 'bg-emerald-500'} text-white flex items-center justify-center shadow-sm`}>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </div>
                      ) : isActive ? (
                        <div className="relative flex items-center justify-center">
                          <span className={`absolute w-5 h-5 rounded-full ${isReturn ? 'bg-amber-400' : 'bg-emerald-400'} opacity-75 animate-ping`}></span>
                          <div className={`w-5 h-5 rounded-full ${isReturn ? 'bg-amber-600' : 'bg-emerald-600'} text-white flex items-center justify-center shadow`}>
                            <Truck className="w-3 h-3" />
                          </div>
                        </div>
                      ) : (
                        <div className="w-4 h-4 rounded-full bg-white border-2 border-slate-300 ml-0.5" />
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className={`text-sm font-bold ${isActive || isSelected ? (isReturn ? 'text-amber-800' : 'text-emerald-800') : isCompleted ? 'text-slate-800' : 'text-slate-400'}`}>
                          {cp.title}
                        </span>
                        <span className="text-[0.6875rem] text-slate-400 whitespace-nowrap">{cp.time}</span>
                      </div>

                      <div className="text-xs text-slate-600 flex items-center gap-1 font-medium">
                        <MapPin className={`w-3 h-3 ${isReturn ? 'text-amber-600' : 'text-emerald-600'} flex-shrink-0`} />
                        <span>{cp.locationName}</span>
                      </div>

                      <p className="text-xs text-slate-500 leading-relaxed">
                        {cp.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Package className="w-4 h-4 text-emerald-600" />
            <span>Recipient: <strong className="text-slate-700">{data.recipientName}</strong></span>
          </div>

          <div className="flex items-center gap-2">
            {data.carrierWebsiteUrl && (
              <a
                href={data.carrierWebsiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 transition shadow-sm"
              >
                <span>View on the {data.shippingProvider} site</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              </a>
            )}

            <button
              onClick={onClose}
              className="px-5 py-2 rounded-full text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition shadow-sm"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
