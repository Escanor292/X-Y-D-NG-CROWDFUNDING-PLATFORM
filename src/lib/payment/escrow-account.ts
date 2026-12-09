import { readIntegrationSettings } from "@/lib/integration-settings";

export type EscrowBankAccount = {
  bankName: string;
  bankBin: string;
  accountNumber: string;
  accountHolder: string;
  branch?: string;
};

export async function getEscrowBankAccount(): Promise<EscrowBankAccount> {
  const settings = await readIntegrationSettings();
  return {
    bankName: settings.escrowBankName || "Vietcombank",
    bankBin: settings.escrowBankBin || "970436",
    accountNumber: settings.escrowAccountNumber || "0123456789",
    accountHolder: settings.escrowAccountHolder || "CONG TY TUTE FUND",
    branch: settings.escrowBankBranch || undefined,
  };
}

export function buildTransferContent(pledgeId: string) {
  const compact = pledgeId.replace(/-/g, "").slice(0, 10).toUpperCase();
  return `TUTE ${compact}`;
}

export function buildVietQrImageUrl(params: {
  amount: number;
  addInfo: string;
  account?: EscrowBankAccount;
}) {
  const account = params.account;
  const info = encodeURIComponent(params.addInfo);
  // Caller should pass account; fall back to defaults synchronously if not provided.
  const bankBin = account?.bankBin || "970436";
  const accountNumber = account?.accountNumber || "0123456789";
  const accountHolder = account?.accountHolder || "CONG TY TUTE FUND";
  return `https://img.vietqr.io/image/${bankBin}-${accountNumber}-compact2.png?amount=${Math.round(params.amount)}&addInfo=${info}&accountName=${encodeURIComponent(accountHolder)}`;
}
