"use client";

import { useState } from "react";
import ImageCarousel from "./ImageCarousel";
import LiveCommerceSection, { LiveRewardItem } from "@/components/live/LiveCommerceSection";
import { Radio, Image as ImageIcon } from "lucide-react";
import { isValidLiveStreamUrl } from "@/lib/live-stream";

interface CampaignMediaViewProps {
  images: string[];
  alt: string;
  videoUrl?: string | null;
  campaignId: string;
  campaignTitle: string;
  rewards?: LiveRewardItem[];
}

export default function CampaignMediaView({
  images,
  alt,
  videoUrl,
  campaignId,
  campaignTitle,
  rewards = [],
}: CampaignMediaViewProps) {
  const hasLive = Boolean(videoUrl && isValidLiveStreamUrl(videoUrl));
  const [activeTab, setActiveTab] = useState<"live" | "images">(hasLive ? "live" : "images");

  if (!hasLive) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-lg border border-gray-200">
        <ImageCarousel images={images} alt={alt} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Switcher Tab */}
      <div className="flex items-center justify-between bg-gray-50 p-1.5 rounded-xl border border-gray-200">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("live")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === "live"
                ? "bg-red-600 text-white shadow-sm"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-200/60"
            }`}
          >
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>Go live</span>
          </button>

          <button
            onClick={() => setActiveTab("images")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === "images"
                ? "bg-white text-gray-900 shadow-sm border border-gray-200"
                : "text-gray-600 hover:text-gray-900 hover:bg-gray-200/60"
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Photo library ({images.length})</span>
          </button>
        </div>

        <span className="text-[0.6875rem] font-medium text-gray-400 hidden sm:inline px-2">
          {activeTab === "live" ? "Opening the live stream" : "View campaign photos"}
        </span>
      </div>

      {/* Main Content */}
      {activeTab === "live" && videoUrl ? (
        <LiveCommerceSection
          videoUrl={videoUrl}
          campaignId={campaignId}
          campaignTitle={campaignTitle}
          rewards={rewards}
        />
      ) : (
        <div className="aspect-video w-full overflow-hidden rounded-lg border border-gray-200">
          <ImageCarousel images={images} alt={alt} />
        </div>
      )}
    </div>
  );
}
