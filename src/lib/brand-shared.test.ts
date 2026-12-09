import { describe, expect, it } from "@jest/globals";
import {
    BrandConfigSchema,
    isSafeAssetUrl,
    mergeHeroSlides,
    parseBrandConfig,
} from "./brand-shared";

describe("brand config", () => {
    it("rejects unsafe asset urls", () => {
        expect(isSafeAssetUrl("https://res.cloudinary.com/demo/logo.png")).toBe(true);
        expect(isSafeAssetUrl("/images/logo.png")).toBe(true);
        expect(isSafeAssetUrl("javascript:alert(1)")).toBe(false);
        expect(isSafeAssetUrl("http://cdn.example/logo.png")).toBe(false);
        expect(isSafeAssetUrl("//evil.example/logo.png")).toBe(false);
        expect(isSafeAssetUrl("/images/../../.env")).toBe(false);
    });

    it("falls back when the stored value is missing or broken", () => {
        expect(parseBrandConfig(null).heroMode).toBe("current");
        expect(parseBrandConfig(null).heroMark).toBe("leaf");
        expect(parseBrandConfig(null).hideWordmark).toBe(false);
        expect(parseBrandConfig("{")).toEqual(expect.objectContaining({ logoUrl: null, heroImages: [] }));
        expect(parseBrandConfig(JSON.stringify({ heroMode: "nope" })).heroMode).toBe("current");
    });

    it("keeps a valid config and blanks an empty logo", () => {
        const parsed = BrandConfigSchema.parse({
            logoUrl: "  ",
            iconUrl: "https://cdn.example/icon.png",
            heroMode: "pointer",
            heroIntervalSec: 8,
            heroImages: [{ url: "https://cdn.example/a.jpg", title: "Forest" }],
            useCampaignImages: true,
            campaignLimit: 4,
        });
        expect(parsed.logoUrl).toBeNull();
        expect(parsed.iconUrl).toBe("https://cdn.example/icon.png");
        expect(parsed.heroMode).toBe("pointer");
        expect(parsed.hideWordmark).toBe(false);
        expect(parsed.heroMark).toBe("leaf");
    });

    it("merges manual slides before campaign covers and drops duplicates", () => {
        const slides = mergeHeroSlides(
            [{ url: "https://cdn.example/a.jpg", title: "Uploaded" }],
            [
                { url: "https://cdn.example/a.jpg", title: "Duplicate", href: "/campaigns/a" },
                { url: "https://cdn.example/b.jpg", title: "Campaign", href: "/campaigns/b" },
            ],
            12,
        );
        expect(slides.map((slide) => slide.title)).toEqual(["Uploaded", "Campaign"]);
    });
});
