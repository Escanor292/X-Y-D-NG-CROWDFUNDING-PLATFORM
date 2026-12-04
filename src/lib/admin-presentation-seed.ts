import type { PresentationDeck } from "@/lib/admin-presentation-types";
import { BUSINESS_SLIDES_A } from "@/lib/admin-presentation-seed-business-a";
import { BUSINESS_SLIDES_B } from "@/lib/admin-presentation-seed-business-b";
import { BUSINESS_SLIDES_C } from "@/lib/admin-presentation-seed-business-c";

/** Bump when slide copy changes — the active deck in Postgres is overwritten with this payload. */
export const PRESENTATION_SEED_VERSION = 42;

export const PRESENTATION_MEDIA_FILES = [
  "chung-nhan-tt-uh.jpg",
  "bien-lai-thanh-toan.jpg",
  "donation-reward.jpg",
  "ga-ran-truyen-thong.jpg",
  "ga-ran-nen-tang.jpg",
  "ban-do-quy-mo.jpg",
  "kho-do.jpg",
  "ve-uu-dai.jpg",
  "usecase-tute.png",
  "flow-guest-backer.png",
  "flow-creator-admin.png",
  "activity-checkout.png",
  "dfd-cap-0.png",
  "dfd-cap-1.png",
] as const;

export const DEFAULT_PRESENTATION_DECK: PresentationDeck = {
  version: PRESENTATION_SEED_VERSION,
  brand: "Tu Te Fund · Internal presentation",
  title: "Hybrid Donation + Reward model",
  slides: [...BUSINESS_SLIDES_A, ...BUSINESS_SLIDES_B, ...BUSINESS_SLIDES_C],
};
