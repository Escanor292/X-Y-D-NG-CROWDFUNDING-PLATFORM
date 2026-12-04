"use client";

import { useState } from "react";
import { Search, Loader2, CheckCircle2, XCircle, FileSearch, ShieldCheck, Clock } from "lucide-react";

type LookupResult = {
  transactionId: string;
  displayName: string;
  amount: string;
  tipAmount: string;
  vatAmount: string;
  totalAmount: string;
  paymentProvider: string;
  status: string;
  refundStatus: string;
  createdAt: string;
  invoiceNumber?: string | null;
  invoiceHref?: string | null;
  certificateCode?: string | null;
  campaign: {
    title: string;
    slug: string;
  };
};

export default function LookupPage() {
  const [transactionId, setTransactionId] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<LookupResult | null>(null);
  const [error, setError] = useState("");

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transactionId.trim()) return;

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const res = await fetch(`/api/lookup?transactionId=${transactionId}`);
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Something went wrong during lookup");
      }

      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "SUCCESS":
        return <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest bg-emerald-50 text-emerald-600 border border-emerald-100"><CheckCircle2 size={16} /> Success</span>;
      case "PENDING":
        return <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest bg-orange-50 text-orange-600 border border-orange-100"><Clock size={16} /> Processing</span>;
      case "FAILED":
        return <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest bg-red-50 text-red-600 border border-red-100"><XCircle size={16} /> Failed</span>;
      case "REFUNDED":
        return <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest bg-gray-100 text-gray-600 border border-gray-200">Refunded</span>;
      default:
        return <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest bg-gray-100 text-gray-600 border border-gray-200">{status}</span>;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-cream via-white to-fgreen/5 py-24 px-6">
      <div className="max-w-4xl mx-auto space-y-12">
        
        {/* Header */}
        <div className="text-center space-y-6 animate-fade-in-up">
          <div className="w-20 h-20 bg-gradient-to-br from-tblue to-pgreen rounded-3xl flex items-center justify-center mx-auto shadow-lg">
            <FileSearch size={40} className="text-white" />
          </div>
          <h1 className="font-display text-5xl md:text-6xl font-black text-gray-900 tracking-tight leading-[1.2]">
            Look up a transaction
          </h1>
          <p className="text-xl text-gray-600 font-medium max-w-2xl mx-auto leading-relaxed">
            Enter a transaction code or document code <span className="font-mono text-base">TT-UH-YYYYMM-XXXX</span>{" "}
            to check the status, support certificate, receipt, and VAT invoice (INV-/PI-).
          </p>
        </div>

        {/* Search Form */}
        <div className="glass-morphism p-8 md:p-10 rounded-6xl border border-white/20 shadow-premium animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-grow">
              <div className="absolute inset-y-0 left-0 flex items-center pl-5 pointer-events-none">
                <Search size={20} className="text-gray-400" />
              </div>
              <input
                type="text"
                name="transactionId"
                id="transactionId"
                className="block w-full h-16 rounded-2xl border-2 border-gray-200 pl-14 pr-4 focus:border-pgreen focus:ring-4 focus:ring-pgreen/10 text-base font-bold text-gray-900 placeholder:text-gray-400 transition-all"
                placeholder="Example: CF2026-ABC123XYZ"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
              />
            </div>
            <button
              type="submit"
              disabled={loading || !transactionId}
              className="h-16 px-10 bg-gradient-to-r from-pgreen to-fgreen text-white font-black rounded-2xl hover:shadow-xl hover:scale-[1.02] transition-all disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 flex items-center justify-center gap-2 uppercase tracking-tight"
            >
              {loading ? (
                <>
                  <Loader2 size={20} className="animate-spin" />
                  Searching...
                </>
              ) : (
                <>
                  <Search size={20} />
                  Lookup
                </>
              )}
            </button>
          </form>

          {/* Trust Badge */}
          <div className="flex items-center justify-center gap-2 mt-6 text-xs text-gray-500 font-bold">
            <ShieldCheck size={16} className="text-pgreen" />
            Your information is encrypted and kept fully private
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="glass-morphism p-8 rounded-5xl border-2 border-red-200 bg-red-50/50 animate-fade-in-up">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-red-100 rounded-2xl flex items-center justify-center flex-shrink-0">
                <XCircle size={24} className="text-red-600" />
              </div>
              <div>
                <h3 className="text-lg font-black text-red-900 mb-1">Transaction not found</h3>
                <p className="text-sm text-red-700 font-medium">{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Result Card */}
        {result && (
          <div className="glass-morphism p-10 rounded-6xl border border-white/20 shadow-premium animate-fade-in-up">
            <div className="flex items-center gap-3 mb-8 pb-6 border-b border-gray-100">
              <div className="w-12 h-12 bg-pgreen/10 rounded-2xl flex items-center justify-center">
                <CheckCircle2 size={24} className="text-pgreen" />
              </div>
              <h2 className="text-2xl font-black text-gray-900">Transaction details</h2>
            </div>

            <div className="space-y-6">
              {/* Transaction ID */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-gray-50 rounded-2xl">
                <div>
                  <div className="text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Transaction code</div>
                  <div className="font-mono text-lg font-bold text-gray-900">{result.transactionId}</div>
                </div>
              </div>

              {result.invoiceHref ? (
                <a href={result.invoiceHref} className="block p-6 bg-red-50 rounded-2xl border border-red-100 font-bold text-red-800">
                  VAT invoice {result.invoiceNumber}
                </a>
              ) : null}

              {result.certificateCode ? (
                <a href={`/chung-tu/${result.certificateCode}`} className="block p-6 bg-emerald-50 rounded-2xl border border-emerald-100 font-bold text-emerald-800">
                  Document {result.certificateCode}
                </a>
              ) : null}

              {/* Supporter Name */}
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-white rounded-2xl border border-gray-100">
                <div className="flex-grow">
                  <div className="text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Supporter</div>
                  <div className="text-base font-bold text-gray-900">{result.displayName}</div>
                </div>
              </div>

              {result.campaign?.title ? (
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-white rounded-2xl border border-gray-100">
                <div className="flex-grow">
                  <div className="text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Project</div>
                  {result.campaign.slug ? (
                  <a 
                    href={`/campaigns/${result.campaign.slug}`}
                    className="text-base font-bold text-pgreen hover:text-fgreen hover:underline transition"
                  >
                    {result.campaign.title}
                  </a>
                  ) : (
                    <div className="text-base font-bold text-gray-900">{result.campaign.title}</div>
                  )}
                </div>
              </div>
              ) : null}

              {/* Amount Details */}
              <div className="space-y-4 p-6 bg-gradient-to-br from-pgreen/5 to-fgreen/5 rounded-2xl border border-pgreen/10">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold text-gray-600">Support amount</span>
                  <span className="text-lg font-black text-gray-900">{Number(result.amount).toLocaleString('vi-VN')} ₫</span>
                </div>
                
                {Number(result.tipAmount) > 0 && (
                  <>
                    <div className="flex justify-between items-center text-sm">
                      <span className="font-bold text-gray-600">Tip the platform</span>
                      <span className="font-bold text-gray-700">{Number(result.tipAmount).toLocaleString('vi-VN')} ₫</span>
                    </div>
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-medium text-gray-500">Of which VAT (10%)</span>
                      <span className="font-medium text-gray-500">{Number(result.vatAmount).toLocaleString('vi-VN')} ₫</span>
                    </div>
                  </>
                )}
                
                <div className="pt-4 border-t-2 border-pgreen/20 flex justify-between items-center">
                  <span className="text-base font-black text-gray-900 uppercase tracking-tight">Total payment</span>
                  <span className="text-2xl font-black text-pgreen">{Number(result.totalAmount).toLocaleString('vi-VN')} ₫</span>
                </div>
                
                <div className="text-xs text-gray-500 font-medium text-center pt-2">
                  Paid via {result.paymentProvider}
                </div>
              </div>

              {/* Status */}
              <div className="grid md:grid-cols-2 gap-6">
                <div className="p-6 bg-white rounded-2xl border border-gray-100">
                  <div className="text-xs font-black text-gray-400 uppercase tracking-widest mb-3">Transaction status</div>
                  {getStatusBadge(result.status)}
                </div>
                
                {result.refundStatus ? (
                <div className="p-6 bg-white rounded-2xl border border-gray-100">
                  <div className="text-xs font-black text-gray-400 uppercase tracking-widest mb-3">Refund status</div>
                  {getStatusBadge(result.refundStatus)}
                </div>
                ) : null}
              </div>

              {/* Timestamp */}
              <div className="p-6 bg-white rounded-2xl border border-gray-100">
                <div className="text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Created at</div>
                <div className="text-base font-bold text-gray-900">
                  {new Date(result.createdAt).toLocaleString('vi-VN', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
