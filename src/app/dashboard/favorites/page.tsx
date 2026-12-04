import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import FavoritesList, { type FavoriteItem } from "@/components/dashboard/FavoritesList";

export default async function FavoritesPage() {
    const session = await auth();
    const userId = (session?.user as { id?: string } | undefined)?.id;

    if (!session?.user || !userId) {
        redirect("/auth/login");
    }

    const rows = await prisma.campaign_followers.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        include: {
            campaigns: {
                include: {
                    users: { select: { name: true, displayName: true } },
                },
            },
        },
    });

    const initial: FavoriteItem[] = rows.map((row) => ({
        id: row.campaigns.id,
        slug: row.campaigns.slug,
        title: row.campaigns.title,
        description: row.campaigns.description,
        imageUrl: row.campaigns.imageUrl,
        category: row.campaigns.category,
        currentAmount: Number(row.campaigns.currentAmount),
        goalAmount: Number(row.campaigns.goalAmount),
        endDate: row.campaigns.endDate ? row.campaigns.endDate.toISOString() : null,
        creatorName: row.campaigns.users.displayName || row.campaigns.users.name || "Fundraiser",
    }));

    return (
        <div className="min-h-screen bg-gray-50 pt-20">
            <div className="max-w-7xl mx-auto px-6 py-8">
                <div className="mb-8">
                    <Link href="/dashboard" className="mb-4 inline-block text-sm text-gray-600 hover:text-pgreen">
                        Back to the dashboard
                    </Link>
                    <h1 className="text-3xl font-bold text-gray-900">Saved campaigns</h1>
                    <p className="mt-1 text-gray-600">Campaigns you marked as interested</p>
                </div>
                <FavoritesList initial={initial} />
            </div>
        </div>
    );
}
