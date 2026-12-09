import { parseFixtureSections, tryParseJsonObject } from "./rich-text";

describe("project rich-text fixture", () => {
  test("parses seed fixture object into section headings", () => {
    const sections = parseFixtureSections({
      fixture: true,
      sections: ["Vision", "Impact", "Roadmap"],
    });
    expect(sections?.map((section) => section.title)).toEqual([
      "Vision",
      "Impact",
      "Roadmap",
    ]);
  });

  test("parses stringified fixture instead of dumping JSON", () => {
    const raw = JSON.stringify({
      fixture: true,
      sections: ["Vision", "Impact", "Roadmap"],
    });
    const sections = parseFixtureSections(raw);
    expect(sections).toHaveLength(3);
    expect(tryParseJsonObject(raw)?.fixture).toBe(true);
  });

  test("keeps section body when present", () => {
    const sections = parseFixtureSections({
      fixture: true,
      sections: [{ title: "Vision", body: "Build the community." }],
    });
    expect(sections?.[0]).toEqual({ title: "Vision", body: "Build the community." });
  });

  test("returns null for TipTap docs", () => {
    expect(parseFixtureSections({ type: "doc", content: [] })).toBeNull();
  });
});
