import { describe, expect, it } from "@jest/globals";
import {
    libraryAdd,
    libraryDelete,
    libraryRename,
    mergeBrandLibrary,
    parseStoredAssets,
} from "./brand-library";
import { LAC_HONG_LOGO_PATH } from "./brand-shared";

describe("brand library", () => {
    it("always keeps the built-in marks and drops unsafe or duplicate rows", () => {
        const raw = JSON.stringify([
            { id: "a", kind: "logo", url: "https://cdn.example/a.png", title: "Summer" },
            { id: "a2", kind: "logo", url: "https://cdn.example/a.png", title: "Duplicate" },
            { id: "bad", kind: "icon", url: "javascript:alert(1)", title: "Bad" },
            { id: "logo-lhu", kind: "logo", url: LAC_HONG_LOGO_PATH, title: "Fake" },
        ]);
        const stored = parseStoredAssets(raw);
        expect(stored).toHaveLength(1);
        const merged = mergeBrandLibrary(stored);
        expect(merged.map((item) => item.id)).toEqual([
            "logo-mam",
            "logo-lhu",
            "icon-mam",
            "icon-cntt",
            "hero-mam",
            "hero-crane",
            "a",
        ]);
        expect(merged[0].locked).toBe(true);
    });

    it("adds, renames and deletes only custom assets", () => {
        const added = libraryAdd([], {
            id: "custom-1",
            kind: "hero",
            url: "https://cdn.example/hero.jpg",
            title: "Campaign",
        });
        expect(added.error).toBeUndefined();
        expect(libraryAdd(added.stored, {
            id: "custom-2",
            kind: "logo",
            url: LAC_HONG_LOGO_PATH,
            title: "Already there",
        }).error).toMatch(/already available/i);
        expect(libraryRename(added.stored, "logo-mam", "Rename").error).toMatch(/cannot be renamed/i);
        const renamed = libraryRename(added.stored, "custom-1", "Summer campaign");
        expect(renamed.stored[0].title).toBe("Summer campaign");
        expect(libraryDelete(renamed.stored, "logo-lhu").error).toMatch(/cannot be deleted/i);
        expect(libraryDelete(renamed.stored, "custom-1").stored).toHaveLength(0);
    });
});
