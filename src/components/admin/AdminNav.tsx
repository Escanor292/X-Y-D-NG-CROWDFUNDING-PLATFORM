'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { LucideIcon } from 'lucide-react';
import {
  Home,
  Users,
  ShieldCheck,
  Award,
  DollarSign,
  FileText,
  Flag,
  ShieldAlert,
  Settings,
  UserCheck,
  FolderKanban,
  Package,
  KeyRound,
  LayoutTemplate,
  GraduationCap,
  MessageSquare,
  Palette,
  Landmark,
  Wallet,
  Store,
  BarChart3,
  CheckCircle2,
  Globe,
  Leaf,
  Type,
  Truck,
  RotateCcw,
} from 'lucide-react';

export interface AdminSubItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

export interface AdminCluster {
  id: string;
  label: string;
  icon: LucideIcon;
  primaryHref: string;
  matchPaths: string[];
  subItems: AdminSubItem[];
}

export const ADMIN_CLUSTERS: AdminCluster[] = [
  {
    id: 'overview',
    label: 'Overview',
    icon: Home,
    primaryHref: '/dashboard/admin',
    matchPaths: ['/dashboard/admin', '/dashboard/admin/analytics'],
    subItems: [
      { href: '/dashboard/admin', label: 'Metrics dashboard', icon: Home, exact: true },
      { href: '/dashboard/admin/analytics', label: 'Behavior analytics', icon: BarChart3 },
    ],
  },
  {
    id: 'finance',
    label: 'Finance',
    icon: Landmark,
    primaryHref: '/dashboard/admin/escrow',
    matchPaths: ['/dashboard/admin/escrow', '/dashboard/admin/revenue', '/dashboard/admin/chuyen-khoan', '/dashboard/admin/refunds'],
    subItems: [
      { href: '/dashboard/admin/escrow', label: 'Escrow fund & payout orders', icon: Landmark },
      { href: '/dashboard/admin/payouts', label: 'Creator payout requests', icon: Wallet },
      { href: '/dashboard/admin/refunds', label: 'Refund requests', icon: RotateCcw },
      { href: '/dashboard/admin/revenue', label: 'Revenue Report', icon: DollarSign },
      { href: '/dashboard/admin/chuyen-khoan', label: 'Transfer reconciliation', icon: CheckCircle2 },
    ],
  },
  {
    id: 'users',
    label: 'User',
    icon: Users,
    primaryHref: '/dashboard/admin/users',
    matchPaths: ['/dashboard/admin/users', '/dashboard/admin/kyc', '/dashboard/admin/credentials', '/dashboard/admin/permissions', '/dashboard/admin/badges'],
    subItems: [
      { href: '/dashboard/admin/users', label: 'Accounts', icon: Users },
      { href: '/dashboard/admin/kyc', label: 'Review citizen-ID KYC', icon: UserCheck },
      { href: '/dashboard/admin/credentials', label: 'Credentials and licenses', icon: GraduationCap },
      { href: '/dashboard/admin/permissions', label: 'Permissions (bitfield)', icon: KeyRound },
      { href: '/dashboard/admin/badges', label: 'Recognition badges', icon: Award },
    ],
  },
  {
    id: 'crowdfunding',
    label: 'Raise capital',
    icon: ShieldCheck,
    primaryHref: '/dashboard/admin/campaigns',
    matchPaths: ['/dashboard/admin/campaigns', '/dashboard/admin/projects', '/dashboard/admin/blog'],
    subItems: [
      { href: '/dashboard/admin/campaigns', label: 'Fundraising campaign', icon: ShieldCheck },
      { href: '/dashboard/admin/projects', label: 'Manage projects', icon: FolderKanban },
      { href: '/dashboard/admin/blog', label: 'News & Blog', icon: FileText },
    ],
  },
  {
    id: 'commerce',
    label: 'Commerce',
    icon: Store,
    primaryHref: '/dashboard/admin/tenants',
    matchPaths: ['/dashboard/admin/tenants', '/dashboard/admin/products', '/dashboard/admin/van-chuyen'],
    subItems: [
      { href: '/dashboard/admin/tenants', label: 'Stores (Tenants)', icon: Store },
      { href: '/dashboard/admin/products', label: 'Marketplace products', icon: Package },
      { href: '/dashboard/admin/van-chuyen', label: 'Giao Hàng Nhanh (GHN)', icon: Truck },
      { href: '/dashboard/creator/channels', label: 'External channels & Shopee', icon: Globe },
    ],
  },
  {
    id: 'moderation',
    label: 'Moderation',
    icon: ShieldAlert,
    primaryHref: '/dashboard/admin/reports',
    matchPaths: ['/dashboard/admin/reports', '/dashboard/admin/moderation', '/dashboard/admin/gop-y'],
    subItems: [
      { href: '/dashboard/admin/reports', label: 'Violation Report', icon: Flag },
      { href: '/dashboard/admin/moderation', label: 'Filter content & comments', icon: ShieldAlert },
      { href: '/dashboard/admin/gop-y', label: 'Feedback inbox', icon: MessageSquare },
    ],
  },
  {
    id: 'assistant',
    label: 'Chatbot',
    icon: Leaf,
    primaryHref: '/dashboard/admin/chatbot',
    matchPaths: ['/dashboard/admin/chatbot'],
    subItems: [
      { href: '/dashboard/admin/chatbot', label: 'Manage chatbot', icon: Leaf },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
    primaryHref: '/dashboard/admin/design-system',
    matchPaths: ['/dashboard/admin/design-system', '/dashboard/admin/templates', '/dashboard/admin/system', '/dashboard/admin/tich-hop'],
    subItems: [
      { href: '/dashboard/admin/design-system', label: 'Design System', icon: Palette },
      { href: '/dashboard/admin/templates', label: 'UI templates', icon: LayoutTemplate },
      { href: '/dashboard/admin/system', label: 'System & GA4', icon: Settings },
      { href: '/dashboard/admin/tich-hop', label: 'Integrations & secrets', icon: KeyRound },
    ],
  },
];

interface AdminNavProps {
  actions?: React.ReactNode;
}

export default function AdminNav({ actions }: AdminNavProps = {}) {
  const pathname = usePathname();

  // Decide which menu group is active from the current pathname
  const activeCluster = ADMIN_CLUSTERS.find((cluster) => {
    if (cluster.id === 'overview') {
      return pathname === '/dashboard/admin' || pathname.startsWith('/dashboard/admin/analytics');
    }
    return cluster.matchPaths.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  }) || ADMIN_CLUSTERS[0];

  return (
    <div className="flex flex-col gap-2 w-full">
      {/* TIER 1: 7 main menu groups + the Actions button on one row */}
      <div className="flex items-center justify-between gap-3 w-full">
        <div className="-mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5 md:mx-0 md:px-0 scrollbar-none min-w-0 flex-1">
          {ADMIN_CLUSTERS.map((cluster) => {
            const isClusterActive = cluster.id === activeCluster.id;
            return (
              <Link
                key={cluster.id}
                href={cluster.primaryHref}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-bold transition-all shrink-0 ${isClusterActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
              >
                <cluster.icon size={14} className={isClusterActive ? 'text-pgreen' : 'text-slate-400'} />
                <span>{cluster.label}</span>
              </Link>
            );
          })}
        </div>

        {actions && (
          <div className="shrink-0 flex items-center">
            {actions}
          </div>
        )}
      </div>

      {/* TIER 2: child tabs shown for the selected group (full width, not cramped) */}
      {activeCluster.subItems.length > 0 && (
        <div className="-mx-1 flex flex-wrap items-center gap-1.5 px-1 pt-1.5 pb-0.5 md:mx-0 md:px-0 border-t border-slate-100 w-full">
          <span className="text-[0.625rem] font-black uppercase text-slate-400 tracking-wider mr-1 shrink-0">
            {activeCluster.label}:
          </span>
          {activeCluster.subItems.map((sub) => {
            const isSubActive = sub.exact
              ? pathname === sub.href
              : pathname === sub.href || pathname.startsWith(`${sub.href}/`);
            return (
              <Link
                key={sub.href}
                href={sub.href}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${isSubActive
                    ? 'bg-emerald-100/80 text-emerald-900 font-bold border border-emerald-200/80 shadow-2xs'
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                  }`}
              >
                <sub.icon size={13} className={isSubActive ? 'text-pgreen' : 'text-slate-400'} />
                <span>{sub.label}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
