export const BENEFIT_CATALOG = [
  { id: "BLOG", label: "View member posts", hint: "Members-only post" },
  { id: "PROJECT", label: "View member projects", hint: "Locked project. Only members can open it" },
  { id: "CAMPAIGN", label: "View member campaigns", hint: "In-depth campaign updates for members" },
  { id: "EARLY", label: "Early access", hint: "Read or preview the content before publishing" },
  { id: "BEHIND", label: "Behind the scenes", hint: "See draft notes and the creative behind-the-scenes" },
  { id: "ARCHIVE", label: "View the post archive", hint: "Access the full archive of posts and past materials" },
  { id: "PRODUCT", label: "Buy member products", hint: "Right to order the creator's exclusive items and publications" },
  { id: "HIGHRES", label: "Download the original or high resolution", hint: "Download original files, source materials, or high-quality photos" },
  { id: "DISCOUNT", label: "10% off products", hint: "10% off the minimum product price at checkout" },
  { id: "POLL", label: "Content vote", hint: "Vote on content or project direction" },
  { id: "PRIORITY", label: "Priority", hint: "Priority badge on limited-slot plan lists" },
  { id: "FANCARD", label: "Membership card", hint: "Membership certificate on your profile" },
  { id: "BADGE", label: "Name on the member list", hint: "Your name on the member honor roll" },
  { id: "CREDIT", label: "Name in the thank-you", hint: "Listed in the thank-you and the acknowledgment list" },
] as const;

export type BenefitId = (typeof BENEFIT_CATALOG)[number]["id"];

export const MEMBER_DISCOUNT_PERCENT = 10;

export const CONTENT_GATES = ["BLOG", "PROJECT", "CAMPAIGN", "EARLY", "BEHIND", "ARCHIVE", "PRODUCT", "HIGHRES"] as const;
export type ContentGate = (typeof CONTENT_GATES)[number];

export function benefitLabel(id: string) {
  return BENEFIT_CATALOG.find((item) => item.id === id)?.label || id;
}

export function isContentGate(value: unknown): value is ContentGate {
  return typeof value === "string" && (CONTENT_GATES as readonly string[]).includes(value);
}

export function splitMemberVisibility(value: string | null | undefined) {
  if (!value) return { visibility: value ?? "PUBLIC", memberGate: null as ContentGate | null };
  if (value.startsWith("MEMBERS:")) {
    const gate = value.slice("MEMBERS:".length);
    if (isContentGate(gate)) return { visibility: "MEMBERS", memberGate: gate };
    return { visibility: "MEMBERS", memberGate: "BLOG" as ContentGate };
  }
  if (value === "MEMBERS") return { visibility: "MEMBERS", memberGate: "BLOG" as ContentGate };
  return { visibility: value, memberGate: null as ContentGate | null };
}

export function applyMemberDiscount(minAmount: number, percent: number) {
  if (percent <= 0) return minAmount;
  return Math.round((minAmount * (100 - percent)) / 100);
}

export const ARCHIVE_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export function normalizeSeatLimit(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const amount = Number(value);
  if (!Number.isInteger(amount) || amount < 1 || amount > 100_000) return null;
  return amount;
}

export function checkoutFloor(listMin: number, percent: number, platformMin: number) {
  return Math.max(platformMin, applyMemberDiscount(listMin, percent));
}

export function payableAfterMemberDiscount(submitted: number, listMin: number, percent: number, platformMin: number) {
  if (percent <= 0) return submitted;
  const floor = checkoutFloor(listMin, percent, platformMin);
  if (submitted >= listMin) return Math.max(floor, applyMemberDiscount(submitted, percent));
  return submitted;
}

export function requiredContentBenefit(gate: ContentGate, publishedAt?: Date | string | null, now = new Date()): BenefitId {
  if (gate !== "BLOG" || !publishedAt) return gate;
  const date = publishedAt instanceof Date ? publishedAt : new Date(publishedAt);
  if (Number.isNaN(date.getTime())) return gate;
  if (now.getTime() - date.getTime() > ARCHIVE_WINDOW_MS) return "ARCHIVE";
  return "BLOG";
}

export function inheritedBenefits(
  tiers: Array<{ id: string; amount: number }>,
  amount: number,
  byTier: Map<string, BenefitId[]> | Record<string, BenefitId[]>,
): BenefitId[] {
  const read = (id: string) => (byTier instanceof Map ? byTier.get(id) : byTier[id]) || [];
  const set = new Set<BenefitId>();
  for (const tier of tiers) {
    if (tier.amount <= amount) for (const id of read(tier.id)) set.add(id);
  }
  return [...set];
}
