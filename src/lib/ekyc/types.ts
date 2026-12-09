export type EkycProviderName = "sandbox" | "vnpt" | "fpt";

export type EkycVerdict = "PASS" | "REVIEW" | "FAIL";

export type IdCardType = "CMND" | "CCCD" | "PASSPORT";

export type OcrFields = {
  fullName: string;
  idCardNumber: string;
  idCardType: IdCardType;
  dateOfBirth?: string | null;
  idCardIssueDate?: string | null;
  idCardIssuePlace?: string | null;
  placeOfBirth?: string | null;
  permanentAddress?: string | null;
};

export type QualityReport = {
  frontOk: boolean;
  backOk: boolean;
  selfieOk: boolean;
  notes: string[];
};

export type EkycAnalyzeInput = {
  sessionId: string;
  userId: string;
  frontImageUrl: string;
  backImageUrl: string;
  selfieImageUrl: string;
  hint?: Partial<OcrFields>;
};

export type EkycAnalyzeResult = {
  provider: EkycProviderName;
  sessionId: string;
  quality: QualityReport;
  ocr: OcrFields;
  livenessPassed: boolean;
  livenessScore: number;
  faceMatchScore: number;
  verdict: EkycVerdict;
  raw?: Record<string, unknown>;
};

export type EkycMeta = {
  provider: EkycProviderName;
  sessionId: string;
  livenessScore: number;
  faceMatchScore: number;
  livenessPassed: boolean;
  ocrEdited: boolean;
  ocrRaw: OcrFields;
  verdict: EkycVerdict;
  method: "MANUAL" | "EKYC" | "HYBRID";
  quality?: QualityReport;
  confirmedAt?: string;
};

import { readIntegrationSettings } from "@/lib/integration-settings";

export async function getEkycPassScore(): Promise<number> {
  const settings = await readIntegrationSettings();
  return settings.ekycPassScore;
}

export async function getEkycReviewScore(): Promise<number> {
  const settings = await readIntegrationSettings();
  return settings.ekycReviewScore;
}

export async function decideVerdict(input: {
  livenessPassed: boolean;
  faceMatchScore: number;
  qualityOk: boolean;
}): Promise<EkycVerdict> {
  if (!input.qualityOk || !input.livenessPassed) return "FAIL";
  const reviewScore = await getEkycReviewScore();
  const passScore = await getEkycPassScore();
  if (input.faceMatchScore < reviewScore) return "FAIL";
  if (input.faceMatchScore < passScore) return "REVIEW";
  return "PASS";
}
