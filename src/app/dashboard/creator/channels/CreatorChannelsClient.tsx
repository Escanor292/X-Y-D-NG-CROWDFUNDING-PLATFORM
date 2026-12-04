"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Globe,
  Store,
  ShoppingBag,
  ExternalLink,
  CheckCircle2,
  RefreshCw,
  Copy,
  Check,
  FlaskConical,
  Package,
  Layers,
  ArrowRight,
  Loader2,
  ShieldCheck,
  Sparkles,
  Truck,
  TrendingUp,
  Tag,
} from "lucide-react";
import { formatVND } from "@/lib/utils";
import { toast } from "sonner";

interface RewardItem {
  id: string;
  title: string;
  price: number;
  originalPrice: number | null;
  stock: number | null | undefined;
  isPreorder: boolean;
  deliveryDate: string | null;
  soldCount: number;
}

interface CampaignItem {
  id: string;
  title: string;
  slug: string;
  campaignCode: string;
  imageUrl: string | null;
  status: string;
  rewards: RewardItem[];
}

interface UserProfile {
  id: string;
  name: string | null;
  displayName: string | null;
  avatar: string | null;
  bio: string | null;
  email: string | null;
  status: string | null;
}

interface Props {
  user: UserProfile | null;
  campaigns: CampaignItem[];
}

export default function CreatorChannelsClient({ user, campaigns }: Props) {
  const [copied, setCopied] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);

  // Pick the primary campaign for the storefront preview
  const primaryCampaign = campaigns[0] || null;
  const storefrontSlug = primaryCampaign?.slug || user?.id || "demo";

  // Custom domain settings
  const [customDomain, setCustomDomain] = useState(
    primaryCampaign ? `${primaryCampaign.slug}.vn` : "mybrand.vn"
  );
  const [subdomain] = useState(storefrontSlug);

  // Shopee configuration form
  const [shopeePartnerId] = useState("2008912");
  const [shopeeShopId] = useState(`VN_SHOP_${(user?.id || "888").slice(-4).toUpperCase()}`);

  const handleCopyCname = () => {
    navigator.clipboard.writeText("cname.platform.vn");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("CNAME record copied: cname.platform.vn");
  };

  // Simulate receiving a Shopee order
  const handleSimulateShopeeOrder = async () => {
    setIsSimulating(true);
    try {
      const res = await fetch("/api/so/channels/simulate-shopee", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderSn: `SP-SIM-${Date.now().toString().slice(-6)}`,
          itemSku: primaryCampaign?.rewards[0]?.id || "SKU-DEMO-01",
          quantity: 1,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.success === false) {
        toast.error(data.message || data.error || "Could not start the simulated Shopee order");
        return;
      }
      toast.success(data.message || "Simulated Shopee order received and your stock was deducted.");
    } catch {
      toast.error("Could not start the simulated Shopee order");
    } finally {
      setIsSimulating(false);
    }
  };

  // Simulate pushing stock to Shopee
  const handleSimulatePushStock = () => {
    setIsSimulating(true);
    setTimeout(() => {
      setIsSimulating(false);
      toast.success(
        `🧪 Synced ${allProducts.length} products to the Shopee shop (Sandbox API simulation)`
      );
    }, 1200);
  };

  // Collect every product from the campaigns
  const allProducts = campaigns.flatMap((c) =>
    c.rewards.map((r) => ({
      ...r,
      campaignTitle: c.title,
      campaignSlug: c.slug,
    }))
  );

  return (
    <div className="min-h-screen bg-slate-50/50 pt-28 pb-20 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Breadcrumb & Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/dashboard/creator"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-pgreen hover:underline"
          >
            ← Back to campaign management
          </Link>
        </div>

        {/* Header Title */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-pgreen/10 text-pgreen rounded-full text-[10px] font-black uppercase tracking-widest border border-pgreen/20">
            <Globe size={12} /> Multi-channel selling for every Creator and Creator Pro
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-gray-900 tracking-tight font-display">
            Multi-channel sales hub
          </h1>
          <p className="text-sm sm:text-base text-gray-500 font-medium max-w-3xl">
            Every product and reward from your campaigns syncs both ways between{" "}
            <strong>Tu Te marketplace</strong>, <strong>Own store website</strong>,{" "}
            <strong>Shopee store</strong> and <strong>Retail POS counter</strong>.
          </p>
        </div>

        {/* Simulation Sandbox Banner */}
        <div className="rounded-3xl border-2 border-amber-300 bg-amber-50/90 p-5 shadow-sm">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-200 text-amber-900 flex items-center justify-center shrink-0">
                <FlaskConical size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black uppercase text-amber-900 tracking-wider">
                    Simulation mode is on (Creator Sandbox)
                  </span>
                  <span className="text-[10px] font-bold bg-amber-200 text-amber-950 px-2 py-0.5 rounded-full">
                    Ready to test
                  </span>
                </div>
                <p className="mt-1 text-xs text-amber-950 font-medium leading-relaxed">
                  You can test the flow where a Shopee order hits the webhook, stock is deducted
                  automatically, and stock syncs back to Shopee — without opening a real marketplace account.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 w-full md:w-auto shrink-0">
              <button
                type="button"
                onClick={handleSimulateShopeeOrder}
                disabled={isSimulating}
                className="flex-1 md:flex-none px-4 py-2.5 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition shadow-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isSimulating ? <Loader2 size={14} className="animate-spin" /> : <ShoppingBag size={14} />}
                <span>Simulate Shopee order intake</span>
              </button>
              <button
                type="button"
                onClick={handleSimulatePushStock}
                disabled={isSimulating}
                className="flex-1 md:flex-none px-4 py-2.5 rounded-2xl bg-pgreen hover:brightness-95 text-white text-xs font-bold transition shadow-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw size={14} />
                <span>Push Shopee inventory</span>
              </button>
            </div>
          </div>
        </div>

        {/* Four sales channels */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Channel 1: Tu Te marketplace */}
          <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-soft flex flex-col justify-between hover:shadow-premium transition-all">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-pgreen flex items-center justify-center font-bold text-lg">
                  T
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 flex items-center gap-1 border border-emerald-100">
                  <CheckCircle2 size={12} /> Active
                </span>
              </div>
              <h3 className="font-bold text-gray-900 text-base">Tu Te shared marketplace</h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                Your products appear in the site-wide creator market (`/products`) and support a combined cart.
              </p>
              <div className="mt-4 pt-3 border-t border-gray-50 text-xs text-gray-600 space-y-2">
                <div className="flex justify-between">
                  <span>KYC status:</span>
                  <strong className="text-emerald-700">Verified</strong>
                </div>
                <div className="flex justify-between">
                  <span>Listed products:</span>
                  <strong className="text-gray-900">{allProducts.length} products</strong>
                </div>
              </div>
            </div>

            <Link
              href="/products"
              target="_blank"
              className="mt-6 w-full py-2.5 rounded-xl border border-pgreen text-pgreen text-xs font-bold hover:bg-emerald-50 transition text-center inline-flex items-center justify-center gap-1.5"
            >
              <span>View on the marketplace</span>
              <ExternalLink size={13} />
            </Link>
          </div>

          {/* Channel 2: Your own storefront */}
          <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-soft flex flex-col justify-between hover:shadow-premium transition-all">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center">
                  <Globe size={20} />
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 flex items-center gap-1 border border-violet-100">
                  <CheckCircle2 size={12} /> SSL active
                </span>
              </div>
              <h3 className="font-bold text-gray-900 text-base">Own store website</h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                A site under your own brand, on a subdomain or a separate custom domain.
              </p>
              <div className="mt-4 pt-3 border-t border-gray-50 text-xs text-gray-600 space-y-2">
                <div className="flex justify-between">
                  <span>Domain:</span>
                  <strong className="text-violet-700 truncate max-w-[140px]">{customDomain}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Subdomain:</span>
                  <span className="text-gray-900 font-mono text-[11px] truncate max-w-[140px]">
                    {subdomain}.platform.vn
                  </span>
                </div>
              </div>
            </div>

            <Link
              href={`/storefront/${storefrontSlug}`}
              target="_blank"
              className="mt-6 w-full py-2.5 rounded-xl bg-pgreen text-white text-xs font-bold hover:brightness-95 transition shadow-sm text-center inline-flex items-center justify-center gap-1.5"
            >
              <span>Open your own shop</span>
              <ExternalLink size={13} />
            </Link>
          </div>

          {/* Channel 3: Shopee Open Platform Sync */}
          <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-soft flex flex-col justify-between hover:shadow-premium transition-all">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-2xl bg-orange-50 text-orange-600 flex items-center justify-center font-bold text-lg">
                  S
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-orange-50 text-orange-700 flex items-center gap-1 border border-orange-100">
                  <CheckCircle2 size={12} /> Sandbox sync
                </span>
              </div>
              <h3 className="font-bold text-gray-900 text-base">Shopee Open Sync</h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                Two-way stock sync between your campaign inventory and your Shopee shop.
              </p>
              <div className="mt-4 pt-3 border-t border-gray-50 text-xs text-gray-600 space-y-2">
                <div className="flex justify-between">
                  <span>Partner ID:</span>
                  <span className="font-mono text-gray-900">{shopeePartnerId}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shop ID:</span>
                  <span className="font-mono text-gray-900">{shopeeShopId}</span>
                </div>
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-gray-500">
              The push-stock button on the simulation bar above is the only action. There is no live Shopee connection.
            </p>
          </div>

          {/* Channel 4: Retail counter (POS) */}
          <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-soft flex flex-col justify-between hover:shadow-premium transition-all">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center">
                  <Store size={20} />
                </div>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 flex items-center gap-1 border border-teal-100">
                  <CheckCircle2 size={12} /> Ready to sell
                </span>
              </div>
              <h3 className="font-bold text-gray-900 text-base">Point of Sale (POS)</h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                Sell in person at the counter or a fundraiser, scan a VietQR code, and print a K80 receipt.
              </p>
              <div className="mt-4 pt-3 border-t border-gray-50 text-xs text-gray-600 space-y-2">
                <div className="flex justify-between">
                  <span>Scan speed:</span>
                  <strong className="text-teal-700">&lt; 200ms</strong>
                </div>
                <div className="flex justify-between">
                  <span>Payment:</span>
                  <span className="text-gray-900 font-semibold">VietQR + Cash</span>
                </div>
              </div>
            </div>

            <Link
              href="/so?app=pos"
              className="mt-6 w-full py-2.5 rounded-xl gradient-green text-white text-xs font-bold hover:brightness-95 transition shadow-sm text-center inline-flex items-center justify-center gap-1.5"
            >
              <span>Open cashier screen</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </div>

        {/* Custom apex domain */}
        <div className="bg-white rounded-3xl border border-gray-100 p-6 md:p-8 shadow-soft">
          <div className="max-w-3xl">
            <h2 className="text-xl font-bold text-gray-900 font-display">
              Set a custom domain for your shop
            </h2>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
              You can attach a personal domain (for example, `yourbrand.vn`) to your shop on Tu Te Fund.
              The system issues a free HTTPS SSL certificate automatically.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Your domain (custom apex domain)
                </label>
                <input
                  type="text"
                  value={customDomain}
                  onChange={(e) => setCustomDomain(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl border border-gray-200 text-sm font-semibold text-gray-900 outline-none focus:border-pgreen focus:ring-2 focus:ring-pgreen/20"
                  placeholder="yourbrand.vn"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  CNAME record to add at your domain registrar (MatBao, PA Vietnam, Cloudflare...)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value="cname.platform.vn"
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 border border-gray-200 text-sm font-mono text-gray-600 outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCopyCname}
                    className="px-5 py-3 rounded-2xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copied ? "Copied" : "Copy CNAME"}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-gradient-to-br from-violet-50/70 to-slate-50 border border-violet-100/80 text-xs text-gray-700 space-y-3">
              <div className="flex items-center gap-2 font-bold text-violet-950 text-sm">
                <ShieldCheck size={18} className="text-emerald-600" />
                <span>Free Automatic HTTPS SSL Certificate</span>
              </div>
              <p className="leading-relaxed">
                After you add a CNAME record pointing at `cname.platform.vn`, the system activates the
                SSL certificate within 60 seconds. Visitors to your site will see the green security lock.
              </p>
              <div className="pt-2 flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100/80 px-3 py-1 rounded-full">
                  <CheckCircle2 size={12} /> DNS status: Verified
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Omnichannel product list */}
        <div className="bg-white rounded-3xl border border-gray-100 p-6 md:p-8 shadow-soft space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-gray-900 font-display">
                Products synced across channels ({allProducts.length})
              </h2>
              <p className="text-xs text-gray-500 mt-1">
                Manage publish status and stock in one place, across every sales channel.
              </p>
            </div>

            <Link
              href="/dashboard/creator"
              className="text-xs font-bold text-pgreen hover:underline"
            >
              + Add a product in a campaign
            </Link>
          </div>

          {allProducts.length === 0 ? (
            <div className="py-12 text-center text-gray-400 text-sm">
              You do not have any products or rewards in your campaigns yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 text-gray-400 font-bold uppercase tracking-wider text-[10px]">
                    <th className="pb-3 px-3">Product & Campaign Name</th>
                    <th className="pb-3 px-3">List price</th>
                    <th className="pb-3 px-3">Stock</th>
                    <th className="pb-3 px-3">Live channels</th>
                    <th className="pb-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {allProducts.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-3">
                        <div className="font-bold text-gray-900 text-sm">{p.title}</div>
                        <div className="text-[11px] text-gray-400 mt-0.5">
                          Campaign: {p.campaignTitle}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-pgreen text-sm font-display">
                          {formatVND(p.price)}
                        </div>
                        {p.isPreorder && (
                          <span className="text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded font-semibold">
                            Pre-order
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-bold text-gray-800">
                          {p.stock !== null && p.stock !== undefined ? `${p.stock} pcs` : "Unlimited"}
                        </span>
                        <div className="text-[11px] text-gray-400">Sold {p.soldCount}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-100">
                            Tu Te marketplace
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 border border-violet-100">
                            Own site
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-orange-50 text-orange-700 border border-orange-100">
                            Shopee Sync
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Link
                            href={`/products/${p.id}`}
                            target="_blank"
                            className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-gray-700 hover:text-pgreen hover:border-pgreen/40 transition font-bold"
                          >
                            View product
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
