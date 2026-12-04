/**
 * Serialize JSON-LD safely for inline <script> injection.
 *
 * React does not escape dangerouslySetInnerHTML, so a campaign/blog title that
 * contains "</script>" would close the tag and let the rest run as HTML.
 * Escaping <, >, & and the two JS line separators keeps the JSON valid while
 * making a tag break-out impossible.
 */
function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
