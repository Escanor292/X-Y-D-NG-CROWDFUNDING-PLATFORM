"use client";

import { CampaignListItem } from "@/types/campaign";
import { CampaignCard } from "./CampaignCard";

interface CampaignGridProps {
  projects: CampaignListItem[];
  /** Trên điện thoại: lướt ngang từng thẻ. Từ 640px vẫn là lưới như cũ. */
  railOnMobile?: boolean;
}

export function CampaignGrid({ projects, railOnMobile = false }: CampaignGridProps) {
  return (
    <div
      className={
        railOnMobile
          ? "card-rail items-stretch sm:grid sm:grid-cols-2 sm:gap-6 lg:grid-cols-3"
          : "grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3"
      }
    >
      {projects.map((project) => (
        <CampaignCard key={project.id} project={project} />
      ))}
    </div>
  );
}
