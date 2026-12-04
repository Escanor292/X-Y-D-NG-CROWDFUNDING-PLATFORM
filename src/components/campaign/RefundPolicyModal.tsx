"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { getFundingModelDescription, getFundingModelLabel, type FundingModel } from "@/lib/funding-model";

interface RefundPolicyModalProps {
  open: boolean;
  onClose: () => void;
  fundingModel?: FundingModel | string | null;
}

export default function RefundPolicyModal({ open, onClose, fundingModel }: RefundPolicyModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const model: FundingModel = fundingModel === "KEEP_IT_ALL" ? "KEEP_IT_ALL" : "ALL_OR_NOTHING";

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose]);

  if (!mounted || !open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="refund-modal-title"
    >
      <div
        ref={dialogRef}
        className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto"
      >
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between rounded-t-2xl">
          <h2 id="refund-modal-title" className="font-bold text-lg text-gray-900">
            Refund policy
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 transition p-1 rounded-lg hover:bg-gray-100"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="px-6 py-5 space-y-6 text-sm text-gray-600">
          <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4">
            <p className="font-semibold text-indigo-800 mb-1">
              This campaign uses {getFundingModelLabel(model)}
            </p>
            <p>{getFundingModelDescription(model)}</p>
          </div>

          {model === "ALL_OR_NOTHING" ? (
            <section>
              <h3 className="font-semibold text-gray-800 mb-2">When can I get a refund?</h3>
              <ul className="space-y-2 list-disc list-inside text-gray-600">
                <li>Expires before the goal → refunded to supporters</li>
                <li>Creator canceled the campaign before it ended</li>
                <li>The platform detects a breach of the terms</li>
              </ul>
            </section>
          ) : (
            <section>
              <h3 className="font-semibold text-gray-800 mb-2">Keep-It-All: no refund if the goal is missed</h3>
              <ul className="space-y-2 list-disc list-inside text-gray-600">
                <li>If it expires short of the goal, the creator still receives what was pledged</li>
                <li>No automatic refund if the goal is missed</li>
                <li>Still refunded if the creator cancels early, or the platform handles a violation</li>
              </ul>
            </section>
          )}

          <section>
            <h3 className="font-semibold text-gray-800 mb-2">Platform fee</h3>
            <p>
              The marketplace deducts its fee from the pledged amount before paying the creator. The fee is not added on top for the supporter.
              Keep-It-All deducts the fee too, even if the goal is not reached.
            </p>
          </section>

          <section>
            <h3 className="font-semibold text-gray-800 mb-2">Refund time</h3>
            <ul className="space-y-2 list-disc list-inside">
              <li>Escrow bank refunds to the sender's account number: <strong>1–3 business days</strong></li>
            </ul>
          </section>

          <section>
            <h3 className="font-semibold text-gray-800 mb-2">Contact support</h3>
            <p>
              If there is a refund issue, use the{" "}
              <a href="/lookup" className="text-indigo-600 font-medium hover:underline">
                transaction lookup
              </a>
              .
            </p>
          </section>
        </div>

        <div className="px-6 py-4 border-t border-gray-100">
          <button
            onClick={onClose}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl transition"
          >
            Got it
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
