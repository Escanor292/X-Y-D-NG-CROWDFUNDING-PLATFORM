"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { type TypographyConfig, type TypographyRevision } from "@/lib/typography-shared";
import { type ColorConfig, type ColorRevision } from "@/lib/color-shared";
import { type BrandConfig, type HeroSlide } from "@/lib/brand-shared";
import { type BrandAsset } from "@/lib/brand-library";
import { type RadiusConfig } from "@/lib/radius-shared";
import { ColorManagerShell } from "@/components/admin/colors/ColorManagerShell";
import { TypographyManagerShell } from "@/components/admin/typography/TypographyManagerShell";
import { BrandManagerShell } from "@/components/admin/design-system/BrandManagerShell";
import { RadiusManagerShell } from "@/components/admin/radius/RadiusManagerShell";
import { Palette, Type, Image as ImageIcon, Squircle } from "lucide-react";

type DesignTab = "colors" | "typography" | "radius" | "brand";

interface DesignSystemShellProps {
    typographyActive: TypographyConfig;
    typographyRevisions: TypographyRevision[];
    colorActive: ColorConfig;
    colorRevisions: ColorRevision[];
    radiusActive: RadiusConfig;
    brandActive: BrandConfig;
    brandLibrary: BrandAsset[];
    campaignSlides: HeroSlide[];
    initialTab?: DesignTab;
}

const TABS: Array<{ id: DesignTab; label: string; icon: typeof Palette }> = [
    { id: "colors", label: "Colors & Theme", icon: Palette },
    { id: "typography", label: "Typography & Font", icon: Type },
    { id: "radius", label: "Bo góc & Hình khối", icon: Squircle },
    { id: "brand", label: "Logo & images", icon: ImageIcon },
];

export function DesignSystemShell({
    typographyActive,
    typographyRevisions,
    colorActive,
    colorRevisions,
    radiusActive,
    brandActive,
    brandLibrary,
    campaignSlides,
    initialTab = "colors",
}: DesignSystemShellProps) {
    const searchParams = useSearchParams();
    const router = useRouter();

    const paramTab = searchParams.get("tab");
    const activeTab: DesignTab = TABS.some((tab) => tab.id === paramTab)
        ? (paramTab as DesignTab)
        : initialTab;

    const setTab = (tab: DesignTab) => {
        router.replace(`/dashboard/admin/design-system?tab=${tab}`, { scroll: false });
    };

    return (
        <div className="space-y-6">
            {/* Top Navigation Tabs */}
            <div className="flex overflow-x-auto border-b border-gray-200 dark:border-gray-800">
                <nav className="flex min-w-max space-x-2" aria-label="Tabs">
                    {TABS.map((tab) => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setTab(tab.id)}
                                className={`inline-flex items-center gap-2 whitespace-nowrap border-b-2 py-3 px-4 text-sm font-bold transition-all ${
                                    isActive
                                        ? "border-primary text-primary"
                                        : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                                }`}
                            >
                                <Icon className="h-4 w-4" />
                                {tab.label}
                            </button>
                        );
                    })}
                </nav>
            </div>

            {activeTab === "colors" ? (
                <div className="animate-fade-in-up">
                    <ColorManagerShell
                        initialActive={colorActive}
                        initialRevisions={colorRevisions}
                    />
                </div>
            ) : activeTab === "typography" ? (
                <div className="animate-fade-in-up">
                    <TypographyManagerShell
                        initialActive={typographyActive}
                        initialRevisions={typographyRevisions}
                    />
                </div>
            ) : activeTab === "radius" ? (
                <div className="animate-fade-in-up">
                    <RadiusManagerShell initialActive={radiusActive} />
                </div>
            ) : (
                <div className="animate-fade-in-up">
                    <BrandManagerShell initialActive={brandActive} initialLibrary={brandLibrary} campaignSlides={campaignSlides} />
                </div>
            )}
        </div>
    );
}
