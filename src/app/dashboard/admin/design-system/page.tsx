import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getTypographyConfig, getTypographyRevisions } from "@/lib/typography-config";
import { getColorConfig, getColorRevisions } from "@/lib/color-config";
import { getBrandConfig, getBrandLibrary, getCampaignHeroSlides } from "@/lib/brand-config";
import { getRadiusConfig } from "@/lib/radius-config";
import { DesignSystemShell } from "@/components/admin/design-system/DesignSystemShell";

function isAdmin(user: unknown) {
    const u = user as { role?: string; isAdmin?: boolean } | undefined;
    return u?.role === "ADMIN" || u?.isAdmin === true;
}

export const metadata = {
    title: "Design System — Admin",
    description: "Manage colors, typography, logo, and avatars across the platform",
};

export default async function AdminDesignSystemPage() {
    const session = await auth();

    if (!session?.user || !isAdmin(session.user)) {
        redirect("/");
    }

    const [typographyActive, typographyRevisions, colorActive, colorRevisions, radiusActive, brandActive, brandLibrary, campaignSlides] =
        await Promise.all([
            getTypographyConfig(),
            getTypographyRevisions(),
            getColorConfig(),
            getColorRevisions(),
            getRadiusConfig(),
            getBrandConfig(),
            getBrandLibrary(),
            getCampaignHeroSlides(12),
        ]);

    return (
        <div className="mx-auto max-w-7xl px-4 py-8">
            <header className="mb-8">
                <h1 className="font-display text-3xl font-bold text-dblue dark:text-white">
                    Design System Hub
                </h1>
                <p className="mt-2 text-gray-600 dark:text-gray-400">
                    Customize bo góc, màu sắc, font chữ, logo, avatar và ảnh minh hoạ trang chủ.
                </p>
            </header>

            <DesignSystemShell
                typographyActive={typographyActive}
                typographyRevisions={typographyRevisions}
                colorActive={colorActive}
                colorRevisions={colorRevisions}
                radiusActive={radiusActive}
                brandActive={brandActive}
                brandLibrary={brandLibrary}
                campaignSlides={campaignSlides}
            />
        </div>
    );
}
