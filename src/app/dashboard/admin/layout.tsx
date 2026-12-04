import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { LayoutGrid } from "lucide-react";
import AdminUserMenu from "@/components/admin/AdminUserMenu";
import AdminNav from "@/components/admin/AdminNav";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user || ((session.user as any).role !== "ADMIN" && !(session.user as any).isAdmin)) {
    redirect("/");
  }

  const actions = (
    <div className="flex items-center gap-2 shrink-0">
      <Link
        href="/so"
        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-pgreen to-fgreen hover:opacity-95 px-3 sm:px-3.5 text-xs font-bold text-white shadow-xs transition-all hover:shadow-sm shrink-0"
        title="Open Odoo ERP"
      >
        <LayoutGrid className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Odoo ERP</span>
        <span className="sm:hidden">ERP</span>
      </Link>
      <AdminUserMenu user={session.user} />
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50/50">
      <nav className="sticky top-[4.5rem] z-30 overflow-x-hidden border-b border-gray-200 bg-white/95 backdrop-blur-lg">
        <div className="mx-auto w-full max-w-[1720px] px-3 sm:px-6 md:px-8 xl:px-10 py-2">
          <AdminNav actions={actions} />
        </div>
      </nav>
      <main className="pb-8">{children}</main>
    </div>
  );
}
