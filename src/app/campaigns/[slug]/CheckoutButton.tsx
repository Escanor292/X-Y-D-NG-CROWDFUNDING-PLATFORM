"use client";

import { useState } from "react";
import { QrCode, ShieldCheck, HeartHandshake, User, Mail, Info } from "lucide-react";
import { formatVND } from "@/lib/utils";
import { useSession } from "next-auth/react";

interface Reward {
  id: string;
  title: string;
  amount: number;
  description: string;
}

export default function CheckoutButton({ 
  campaignId, 
  rewards 
}: { 
  campaignId: string; 
  rewards: Reward[] 
}) {
  const { data: session } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const [step, setStep] = useState(1); // 1: Amount, 2: Info (Guest/Anon), 3: Payment
  const [loading, setLoading] = useState(false);
  
  // Form state
  const [amount, setAmount] = useState<number>(0);
  const [selectedReward, setSelectedReward] = useState<Reward | null>(null);
  const [tipPercentage, setTipPercentage] = useState(10);
  
  // Guest / Anonymous States
  const [displayName, setDisplayName] = useState(session?.user?.name || "");
  const [guestEmail, setGuestEmail] = useState(session?.user?.email || "");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const totalTip = Math.round((amount * tipPercentage) / 100);
  const totalAmount = amount + totalTip;

  const handleRewardSelect = (r: Reward) => {
    setSelectedReward(r);
    setAmount(r.amount);
  };

  const handleCreatePayment = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount,
          campaignId,
          rewardId: selectedReward?.id,
          platformTipPercent: tipPercentage,
          paymentMethod: "ONLINE",
          guestEmail: guestEmail || null,
          displayName: isAnonymous ? "Anonymous user" : (displayName || "Supporter"),
          isAnonymous,
        }),
      });

      const data = await res.json();
      if (data.paymentUrl) {
        window.location.href = data.paymentUrl;
      } else {
        alert("Error: " + (data.error || "Could not create transfer order"));
      }
    } catch (err) {
      alert("Connection error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button 
        onClick={() => setIsOpen(true)}
        data-btn-type="gradient"
        className="w-full h-16 gradient-green font-black text-lg rounded-4xl shadow-xl shadow-green-500/20 active:scale-95 transition-all flex items-center justify-center gap-3"
        style={{ color: "var(--app-btn-gradient-active-fg, var(--app-btn-gradient-fg, #ffffff))" }}
      >
        <HeartHandshake size={24} fill="currentColor" />
        Support this project now
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm p-0 md:p-4">
          <div className="bg-white w-full max-w-lg rounded-t-5xl md:rounded-5xl p-8 shadow-2xl relative animate-in slide-in-from-bottom duration-300">
            <button 
              onClick={() => {setIsOpen(false); setStep(1);}}
              className="absolute top-6 right-8 text-gray-400 hover:text-gray-600 font-bold text-xl"
            >
              ✕
            </button>

            {/* Stepper Indicator */}
            <div className="flex justify-center gap-2 mb-8">
               {[1, 2, 3].map(s => (
                 <div key={s} className={`h-1.5 rounded-full transition-all duration-500 ${step >= s ? "w-8 bg-green-600" : "w-4 bg-gray-100"}`} />
               ))}
            </div>

            {/* Step 1: Choose a support level */}
            {step === 1 && (
              <div className="space-y-6">
                <h3 className="text-2xl font-black text-gray-900">Choose a support level</h3>
                <div className="grid grid-cols-1 gap-3 max-h-64 overflow-y-auto no-scrollbar pr-2">
                  <button 
                    onClick={() => {setSelectedReward(null); setAmount(50000);}}
                    className={`p-4 rounded-2xl border-2 text-left transition-all ${!selectedReward && amount === 50000 ? "border-green-600 bg-green-50/50" : "border-gray-100 hover:border-gray-200"}`}
                  >
                    <div className="font-bold text-gray-900">✨ Support any amount</div>
                    <div className="text-xs text-gray-400">From 50.000₫</div>
                  </button>
                  {rewards.map(r => (
                    <button 
                      key={r.id}
                      onClick={() => handleRewardSelect(r)}
                      className={`p-4 rounded-2xl border-2 text-left transition-all ${selectedReward?.id === r.id ? "border-green-600 bg-green-50/50" : "border-gray-100 hover:border-gray-200"}`}
                    >
                      <div className="flex justify-between items-start mb-1">
                        <div className="font-bold text-gray-900 line-clamp-1">{r.title}</div>
                        <div className="text-green-600 font-black text-xs">{formatVND(r.amount)}</div>
                      </div>
                      <div className="text-[0.625rem] text-gray-400 line-clamp-2">{r.description}</div>
                    </button>
                  ))}
                </div>

                <div>
                   <div className="flex justify-between items-center mb-3">
                     <span className="text-xs font-bold text-gray-500">Platform tip (keeps the system running):</span>
                     <span className="text-sm font-black text-green-600">+{formatVND(totalTip)}</span>
                   </div>
                   <input 
                     type="range" min="0" max="30" step="5" value={tipPercentage}
                     onChange={(e) => setTipPercentage(Number(e.target.value))}
                     className="w-full accent-green-600 h-2 bg-gray-100 rounded-full cursor-pointer appearance-none"
                   />
                   <div className="flex justify-between mt-2 px-1">
                      <span className="text-[0.625rem] text-gray-400 font-bold">0%</span>
                      <span className="text-[0.625rem] text-gray-400 font-bold">{tipPercentage}%</span>
                      <span className="text-[0.625rem] text-gray-400 font-bold">30%</span>
                   </div>
                </div>

                <div className="pt-2 border-t border-gray-100 flex justify-between items-center">
                   <div className="text-xl font-black text-gray-900">{formatVND(totalAmount)}</div>
                   <button 
                     onClick={() => setStep(2)}
                     className="px-8 h-12 bg-gray-900 text-white font-black rounded-2xl hover:bg-black transition btn-click-scale text-sm"
                   >
                     Continue
                   </button>
                </div>
              </div>
            )}

            {/* Step 2: Supporter details */}
            {step === 2 && (
              <div className="space-y-6">
                <div className="flex items-center gap-3 mb-2">
                   <div className="w-10 h-10 bg-green-100 text-green-600 rounded-xl flex items-center justify-center">
                     <Info size={20} />
                   </div>
                   <h3 className="text-2xl font-black text-gray-900">Your information</h3>
                </div>

                <div className="space-y-4">
                   <div className={`transition-opacity ${isAnonymous ? "opacity-30 pointer-events-none" : "opacity-100"}`}>
                      <label className="block text-xs font-black text-gray-400 uppercase mb-1.5 ml-1">Display name</label>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input 
                          type="text" placeholder="Full name" value={displayName}
                          onChange={(e) => setDisplayName(e.target.value)}
                          className="w-full bg-gray-50 border-none rounded-2xl pl-12 pr-4 h-14 focus:ring-2 focus:ring-green-500 font-bold"
                        />
                      </div>
                   </div>

                   <div>
                      <label className="block text-xs font-black text-gray-400 uppercase mb-1.5 ml-1">Notification email (optional)</label>
                      <div className="relative">
                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input 
                          type="email" placeholder="example@email.com" value={guestEmail}
                          onChange={(e) => setGuestEmail(e.target.value)}
                          className="w-full bg-gray-50 border-none rounded-2xl pl-12 pr-4 h-14 focus:ring-2 focus:ring-green-500 font-bold"
                        />
                      </div>
                   </div>

                   <button 
                     onClick={() => setIsAnonymous(!isAnonymous)}
                     className={`flex items-center justify-between w-full h-14 px-5 rounded-2xl border-2 transition-all ${isAnonymous ? "border-green-600 bg-green-50/50" : "border-gray-100 bg-white"}`}
                   >
                      <div className="flex items-center gap-3">
                         <div className={`w-5 h-5 rounded flex items-center justify-center border-2 ${isAnonymous ? "bg-green-600 border-green-600" : "border-gray-300"}`}>
                            {isAnonymous && <span className="text-white text-xs">✓</span>}
                         </div>
                         <span className="font-bold text-gray-700">Support anonymously</span>
                      </div>
                      <ShieldCheck size={20} className={isAnonymous ? "text-green-600" : "text-gray-300"} />
                   </button>
                   <p className="text-[0.625rem] text-gray-400 italic px-2">
                     * You will still get a transaction lookup code after the payment succeeds.
                   </p>
                </div>

                <div className="flex gap-3 pt-4">
                   <button onClick={() => setStep(1)} className="w-1/3 h-14 bg-gray-100 text-gray-400 font-bold rounded-2xl hover:bg-gray-200 transition">Back</button>
                   <button 
                     onClick={() => setStep(3)}
                     className="w-2/3 h-14 bg-green-600 text-white font-black rounded-2xl hover:bg-green-700 transition btn-click-scale shadow-lg shadow-green-500/20"
                   >
                     Continue to payment
                   </button>
                </div>
              </div>
            )}

            {/* Step 3: Choose a payment method */}
            {step === 3 && (
              <div className="space-y-6">
                <h3 className="text-2xl font-black text-gray-900">Payment method</h3>
                <p className="text-sm text-gray-500">Money goes to an intermediary bank account. The creator is paid only when the campaign ends and meets its goal.</p>
                <div className="grid grid-cols-1 gap-3">
                  <button 
                    onClick={() => handleCreatePayment()}
                    disabled={loading}
                    className="flex items-center justify-between p-5 rounded-2xl bg-emerald-50 border-2 border-emerald-100 hover:border-emerald-600 transition-all btn-click-scale group disabled:opacity-50"
                  >
                    <div className="flex items-center gap-4">
                       <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center shadow-sm">
                          <QrCode className="text-emerald-600" size={24} />
                       </div>
                       <div className="text-left">
                          <div className="font-black text-emerald-900">Intermediary bank transfer</div>
                          <div className="text-[0.625rem] text-emerald-500 font-bold uppercase">Held until the campaign closes</div>
                       </div>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-emerald-600/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                       <ArrowRight size={18} className="text-emerald-600" />
                    </div>
                  </button>
                </div>

                <button 
                  onClick={() => setStep(2)}
                  className="w-full h-12 text-gray-400 font-bold hover:text-gray-600 transition"
                >
                  Back to details
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function ArrowRight({ size, className }: { size: number; className?: string }) {
  return (
    <svg 
      width={size} height={size} viewBox="0 0 24 24" fill="none" 
      stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"
      className={className}
    >
      <path d="M5 12h14m-7-7 7 7-7 7" />
    </svg>
  );
}
