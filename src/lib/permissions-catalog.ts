export const ACCOUNT_TYPES = [
  { key: "GUEST", label: "Guest", hint: "Not logged in", color: "slate" },
  { key: "BACKER", label: "Backer", hint: "Supporters — including profiles pending Creator approval", color: "sky" },
  { key: "CREATOR", label: "Creator", hint: "Campaign owner approved", color: "emerald" },
  { key: "CREATOR_PRO", label: "Creator Pro", hint: "Pro plan", color: "violet" },
  { key: "ADMIN", label: "Admin", hint: "Platform admin", color: "rose" },
] as const;

export type AccountType = (typeof ACCOUNT_TYPES)[number]["key"];

export const PERMISSION_GROUPS = [
  { key: "account", label: "Account" },
  { key: "content", label: "Content" },
  { key: "funding", label: "Fundraising" },
  { key: "community", label: "Community" },
  { key: "admin", label: "Admin" },
] as const;

export const PERMISSIONS_VERSION = 5;

export const PERMISSIONS = [
  { key: "blog.write", bit: 0, group: "content", label: "Write blog posts", description: "Create and edit your own posts" },
  { key: "blog.publish_direct", bit: 1, group: "content", label: "Publish blog posts immediately", description: "Skip the editorial review queue" },
  { key: "campaign.create", bit: 2, group: "funding", label: "Create campaign", description: "Start a new fundraising campaign" },
  { key: "campaign.manage", bit: 3, group: "funding", label: "Manage campaigns", description: "Edit and submit your own campaigns for review" },
  { key: "project.create", bit: 4, group: "funding", label: "Create project", description: "Open and manage projects" },
  { key: "product.manage", bit: 5, group: "funding", label: "Manage products", description: "Add reward / product" },
  { key: "pledge.create", bit: 6, group: "funding", label: "Support", description: "Contribute to a campaign" },
  { key: "chat.use", bit: 7, group: "community", label: "Chat", description: "Message other people" },
  { key: "follow.users", bit: 8, group: "community", label: "Track users", description: "Follow to see 24h notes" },
  { key: "note.use", bit: 9, group: "community", label: "24-hour note", description: "Post a note on your avatar" },
  { key: "kyc.submit", bit: 10, group: "account", label: "Submit KYC / upgrade", description: "Submit verification to apply as a Creator" },
  { key: "link.health", bit: 11, group: "content", label: "Broken link warning", description: "Scan and get dead-link alerts (Pro)" },
  { key: "admin.panel", bit: 12, group: "admin", label: "Open admin", description: "Open /dashboard/admin" },
  { key: "admin.review", bit: 13, group: "admin", label: "Review content", description: "Approve campaigns, blog, KYC, and reports" },
  { key: "profile.edit", bit: 14, group: "account", label: "Edit profile", description: "Edit name, bio, photo, and contact" },
  { key: "profile.customize", bit: 15, group: "account", label: "Customize a professional look", description: "Theme, layout, and featured blocks on the profile" },
  { key: "report.submit", bit: 16, group: "community", label: "Report a violation", description: "Report content / user" },
  { key: "profile.template_publish", bit: 17, group: "account", label: "Share theme template", description: "Publish / submit a profile sample for community review" },
  { key: "order.manage", bit: 18, group: "funding", label: "Orders & shipping", description: "View orders, track delivery, and request a refund" },
  { key: "membership.manage", bit: 19, group: "funding", label: "Memberships", description: "Create and sell creator memberships" },
  { key: "channel.sync", bit: 20, group: "funding", label: "External sales channel", description: "Omnichannel warehouse and simulated Shopee orders" },
  { key: "tax.view", bit: 21, group: "funding", label: "Tax & sales documents", description: "View the creator's tax filings and invoices" },
  { key: "wallet.use", bit: 22, group: "funding", label: "Wallet & withdrawals", description: "View your balance and request a withdrawal" },
  { key: "certificate.claim", bit: 23, group: "community", label: "Pledge document", description: "Receive and look up contribution receipts" },
  { key: "feedback.send", bit: 24, group: "community", label: "Send feedback", description: "Send feedback to the admin team" },
  { key: "admin.users", bit: 25, group: "admin", label: "Manage account", description: "View and create users, approve KYC and credentials" },
  { key: "admin.finance", bit: 26, group: "admin", label: "Platform finance", description: "Escrow, revenue, and transfer reconciliation" },
  { key: "admin.commerce", bit: 27, group: "admin", label: "Store & warehouse", description: "Tenants and the marketplace product catalog" },
  { key: "admin.moderation", bit: 28, group: "admin", label: "Moderation", description: "Violation reports, content filters, and feedback" },
  { key: "admin.system", bit: 29, group: "admin", label: "Settings & simulation", description: "eKYC, GA4, and platform-wide simulation" },
  { key: "admin.badges", bit: 30, group: "admin", label: "Badge", description: "Create and assign recognition badges" },
  { key: "assistant.use", bit: 31, group: "community", label: "Support chatbot", description: "Open the leaf assistant — ask how to use the platform" },
  { key: "assistant.quick", bit: 32, group: "community", label: "Quick-ask chatbot", description: "Open the droplet assistant on the page you are viewing" },
  { key: "admin.chatbot", bit: 33, group: "admin", label: "Manage chatbot", description: "Toggle the assistant, add an API key, and choose a model" },
] as const;

export type PermissionKey = (typeof PERMISSIONS)[number]["key"];
export type PermissionMap = Record<AccountType, number>;

// The admin account always has every permission on.
const LOCKED: Partial<Record<AccountType, PermissionKey[]>> = {
  ADMIN: PERMISSIONS.map((p) => p.key),
};

export function bitOf(key: PermissionKey): number {
  const item = PERMISSIONS.find((p) => p.key === key);
  return item ? 2 ** item.bit : 0;
}

function asMask(mask: number): number {
  if (!Number.isFinite(mask)) return 0;
  if (mask < 0) return mask >>> 0;
  return Math.trunc(mask);
}

function bitIndex(key: PermissionKey): number {
  return PERMISSIONS.find((p) => p.key === key)?.bit ?? -1;
}

function bitOn(mask: number, bit: number): boolean {
  if (bit < 0 || bit > 52) return false;
  const flag = 2 ** bit;
  return Math.floor(asMask(mask) / flag) % 2 === 1;
}

export function hasBit(mask: number, key: PermissionKey): boolean {
  return bitOn(mask, bitIndex(key));
}

export function setBit(mask: number, key: PermissionKey, enabled: boolean): number {
  const bit = bitIndex(key);
  if (bit < 0) return asMask(mask);
  const current = asMask(mask);
  const on = bitOn(current, bit);
  const flag = 2 ** bit;
  if (enabled && !on) return current + flag;
  if (!enabled && on) return current - flag;
  return current;
}

export function listEnabled(mask: number): PermissionKey[] {
  return PERMISSIONS.filter((p) => hasBit(mask, p.key)).map((p) => p.key);
}

export function maskFromKeys(keys: PermissionKey[]): number {
  return keys.reduce((mask, key) => setBit(mask, key, true), 0);
}

const BACKER_KEYS: PermissionKey[] = [
  "blog.write",
  "pledge.create",
  "chat.use",
  "follow.users",
  "note.use",
  "kyc.submit",
  "profile.edit",
  "report.submit",
  "order.manage",
  "certificate.claim",
  "feedback.send",
  "assistant.use",
  "assistant.quick",
];

const CREATOR_KEYS: PermissionKey[] = [
  ...BACKER_KEYS,
  "campaign.create",
  "campaign.manage",
  "project.create",
  "product.manage",
  "profile.customize",
  "profile.template_publish",
  "membership.manage",
  "channel.sync",
  "tax.view",
  "wallet.use",
];

export const DEFAULT_PERMISSION_MAP: PermissionMap = {
  GUEST: maskFromKeys(["pledge.create", "assistant.use", "assistant.quick"]),
  BACKER: maskFromKeys(BACKER_KEYS),
  CREATOR: maskFromKeys(CREATOR_KEYS),
  CREATOR_PRO: maskFromKeys([...CREATOR_KEYS, "link.health"]),
  ADMIN: maskFromKeys(PERMISSIONS.map((p) => p.key)),
};

export function isLocked(accountType: AccountType, key: PermissionKey): boolean {
  return Boolean(LOCKED[accountType]?.includes(key));
}

export function resolveAccountType(user?: {
  role?: string | null;
  status?: string | null;
  isAdmin?: boolean | null;
} | null): AccountType {
  if (!user) return "GUEST";
  if (user.status === "BANNED") return "GUEST";
  if (user.role === "ADMIN" || user.isAdmin) return "ADMIN";
  if (user.role === "CREATOR" && user.status === "PRO") return "CREATOR_PRO";
  if (user.role === "CREATOR") return "CREATOR";
  return "BACKER";
}

function parseMask(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return asMask(value);
  if (typeof value === "string" && value.trim() !== "") {
    const num = Number(value);
    if (Number.isFinite(num)) return asMask(num);
  }
  return null;
}

function migrationFromBit(version: number): number {
  if (version < 2) return 14;
  if (version < 3) return 17;
  if (version < 4) return 18;
  return 31;
}

function clearBitsFrom(mask: number, fromBit: number): number {
  return PERMISSIONS.reduce((next, perm) => (
    perm.bit >= fromBit ? setBit(next, perm.key, false) : next
  ), asMask(mask));
}

export function sanitizePermissionMap(
  input: unknown,
  options?: { migrate?: boolean },
): PermissionMap {
  const raw = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const version = typeof raw.v === "number" ? raw.v : Number(raw.v) || 1;
  const next = { ...DEFAULT_PERMISSION_MAP };
  for (const type of ACCOUNT_TYPES) {
    const parsed = parseMask(raw[type.key]);
    if (parsed != null) next[type.key] = parsed;
  }
  const shouldMigrate = options?.migrate !== false && version < PERMISSIONS_VERSION;
  if (shouldMigrate) {
    const fromBit = migrationFromBit(version);
    for (const type of ACCOUNT_TYPES) {
      const kept = clearBitsFrom(next[type.key], fromBit);
      next[type.key] = PERMISSIONS.reduce((mask, perm) => (
        perm.bit >= fromBit ? setBit(mask, perm.key, hasBit(DEFAULT_PERMISSION_MAP[type.key], perm.key)) : mask
      ), kept);
    }
  }
  for (const key of LOCKED.ADMIN || []) {
    next.ADMIN = setBit(next.ADMIN, key, true);
  }
  return next;
}
