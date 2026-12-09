/**
 * E-wallets a user can keep in their saved accounts.
 *
 * A wallet has no bank account number: money reaches it by the phone number or wallet ID
 * registered with the provider. No automatic payout rail reaches a wallet, so a payout to
 * one of these is a manual transfer by the finance team.
 */
export type Wallet = { name: string; short: string };

export const WALLETS: Wallet[] = [
  { name: "MoMo", short: "MoMo" },
  { name: "ZaloPay", short: "ZaloPay" },
  { name: "ShopeePay", short: "ShopeePay" },
  { name: "VNPAY", short: "VNPAY" },
  { name: "Viettel Money", short: "Viettel" },
];
