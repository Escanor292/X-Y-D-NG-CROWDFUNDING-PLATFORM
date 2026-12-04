"use client";

import { HeartHandshake, Share2, Flag } from "lucide-react";
import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { getFollowButtonClass, getFollowIconClass } from "@/lib/button-styles";
import CampaignReportModal from "./CampaignReportModal";
import { useOwnerView } from "@/components/owner/OwnerViewContext";
import { useI18n } from "@/i18n";

interface CampaignActionsProps {
    campaignTitle: string;
    campaignSlug: string;
    campaignId: string;
}

export default function CampaignActions({ campaignTitle, campaignSlug, campaignId }: CampaignActionsProps) {
    const { data: session } = useSession();
    const router = useRouter();
    const [isFavorited, setIsFavorited] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [showReportModal, setShowReportModal] = useState(false);
    const { showOwnerUi } = useOwnerView();
    const { t } = useI18n();

    useEffect(() => {
        // Check API follow status if logged in
        if (session?.user && campaignSlug) {
            let isMounted = true;
            fetch(`/api/campaigns/${campaignSlug}/follow`)
                .then((res) => (res.ok ? res.json() : null))
                .then((data) => {
                    if (isMounted && data && typeof data.isFollowing === "boolean") {
                        setIsFavorited(data.isFollowing);
                    }
                })
                .catch(() => {});
            return () => {
                isMounted = false;
            };
        }

        // Fallback to localStorage for guest
        const stored = localStorage.getItem("favoriteCampaigns");
        if (stored) {
            try {
                const favoriteIds = JSON.parse(stored);
                setIsFavorited(favoriteIds.includes(campaignId));
            } catch (error) {
                console.error("Error loading favorites:", error);
            }
        }
    }, [campaignId, campaignSlug, session?.user]);

    const handleFavorite = async () => {
        if (!session?.user) {
            toast.error(t("campaign.loginToFollow"));
            const redirectUrl = typeof window !== "undefined" ? window.location.pathname : `/campaigns/${campaignSlug}`;
            router.push(`/auth/login?callbackUrl=${encodeURIComponent(redirectUrl)}`);
            return;
        }

        if (isLoading) return;

        const nextFavorited = !isFavorited;
        setIsFavorited(nextFavorited);
        setIsLoading(true);

        // Optimistically notify FavoriteCount
        window.dispatchEvent(
            new CustomEvent("campaign-follow-changed", {
                detail: { delta: nextFavorited ? 1 : -1 },
            })
        );

        // Sync with localStorage
        const stored = localStorage.getItem("favoriteCampaigns");
        let favoriteIds: string[] = [];
        if (stored) {
            try {
                favoriteIds = JSON.parse(stored);
            } catch {
                favoriteIds = [];
            }
        }
        if (nextFavorited) {
            if (!favoriteIds.includes(campaignId)) favoriteIds.push(campaignId);
        } else {
            favoriteIds = favoriteIds.filter((id) => id !== campaignId);
        }
        localStorage.setItem("favoriteCampaigns", JSON.stringify(favoriteIds));

        try {
            const res = await fetch(`/api/campaigns/${campaignSlug}/follow`, {
                method: nextFavorited ? "POST" : "DELETE",
                headers: { "Content-Type": "application/json" },
                body: nextFavorited ? JSON.stringify({}) : undefined,
            });

            const data = await res.json();
            if (!res.ok) throw new Error(data.error || t("campaign.actionError"));

            toast.success(
                data.message ||
                    (nextFavorited
                        ? t("campaign.followed")
                        : t("campaign.unfollowed"))
            );

            if (typeof data.followersCount === "number") {
                window.dispatchEvent(
                    new CustomEvent("campaign-follow-changed", {
                        detail: { followersCount: data.followersCount },
                    })
                );
            }
        } catch (err: any) {
            // Revert state
            setIsFavorited(!nextFavorited);
            window.dispatchEvent(
                new CustomEvent("campaign-follow-changed", {
                    detail: { delta: nextFavorited ? -1 : 1 },
                })
            );
            toast.error(err.message || t("campaign.actionError"));
        } finally {
            setIsLoading(false);
        }
    };

    const handleShare = async () => {
        const url = `${window.location.origin}/campaigns/${campaignSlug}`;
        if (navigator.share) {
            try {
                await navigator.share({
                    title: campaignTitle,
                    text: t("campaign.shareText", { title: campaignTitle }),
                    url: url,
                });
            } catch {
                // Share cancelled
            }
        } else {
            try {
                await navigator.clipboard.writeText(url);
                toast.success(t("campaign.linkCopied"));
            } catch {
                toast.error(t("campaign.linkCopyFail"));
            }
        }
    };

    return (
        <>
            <div className="flex items-center gap-3">
                {!showOwnerUi && (
                    <button
                        type="button"
                        onClick={handleFavorite}
                        disabled={isLoading}
                        data-analytics-cta="campaign_favorite"
                        data-analytics-label={isFavorited ? "Unfollow" : "Follow"}
                        className={getFollowButtonClass(isFavorited, "flex-1 py-3 px-4")}
                        title={isFavorited ? t("campaign.following") : t("campaign.follow")}
                    >
                        <HeartHandshake
                            size={16}
                            className={`${getFollowIconClass(isFavorited)} ${
                                isFavorited ? "fill-current" : ""
                            }`}
                        />
                        <span>{isFavorited ? t("campaign.following") : t("campaign.follow")}</span>
                    </button>
                )}

                <button
                    type="button"
                    onClick={handleShare}
                    data-analytics-cta="campaign_share"
                    data-analytics-label="Chia se"
                    className="border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold p-3 rounded-lg transition-colors"
                    title={t("campaign.share")}
                >
                    <Share2 size={18} className="text-gray-600" />
                </button>

                {!showOwnerUi && (
                    <button
                        type="button"
                        onClick={() => setShowReportModal(true)}
                        data-analytics-cta="campaign_report"
                        data-analytics-label="Campaign report"
                        className="border border-gray-300 hover:bg-red-50 text-gray-700 hover:text-red-600 font-semibold p-3 rounded-lg transition-colors"
                        title={t("campaign.report")}
                    >
                        <Flag size={18} className="text-gray-600 hover:text-red-600" />
                    </button>
                )}
            </div>

            <CampaignReportModal
                campaignSlug={campaignSlug}
                campaignTitle={campaignTitle}
                isOpen={showReportModal}
                onClose={() => setShowReportModal(false)}
            />
        </>
    );
}

