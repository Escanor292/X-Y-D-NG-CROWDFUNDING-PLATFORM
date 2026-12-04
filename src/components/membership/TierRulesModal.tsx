'use client';

import { useState } from 'react';
import { AlertCircle, X, ShieldCheck, Layers, Clock, CreditCard } from 'lucide-react';

export function TierRulesModal({
  buttonClassName,
  compact = false,
}: {
  buttonClassName?: string;
  compact?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={
          buttonClassName ||
          (compact
            ? 'inline-flex h-7 w-7 items-center justify-center rounded-full border border-gray-200 bg-white/90 text-gray-400 shadow-sm transition hover:border-pgreen hover:bg-pgreen/10 hover:text-pgreen'
            : 'inline-flex items-center gap-1.5 rounded-full border border-pgreen/20 bg-white/80 px-3 py-1.5 text-xs font-bold text-dblue shadow-sm backdrop-blur transition hover:bg-pgreen/10 hover:text-pgreen')
        }
        title="View membership plan rules and guide"
        aria-label="Membership plan terms and guide"
      >
        <span className={compact ? 'flex items-center justify-center' : 'flex h-5 w-5 items-center justify-center rounded-full bg-pgreen/15 text-xs font-black text-pgreen'}>
          <AlertCircle size={compact ? 15 : 13} strokeWidth={2.5} />
        </span>
        {!compact && <span>Guides & policies</span>}
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tier-rules-title"
          onClick={() => setIsOpen(false)}
        >
          <div
            className="relative w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl md:p-8 space-y-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b pb-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-pgreen/15 text-pgreen">
                  <AlertCircle size={20} strokeWidth={2.5} />
                </div>
                <div>
                  <h3 id="tier-rules-title" className="font-display text-xl font-black text-dblue">
                    Membership plan rules and guide
                  </h3>
                  <p className="text-xs text-gray-500">How long-term support tiers work</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 text-sm leading-relaxed text-gray-700 max-h-[60vh] overflow-y-auto pr-1">
              <div className="flex items-start gap-3 rounded-2xl bg-cream/70 p-3.5 border border-gray-100">
                <Layers className="mt-0.5 shrink-0 text-pgreen" size={18} />
                <div>
                  <h4 className="font-bold text-dblue">Up to 16 packages for sale</h4>
                  <p className="text-xs text-gray-600 mt-0.5">
                    Each creator can sell up to 16 plans at once. Plans that are paused do not count toward that limit of 16.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl bg-cream/70 p-3.5 border border-gray-100">
                <Clock className="mt-0.5 shrink-0 text-tblue" size={18} />
                <div>
                  <h4 className="font-bold text-dblue">Billing cycle & plan-version protection</h4>
                  <p className="text-xs text-gray-600 mt-0.5">
                    When you change the price or benefits, the system creates a new version. Paying members keep the version and price from when they joined until the current period ends.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl bg-cream/70 p-3.5 border border-gray-100">
                <ShieldCheck className="mt-0.5 shrink-0 text-pgreen" size={18} />
                <div>
                  <h4 className="font-bold text-dblue">Benefits inherit automatically</h4>
                  <p className="text-xs text-gray-600 mt-0.5">
                    A higher-priced plan includes every benefit of the lower-priced plans by default (locked in when the member activates the plan).
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl bg-cream/70 p-3.5 border border-gray-100">
                <CreditCard className="mt-0.5 shrink-0 text-amber-600" size={18} />
                <div>
                  <h4 className="font-bold text-dblue">Transparent payments</h4>
                  <p className="text-xs text-gray-600 mt-0.5">
                    Click &quot;Activate&quot; only holds a slot temporarily and creates an intermediary transfer. Benefits open only after the money arrives in the account; the platform never charges you automatically.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-xl bg-dblue px-6 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-navy"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
