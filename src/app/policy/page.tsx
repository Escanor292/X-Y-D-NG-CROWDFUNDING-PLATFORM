import Link from "next/link";
import { ArrowLeft, BookOpen, CreditCard, FileText, Megaphone, Shield, ShieldAlert, Truck, Users } from "lucide-react";
import { getBrandConfig } from "@/lib/brand-config";

function buildItems(brandName: string) {
  return [
    {
      href: "/policy/terms",
      title: "Terms of use",
      desc: `Platform rules, ${brandName}'s role, and a ban on fake fundraising.`,
      icon: FileText,
    },
  {
    href: "/policy/privacy",
    title: "Privacy policy",
    desc: "Your account, KYC/eKYC, payment, and permissions data.",
    icon: Shield,
  },
  {
    href: "/policy/creator",
    title: "Creator terms",
    desc: "KYC before going public, A/B campaign groups, refunds, and tax.",
    icon: Users,
  },
  {
    href: "/policy/refund",
    title: "Refund policy",
    desc: "When refunds apply, when they don't, and how payment-gateway reconciliation works.",
    icon: FileText,
  },
  {
    href: "/policy/payments",
    title: "Payments, fees and payouts",
    desc: "Escrow release, the 8% platform fee, COD deposits, and how a creator withdraws.",
    icon: CreditCard,
  },
  {
    href: "/policy/delivery",
    title: "Delivery and returns",
    desc: "Carrier hand-off, the 7-day window, the digital Vault, and failed deliveries.",
    icon: Truck,
  },
  {
    href: "/policy/community",
    title: "Community rules",
    desc: "What may not be published, how reports are reviewed, and how to appeal.",
    icon: Megaphone,
  },
  {
    href: "/policy/disclaimer",
    title: "Disclaimer",
    desc: "What the platform is not, the risk a backer takes, and the limits of our liability.",
    icon: ShieldAlert,
  },
  {
    href: "/huong-dan/creator",
    title: "Campaign classification guide",
    desc: "Group A (no reward) and group B (with a reward / for sale). This is not legal advice.",
    icon: BookOpen,
  },
  {
    href: "/huong-dan/thue",
    title: "Tax guide for in-stock goods",
    desc: "Who pays tax, which SKU, and which invoice. Pre-orders are not covered here. This is not legal advice.",
    icon: BookOpen,
  },
  ];
}

export default async function PolicyIndexPage() {
  const { brandName } = await getBrandConfig();
  const ITEMS = buildItems(brandName);
  return (
    <div className="max-w-4xl mx-auto px-6 py-16 pb-32 md:pb-16 min-h-screen">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-sm font-bold text-gray-500 hover:text-pgreen mb-8 transition"
      >
        <ArrowLeft size={16} />
        Back to home
      </Link>

      <h1 className="font-display text-4xl md:text-5xl font-black text-gray-900 mb-4 tracking-tight">
        Policy center
      </h1>
      <p className="text-gray-500 text-lg leading-relaxed mb-10">
        {brandName} is a VND payment intermediary and campaign manager.
        It is not a charity fund under Decree 93.
      </p>

      <div className="grid gap-4">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex gap-4 bg-white rounded-3xl border border-gray-100 p-6 hover:border-pgreen/40 hover:shadow-sm transition"
            >
              <div className="w-12 h-12 rounded-2xl bg-pgreen/10 text-pgreen flex items-center justify-center shrink-0">
                <Icon size={22} />
              </div>
              <div>
                <h2 className="font-black text-gray-900 mb-1">{item.title}</h2>
                <p className="text-sm text-gray-500 leading-relaxed">{item.desc}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
