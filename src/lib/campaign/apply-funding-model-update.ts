import { assertFundingModelAllowed, canEditFundingModel } from "@/lib/funding-model";

export function applyFundingModelUpdate(params: {
  requestedModel: unknown;
  currentModel: string;
  status: string;
  hasProducts: boolean;
}): { ok: true; fundingModel?: string } | { ok: false; error: string } {
  if (params.requestedModel !== undefined) {
    const fundingCheck = assertFundingModelAllowed({
      fundingModel: typeof params.requestedModel === "string" ? params.requestedModel : (params.requestedModel as any),
      hasSellableRewards: params.hasProducts,
    });
    if (!fundingCheck.ok) {
      return { ok: false, error: fundingCheck.error };
    }
    if (fundingCheck.model !== params.currentModel) {
      if (!canEditFundingModel(params.status)) {
        return { ok: false, error: "Cannot change the fundraising model after the campaign is approved" };
      }
      return { ok: true, fundingModel: fundingCheck.model };
    }
    return { ok: true };
  }
  return { ok: true };
}
