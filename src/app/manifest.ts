import type { MetadataRoute } from "next";
import { getBrandConfig } from "@/lib/brand-config";
import { DEFAULT_ICON_PATH, iconMime } from "@/lib/brand-shared";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/seo";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
    const brand = await getBrandConfig();
    const src = brand.iconUrl || DEFAULT_ICON_PATH;
    const type = iconMime(src);
    return {
        name: SITE_NAME,
        short_name: "Tu Te",
        description: SITE_DESCRIPTION,
        start_url: "/",
        display: "standalone",
        background_color: "#F8F7F2",
        theme_color: "#2E8B57",
        icons: [
            { src, sizes: "192x192", type, purpose: "any" },
            { src, sizes: "512x512", type, purpose: "maskable" },
        ],
    };
}
