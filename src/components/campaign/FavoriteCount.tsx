"use client";

import StylizedHeart from "@/components/shared/StylizedHeart";
import { useI18n } from "@/i18n";
import { useEffect, useState } from "react";

interface FavoriteCountProps {
    campaignId: string;
    campaignSlug?: string;
}

export default function FavoriteCount({ campaignId, campaignSlug }: FavoriteCountProps) {
    const { t, locale } = useI18n();
    const [count, setCount] = useState(0);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        async function fetchFollowersCount() {
            try {
                setIsLoading(true);

                const identifier = campaignSlug || campaignId;
                const response = await fetch(`/api/campaigns/${identifier}/follow`);

                if (response.ok) {
                    const data = await response.json();
                    setCount(data.followersCount || 0);
                } else {
                    setCount(0);
                }
            } catch (error) {
                console.error('Error fetching followers count:', error);
                setCount(0);
            } finally {
                setIsLoading(false);
            }
        }

        fetchFollowersCount();

        const handleFollowChange = (e: CustomEvent) => {
            if (typeof e.detail?.followersCount === "number") {
                setCount(e.detail.followersCount);
            } else if (typeof e.detail?.delta === "number") {
                setCount((prev) => Math.max(0, prev + e.detail.delta));
            }
        };

        window.addEventListener("campaign-follow-changed", handleFollowChange as EventListener);
        return () => {
            window.removeEventListener("campaign-follow-changed", handleFollowChange as EventListener);
        };
    }, [campaignId, campaignSlug]);

    return (
        <div className="flex items-center gap-3 text-gray-600">
            <StylizedHeart filled className="w-5 h-5" />
            <div>
                <div className="text-2xl font-bold text-gray-900">
                    {isLoading ? '...' : count.toLocaleString(locale === "en" ? "en-US" : "vi-VN")}
                </div>
                <div className="text-sm text-gray-500">{t("campaign.followersLabel")}</div>
            </div>
        </div>
    );
}
