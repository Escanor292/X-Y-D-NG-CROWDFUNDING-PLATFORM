import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { OdooApp } from "@/components/odoo/OdooApp";

export const metadata: Metadata = {
  title: "Odoo ERP — Admin & operations system",
  robots: { index: false, follow: false },
};

export default async function SoPage() {
  const session = await auth();
  const user = session?.user as { role?: string; isAdmin?: boolean } | undefined;
  if (!user) redirect("/auth/login?callbackUrl=/so");
  if (user.role !== "ADMIN" && !user.isAdmin && user.role !== "CREATOR" && user.role !== "CREATOR_PRO") redirect("/");
  return <OdooApp user={session?.user} />;
}
