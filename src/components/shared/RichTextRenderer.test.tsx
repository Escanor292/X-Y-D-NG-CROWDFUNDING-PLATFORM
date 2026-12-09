import { normalizeRichTextContent } from "./RichTextRenderer";
import { parseFixtureSections } from "@/lib/project/rich-text";

describe("normalizeRichTextContent", () => {
  it("normalizes a TipTap JSON object instead of letting React coerce it to [object Object]", () => {
    const content = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Project introduction" }] }] };
    const normalized = normalizeRichTextContent(content);

    expect(normalized).toContain('"type":"doc"');
    expect(normalized).not.toBe("[object Object]");
  });

  it("does not stringify a fixture into JSON for innerHTML", () => {
    const fixture = { fixture: true, sections: ["Vision", "Impact", "Roadmap"] };
    expect(normalizeRichTextContent(fixture)).toBe("");
    expect(parseFixtureSections(fixture)?.map((section) => section.title)).toEqual([
      "Vision",
      "Impact",
      "Roadmap",
    ]);
  });
});
