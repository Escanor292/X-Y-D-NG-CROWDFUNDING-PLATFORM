"use client";

import { useI18n, type MessageKey } from "@/i18n";

const CATEGORY: Record<string, MessageKey> = {
  "Công nghệ": "cat.tech",
  "Môi trường": "cat.env",
  "Giáo dục": "cat.edu",
  "Cộng đồng": "cat.community",
  "Sức khỏe": "cat.health",
  "Y tế": "cat.health",
  "Nghệ thuật": "cat.art",
  "Động vật": "cat.animal",
  "Nông nghiệp": "cat.agri",
  "Giải trí": "cat.fun",
};

const CATEGORY_EN: Record<string, string> = {
  "Công nghệ": "Technology",
  "Môi trường": "Environment",
  "Giáo dục": "Education",
  "Cộng đồng": "Community",
  "Sức khỏe": "Health",
  "Y tế": "Health",
  "Nghệ thuật": "Arts",
  "Động vật": "Animals",
  "Nông nghiệp": "Agriculture",
  "Giải trí": "Entertainment",
  "Kinh doanh": "Business",
  "Khẩn cấp & Từ thiện": "Emergency & charity",
};

const TYPE: Record<string, MessageKey> = {
  REWARD: "catalog.typeReward",
  DONATION: "catalog.typeDonation",
};

export default function CatalogLabel({
  kind,
  value,
}: {
  kind: "category" | "type" | "funding";
  value?: string | null;
}) {
  const { locale, t } = useI18n();
  if (kind === "category") {
    if (!value) return <>{locale === "en" ? "Community" : t("cat.community")}</>;
    if (locale === "en" && CATEGORY_EN[value]) return <>{CATEGORY_EN[value]}</>;
    const key = CATEGORY[value];
    return <>{key ? t(key) : value}</>;
  }
  if (kind === "type") {
    const key = value ? TYPE[value] : undefined;
    return <>{key ? t(key) : value || ""}</>;
  }
  if (value === "KEEP_IT_ALL") return <>{t("catalog.fundingKia")}</>;
  return <>{t("catalog.fundingAon")}</>;
}
