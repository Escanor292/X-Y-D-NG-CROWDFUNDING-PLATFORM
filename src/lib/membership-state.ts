export const MEMBERSHIP_HOLD_MS = 48 * 60 * 60 * 1000;
export const MEMBERSHIP_GRACE_MS = 3 * 24 * 60 * 60 * 1000;
export const RENEW_OPEN_MS = 14 * 24 * 60 * 60 * 1000;
export const MEMBERSHIP_INVOICE_MS = 7 * 24 * 60 * 60 * 1000;

const DAY = 24 * 60 * 60 * 1000;

export type EffectiveMembershipState = "PENDING_PAYMENT" | "ACTIVE" | "GRACE" | "ENDED" | "EXPIRED";

export type MembershipClock = {
  status: string;
  currentPeriodEnd?: Date | string | null;
  holdUntil?: Date | string | null;
  graceUntil?: Date | string | null;
};

export type SeatRow = MembershipClock & {
  id?: string;
  tierId: string;
  pendingTierId?: string | null;
  pendingKind?: string | null;
};

function at(value?: Date | string | null) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function effectiveMembershipState(row: MembershipClock, now = new Date()): EffectiveMembershipState {
  const end = at(row.currentPeriodEnd);
  const hold = at(row.holdUntil);
  const grace = at(row.graceUntil) ?? (end ? new Date(end.getTime() + MEMBERSHIP_GRACE_MS) : null);
  if (row.status === "PENDING_PAYMENT") {
    return hold && hold.getTime() > now.getTime() ? "PENDING_PAYMENT" : "EXPIRED";
  }
  if (row.status === "EXPIRED") return "EXPIRED";
  if (row.status === "ENDED" || row.status === "CANCELED") return "ENDED";
  if (row.status === "ACTIVE" || row.status === "GRACE" || row.status === "PAST_DUE") {
    if (end && end.getTime() > now.getTime()) return "ACTIVE";
    if (grace && grace.getTime() > now.getTime()) return "GRACE";
    return "ENDED";
  }
  return "ENDED";
}

export function holdStillOpen(holdUntil?: Date | string | null, now = new Date()) {
  const hold = at(holdUntil);
  return Boolean(hold && hold.getTime() > now.getTime());
}

/** ACTIVE hoặc còn trong 3 ngày GRACE vẫn giữ quyền đọc nội dung / dùng ưu đãi. */
export function hasMembershipRights(row: MembershipClock, now = new Date()) {
  const state = effectiveMembershipState(row, now);
  return state === "ACTIVE" || state === "GRACE";
}

export function holdsMembershipSeat(row: SeatRow, tierId: string, now = new Date()) {
  const state = effectiveMembershipState(row, now);
  if (row.tierId === tierId && (state === "ACTIVE" || state === "GRACE" || state === "PENDING_PAYMENT")) return true;
  const hold = at(row.holdUntil);
  return row.pendingTierId === tierId && row.pendingKind === "UPGRADE" && Boolean(hold && hold.getTime() > now.getTime());
}

export function seatsUsed(rows: SeatRow[], tierId: string, exceptId?: string | null, now = new Date()) {
  return rows.filter((row) => row.id !== exceptId && holdsMembershipSeat(row, tierId, now)).length;
}

export function proratedUpgradeAmount(oldAmount: number, newAmount: number, periodStart: Date, periodEnd: Date, now = new Date()) {
  if (!(newAmount > oldAmount)) return 0;
  const total = periodEnd.getTime() - periodStart.getTime();
  const left = periodEnd.getTime() - now.getTime();
  if (total <= 0 || left <= 0) return 0;
  return Math.max(0, Math.round(((newAmount - oldAmount) * left) / total));
}

export function renewWindowOpen(endsAt: Date | string | null | undefined, now = new Date()) {
  const end = at(endsAt);
  if (!end) return false;
  const left = end.getTime() - now.getTime();
  return left <= RENEW_OPEN_MS;
}

export function dueReminder(endsAt: Date, lastReminderAt: Date | null, now = new Date()): "T7" | "T3" | "T1" | null {
  const left = endsAt.getTime() - now.getTime();
  if (left <= 0) return null;
  const windows: Array<{ id: "T7" | "T3" | "T1"; start: number }> = [
    { id: "T7", start: 7 * DAY },
    { id: "T3", start: 3 * DAY },
    { id: "T1", start: 1 * DAY },
  ];
  const window = windows.find((item, index) => left <= item.start && left > (windows[index + 1]?.start ?? 0));
  if (!window) return null;
  const openedAt = endsAt.getTime() - window.start;
  if (lastReminderAt && lastReminderAt.getTime() >= openedAt) return null;
  return window.id;
}

export function resolveSnapshotBenefits(
  versions: Array<{ tierId: string; amount: number; benefits: string[] }>,
  mine: { tierId: string; amount: number; benefits: string[] },
) {
  const latest = new Map<string, { tierId: string; amount: number; benefits: string[] }>();
  for (const version of versions) latest.set(version.tierId, version);
  latest.set(mine.tierId, mine);
  const set = new Set<string>();
  for (const version of latest.values()) {
    if (version.amount <= mine.amount) {
      for (const benefit of version.benefits) set.add(benefit);
    }
  }
  return [...set];
}

export function canApplyVersionToCurrent(
  before: { amount: number; interval: string; benefits: string[] },
  after: { amount: number; interval: string; benefits: string[] },
) {
  return before.amount === after.amount
    && before.interval === after.interval
    && before.benefits.every((benefit) => after.benefits.includes(benefit));
}
