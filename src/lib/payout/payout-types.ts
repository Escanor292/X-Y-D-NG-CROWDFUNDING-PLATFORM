/** Payout shapes shared by server code and client components (no server-only imports here). */

/** Smallest withdrawal the finance team handles; the form and the API must agree on it. */
export const MIN_PAYOUT_AMOUNT = 100_000;

/** Status wording and colours, shared so the creator wallet and the admin queue never disagree. */
export const PAYOUT_STATUS_LABEL: Record<string, string> = {
  PENDING: "Waiting for approval",
  APPROVED: "Approved, transfer pending",
  PAID: "Transferred",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled by you",
};

/**
 * Compare a bank account holder with the KYC full name: accents, case, punctuation and extra
 * spaces must not matter. Banks still reject transfers to a genuinely different person, so the
 * admin and the creator both get a warning when these do not match.
 */
export function personNamesMatch(left: string | null | undefined, right: string | null | undefined): boolean {
  const normalize = (value: string | null | undefined) =>
    String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

  const a = normalize(left);
  const b = normalize(right);
  if (!a || !b) return false;
  return a === b;
}

export const PAYOUT_STATUS_TONE: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-800",
  APPROVED: "bg-blue-50 text-blue-700",
  PAID: "bg-emerald-50 text-emerald-700",
  REJECTED: "bg-rose-50 text-rose-700",
  CANCELLED: "bg-slate-100 text-slate-600",
};

export interface PayoutRequestView {
  id: string;
  amount: number;
  bankName: string;
  bankAccount: string;
  bankHolder: string;
  status: string;
  note: string | null;
  transferRef: string | null;
  createdAt: string;
  reviewedAt: string | null;
  paidAt: string | null;
  creatorId: string;
  creatorName?: string | null;
  creatorEmail?: string | null;
  /** Full name from the creator's KYC, when one exists. */
  kycName?: string | null;
  /** `false` when the bank holder differs from the KYC name; `null` when there is no KYC to compare. */
  nameMatchesKyc?: boolean | null;
}
