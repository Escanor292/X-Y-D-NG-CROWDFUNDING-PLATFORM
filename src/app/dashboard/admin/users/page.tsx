import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import Link from "next/link";
import { ArrowLeft, Users, Shield, Star, User } from "lucide-react";
import UserStatusToggle from "@/components/admin/UserStatusToggle";
import CreateUserForm from "@/components/admin/CreateUserForm";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; new?: string }>;
}) {
  const session = await auth();
  if (!session?.user || ((session.user as any).role !== "ADMIN" && !(session.user as any).isAdmin)) redirect("/");

  const locale = (await cookies()).get("tute-locale")?.value === "en" ? "en" : "vi";
  const t = (viText: string, enText: string) => (locale === "vi" ? viText : enText);

  const { q, page: pageParam, new: create } = await searchParams;
  const query = (q || "").trim();
  const pageSize = 24;
  const page = Math.max(1, Number(pageParam) || 1);
  const where = query
    ? {
        OR: [
          { name: { contains: query } },
          { email: { contains: query } },
        ],
      }
    : undefined;

  const [total, users, roleRows] = await Promise.all([
    prisma.users.count({ where }),
    prisma.users.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        _count: { select: { campaigns: true, pledges: true } },
      },
    }),
    prisma.users.groupBy({
      by: ["role"],
      _count: { _all: true },
    }),
  ]);
  const roleCount = (role: string) => roleRows.find((row) => row.role === role)?._count._all || 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const pageHref = (nextPage: number) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (nextPage > 1) params.set("page", String(nextPage));
    const search = params.toString();
    return search ? `/dashboard/admin/users?${search}` : "/dashboard/admin/users";
  };

  const getRoleIcon = (role: string) => {
    switch (role) {
      case "ADMIN": return Shield;
      case "CREATOR": return Star;
      case "CREATOR_PRO": return Star;
      default: return User;
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case "ADMIN": return "bg-red-100 text-red-600";
      case "CREATOR": return "bg-blue-100 text-blue-600";
      case "CREATOR_PRO": return "bg-purple-100 text-purple-600";
      case "CREATOR_PENDING": return "bg-amber-100 text-amber-700";
      default: return "bg-gray-100 text-gray-600";
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 py-24 px-6">
      <div className="max-w-7xl mx-auto space-y-8">

        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Link href="/dashboard/admin" className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center hover:bg-gray-100 transition border border-gray-200">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="text-4xl font-black text-gray-900">Manage users</h1>
            <p className="text-gray-400 font-medium">
              {query
                ? t(`Kết quả cho “${query}” · ${total} người`, `Results for “${query}” · ${total} people`)
                : t(`Tổng cộng ${total} người dùng`, `${total} users in total`)}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <form action="/dashboard/admin/users" className="flex flex-1 gap-3">
            <input name="q" defaultValue={query} placeholder="Search by name or email" className="w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none" />
            <button className="rounded-2xl bg-gray-900 px-5 py-3 text-sm font-bold text-white">Search</button>
          </form>
          <CreateUserForm initialOpen={create === "1"} />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-3xl border border-gray-100">
            <div className="text-sm text-gray-400 font-bold mb-1">Total</div>
            <div className="text-3xl font-black text-gray-900">{total}</div>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-gray-100">
            <div className="text-sm text-gray-400 font-bold mb-1">Admin</div>
            <div className="text-3xl font-black text-red-600">
              {roleCount("ADMIN")}
            </div>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-gray-100">
            <div className="text-sm text-gray-400 font-bold mb-1">Creator</div>
            <div className="text-3xl font-black text-blue-600">
              {roleCount("CREATOR")}
            </div>
            <div className="text-xs text-gray-400 mt-1">
              {roleCount("CREATOR_PRO")} Pro
            </div>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-gray-100">
            <div className="text-sm text-gray-400 font-bold mb-1">Backer</div>
            <div className="text-3xl font-black text-gray-600">
              {roleCount("BACKER")}
            </div>
            <div className="text-xs text-amber-700 mt-1">
              {t(
                `${roleCount("CREATOR_PENDING")} người gây quỹ chờ duyệt`,
                `${roleCount("CREATOR_PENDING")} creators awaiting approval`,
              )}
            </div>
          </div>
        </div>

        {/* Users Table */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-black text-gray-500 uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-black text-gray-500 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-black text-gray-500 uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-black text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-black text-gray-500 uppercase tracking-wider">
                    Campaign
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-black text-gray-500 uppercase tracking-wider">
                    Contribution
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-black text-gray-500 uppercase tracking-wider">
                    Joined
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((user) => {
                  const RoleIcon = getRoleIcon(user.role);
                  return (
                    <tr key={user.id} className="hover:bg-gray-50 transition">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Link href={`/profile/${user.id}`} className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center text-white font-bold">
                            {user.name?.[0]?.toUpperCase() || user.email[0].toUpperCase()}
                          </div>
                          <div className="font-bold text-gray-900 hover:text-blue-700">
                            {user.name || "Untitled"}
                          </div>
                        </Link>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {user.email}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black ${getRoleColor(user.role)}`}>
                          <RoleIcon size={12} />
                          {user.role}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <UserStatusToggle
                          userId={user.id}
                          userName={user.name || user.email}
                          userRole={user.role}
                          status={user.status}
                        />
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                        {user._count.campaigns}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                        {user._count.pledges}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(user.createdAt).toLocaleDateString("vi-VN")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-gray-100 px-6 py-4">
              <span className="text-sm font-semibold text-gray-500">
                {t(
                  `Trang ${page}/${totalPages} · ${pageSize} người mỗi trang`,
                  `Page ${page}/${totalPages} · ${pageSize} people per page`,
                )}
              </span>
              <div className="flex gap-2">
                {page > 1 ? <Link href={pageHref(page - 1)} className="rounded-full border border-gray-200 px-4 py-2 text-sm font-bold">Previous</Link> : null}
                {page < totalPages ? <Link href={pageHref(page + 1)} className="rounded-full border border-gray-200 px-4 py-2 text-sm font-bold">Next</Link> : null}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
