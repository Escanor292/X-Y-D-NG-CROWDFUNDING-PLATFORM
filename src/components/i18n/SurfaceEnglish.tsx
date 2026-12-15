"use client";

import { useEffect } from "react";
import { useI18n, type Locale } from "@/i18n";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-shared";

const ATTRS = ["placeholder", "aria-label", "title", "alt"] as const;
const SKIP = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA"]);

const originals = new WeakMap<Text, string>();
const attrOriginals = new WeakMap<Element, Record<string, string>>();
/** Last value this layer wrote, so React updates are not mistaken for our own output. */
const applied = new WeakMap<Text, string>();
const appliedAttrs = new WeakMap<Element, Record<string, string>>();

type Pattern = [RegExp, (match: RegExpMatchArray) => string];

/** VI -> EN (public pages are authored in Vietnamese). */
const VI_TO_EN: Pattern[] = [
  [/^(\d+)\s+phút trước$/, (m) => `${m[1]} minutes ago`],
  [/^(\d+)\s+giờ trước$/, (m) => `${m[1]} hours ago`],
  [/^(\d+)\s+ngày trước$/, (m) => `${m[1]} days ago`],
  [/^(\d+)\s+tuần trước$/, (m) => `${m[1]} weeks ago`],
  [/^(\d+)\s+tháng trước$/, (m) => `${m[1]} months ago`],
  [/^(\d+)\s+năm trước$/, (m) => `${m[1]} years ago`],
  [/^(\d+)\s+ngày còn lại$/, (m) => `${m[1]} days left`],
  [/^(\d+)\s+ngày$/, (m) => `${m[1]} days`],
  [/^(\d+)\s+người ủng hộ$/, (m) => `${m[1]} supporters`],
  [/^(\d+)\s+người$/, (m) => `${m[1]} people`],
  [/^(\d+)\s+sản phẩm$/, (m) => `${m[1]} products`],
  [/^(\d+)\s+chiến dịch$/, (m) => `${m[1]} campaigns`],
  [/^Trang (\d+)$/, (m) => `Page ${m[1]}`],
];

/** EN -> VI (admin/dashboard surfaces are authored in English). */
const EN_TO_VI: Pattern[] = [
  [/^(\d+)\s+minutes? ago$/, (m) => `${m[1]} phút trước`],
  [/^(\d+)\s+hours? ago$/, (m) => `${m[1]} giờ trước`],
  [/^(\d+)\s+days? ago$/, (m) => `${m[1]} ngày trước`],
  [/^(\d+)\s+weeks? ago$/, (m) => `${m[1]} tuần trước`],
  [/^(\d+)\s+months? ago$/, (m) => `${m[1]} tháng trước`],
  [/^(\d+)\s+years? ago$/, (m) => `${m[1]} năm trước`],
  [/^(\d+)\s+days? left$/, (m) => `Còn ${m[1]} ngày`],
  [/^(\d+)\s+days?$/, (m) => `${m[1]} ngày`],
  [/^(\d+)\s+supporters$/, (m) => `${m[1]} người ủng hộ`],
  [/^(\d+)\s+people$/, (m) => `${m[1]} người`],
  [/^(\d+)\s+products$/, (m) => `${m[1]} sản phẩm`],
  [/^(\d+)\s+campaigns$/, (m) => `${m[1]} chiến dịch`],
  [/^Page (\d+)$/, (m) => `Trang ${m[1]}`],
  [/^See more \((\d+)\)$/, (m) => `Xem thêm (${m[1]})`],
  [/^Search results \((\d+)\)$/, (m) => `Kết quả tìm kiếm (${m[1]})`],
  [/^Selected: (\d+)$/, (m) => `Đã chọn: ${m[1]}`],
  [/^(\d+) posts? selected$/, (m) => `Đã chọn ${m[1]} bài viết`],
  [/^(\d+)% funded$/, (m) => `Đã đạt ${m[1]}%`],
];

type PhraseMap = Record<string, string>;

const phraseCache: Partial<Record<Locale, PhraseMap>> = {};

async function loadPhrases(locale: Locale): Promise<PhraseMap> {
  const cached = phraseCache[locale];
  if (cached) return cached;
  const mod =
    locale === "en"
      ? await import("@/i18n/ui-surface-en.json")
      : await import("@/i18n/ui-surface-vi.json");
  const dict = (mod.default ?? mod) as PhraseMap;
  phraseCache[locale] = dict;
  return dict;
}

function patternsFor(locale: Locale): Pattern[] {
  return locale === "en" ? VI_TO_EN : EN_TO_VI;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isStandaloneBrand(trimmed: string, brandName: string): boolean {
  const upperBrand = brandName.toLocaleUpperCase("vi-VN");
  return (
    trimmed === brandName ||
    trimmed === upperBrand ||
    trimmed === DEFAULT_BRAND_NAME ||
    trimmed === "TỬ TẾ FUND"
  );
}

function normalizeBrandBeforeLookup(text: string, brandName: string): string {
  if (!brandName || brandName === DEFAULT_BRAND_NAME || brandName.length < 2) return text;
  let out = text;
  const upperBrand = brandName.toLocaleUpperCase("vi-VN");
  if (upperBrand !== brandName) {
    const upperPattern = new RegExp(`(^|[^\\p{L}\\p{N}])(${escapeRegExp(upperBrand)})(?=$|[^\\p{L}\\p{N}])`, "gu");
    out = out.replace(upperPattern, (_, prefix: string) => `${prefix}TỬ TẾ FUND`);
  }
  const brandPattern = new RegExp(`(^|[^\\p{L}\\p{N}])(${escapeRegExp(brandName)})(?=$|[^\\p{L}\\p{N}])`, "gu");
  out = out.replace(brandPattern, (_, prefix: string) => `${prefix}${DEFAULT_BRAND_NAME}`);
  return out;
}

function restoreBrandAfterLookup(text: string, brandName: string): string {
  if (!brandName || brandName === DEFAULT_BRAND_NAME) return text;
  const upperBrand = brandName.toLocaleUpperCase("vi-VN");
  let out = text.replace(
    /(^|[^\p{L}\p{N}])(TỬ TẾ FUND|TU TE FUND)(?=$|[^\p{L}\p{N}])/gu,
    (_, prefix: string) => `${prefix}${upperBrand}`,
  );
  out = out.replace(
    /(^|[^\p{L}\p{N}])(Tử Tế Fund|Tu Te Fund|Quỹ Tử Tế)(?=$|[^\p{L}\p{N}])/gu,
    (_, prefix: string) => `${prefix}${brandName}`,
  );
  return out;
}

function lookup(dict: PhraseMap, patterns: Pattern[], text: string): string | null {
  const exact = dict[text];
  if (exact && exact !== text) return exact;
  for (const [pattern, format] of patterns) {
    const match = text.match(pattern);
    if (match) return format(match);
  }
  return null;
}

function translateText(dict: PhraseMap, patterns: Pattern[], node: Text, brandName: string) {
  const current = node.nodeValue ?? "";
  if (!current.trim()) return;
  const saved = originals.get(node);
  const lastApplied = applied.get(node);
  // A value that is neither our source nor our own previous output came from React: adopt it.
  if (saved == null || (current !== saved && current !== lastApplied)) {
    originals.set(node, current);
  }
  const base = originals.get(node) ?? current;
  const baseTrimmed = base.trim();
  if (isStandaloneBrand(baseTrimmed, brandName)) {
    if (node.nodeValue !== base) node.nodeValue = base;
    applied.set(node, base);
    return;
  }
  const normalized = normalizeBrandBeforeLookup(baseTrimmed, brandName);
  const translatedRaw = lookup(dict, patterns, normalized);
  const translated = translatedRaw ? restoreBrandAfterLookup(translatedRaw, brandName) : null;
  const next = translated ? base.replace(baseTrimmed, translated) : base;
  if (node.nodeValue !== next) node.nodeValue = next;
  applied.set(node, next);
}


function translateAttrs(dict: PhraseMap, patterns: Pattern[], root: ParentNode, brandName: string) {
  const scope = root instanceof Element || root instanceof Document ? root : document.body;
  if (!scope || !("querySelectorAll" in scope)) return;
  scope.querySelectorAll(ATTRS.map((name) => `[${name}]`).join(",")).forEach((element) => {
    const stored = attrOriginals.get(element) ?? {};
    const written = appliedAttrs.get(element) ?? {};
    for (const name of ATTRS) {
      const value = element.getAttribute(name);
      if (!value) continue;
      if (stored[name] == null || (value !== stored[name] && value !== written[name])) {
        stored[name] = value;
      }
      const base = stored[name];
      const trimmed = base.trim();
      if (isStandaloneBrand(trimmed, brandName)) {
        if (value !== base) element.setAttribute(name, base);
        written[name] = base;
        continue;
      }
      const normalized = normalizeBrandBeforeLookup(trimmed, brandName);
      const translatedRaw = lookup(dict, patterns, normalized);
      const translated = translatedRaw ? restoreBrandAfterLookup(translatedRaw, brandName) : null;
      if (!translated) {
        if (element.getAttribute(name) !== base) element.setAttribute(name, base);
        continue;
      }
      const next = base.replace(trimmed, translated);
      if (value !== next) element.setAttribute(name, next);
      written[name] = next;
    }
    attrOriginals.set(element, stored);
    appliedAttrs.set(element, written);
  });
}


function collectTextNodes(): Text[] {
  const body = document.body;
  if (!body) return [];
  const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let current = walker.nextNode();
  while (current) {
    const parent = (current as Text).parentElement;
    if (
      parent &&
      !SKIP.has(parent.tagName) &&
      parent.closest("[translate='no'], [contenteditable='true'], .ProseMirror, [role='textbox']") == null
    ) {
      nodes.push(current as Text);
    }
    current = walker.nextNode();
  }
  return nodes;
}


function applyAll(dict: PhraseMap, patterns: Pattern[], brandName: string) {
  collectTextNodes().forEach((node) => translateText(dict, patterns, node, brandName));
  translateAttrs(dict, patterns, document.body, brandName);
}

export default function SurfaceEnglish() {
  const { locale, brandName } = useI18n();

  useEffect(() => {
    let stop = false;
    let frame = 0;
    let dict: PhraseMap | null = null;
    const patterns = patternsFor(locale);

    const run = () => {
      if (stop || !dict) return;
      applyAll(dict, patterns, brandName);
    };

    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        run();
      });
    };

    const observer = new MutationObserver(schedule);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...ATTRS],
    });

    loadPhrases(locale)
      .then((loaded) => {
        if (stop) return;
        dict = loaded;
        run();
      })
      .catch(() => {});

    return () => {
      stop = true;
      observer.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [locale, brandName]);

  return null;
}
