"use client";

import { useState } from "react";
import Link from "next/link";
import { formatVND, formatDate, extractTextFromDescription } from "@/lib/utils";
import { FileText, Settings, Gift, Tag, Layers, Copy } from "lucide-react";
import { CampaignGrowthProgress } from "@/components/campaign/CampaignGrowthProgress";
import { getCampaignTypeLabel } from "@/lib/campaign-helpers";
import CampaignSubmitBar from "@/components/campaign/CampaignSubmitBar";
import { ConfirmFulfillmentButton } from "@/components/campaign/ConfirmFulfillmentButton";
import { campaignModerationLabel } from "@/lib/moderation/policy";
import { categoryLabel } from "@/types/taxonomy";

interface CreatorCampaignCardProps {
    campaign: {
        id: string;
        slug: string;
        title: string;
        description: string;
        campaignCode: string;
        imageUrl: string | null;
        category: string;
        type: string;
        status: string;
        currentAmount: number;
        goalAmount: number;
        endDate: Date | null;
        _count: {
            pledges: number;
        };
        rejectionReason?: string | null;
        hasProducts?: boolean;
        fulfillmentConfirmedAt?: string | Date | null;
    };
}

export function CloneCampaignButton({ slug, compact = false }: { slug: string; compact?: boolean }) {
    const [busy, setBusy] = useState(false);
    const copy = async (event: React.MouseEvent) => {
        event.preventDefault();
        event.stopPropagation();
        if (!window.confirm("Create a draft copy of this campaign? Existing pledges and orders will not be copied.")) return;
        setBusy(true);
        try {
            const response = await fetch(`/api/campaigns/${slug}/clone`, { method: "POST" });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || "Could not duplicate");
            window.location.href = `/dashboard/creator/edit/${data.slug}`;
        } catch (error) {
            window.alert(error instanceof Error ? error.message : "Could not duplicate");
            setBusy(false);
        }
    };
    if (compact) {
        return (
            <button type="button" onClick={copy} disabled={busy} title="Duplicate as a draft" className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-50">
                <Copy size={16} />
            </button>
        );
    }
    return (
        <button type="button" onClick={copy} disabled={busy} className="h-12 w-full rounded-2xl border border-emerald-100 bg-white text-sm font-black text-emerald-800 transition hover:bg-emerald-50 disabled:opacity-60">
            {busy ? "Duplicating..." : "Duplicate as a draft"}
        </button>
    );
}

export function CreatorCampaignCard({ campaign }: CreatorCampaignCardProps) {
    const progress = Math.min(100, Math.round((campaign.currentAmount / campaign.goalAmount) * 100));

    return (
        <div className="bg-white rounded-6xl border border-gray-100 shadow-soft overflow-hidden group hover:shadow-premium transition-all relative">
            <Link href={`/campaigns/${campaign.slug}`} className="block">
                <div className="relative h-48 overflow-hidden">
                    <img
                        src={campaign.imageUrl || "/placeholder.jpg"}
                        className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                        alt="Campaign"
                    />
                    <div className="absolute top-4 left-4">
                        <span className={`px-3 py-1 bg-white/90 backdrop-blur text-[0.5625rem] font-black uppercase tracking-widest rounded-lg border border-white/20 ${campaign.status === "ACTIVE" ? "text-blue-600" : "text-gray-400"
                            }`}>
                            {campaignModerationLabel(campaign.status)}
                        </span>
                    </div>
                </div>

                <div className="p-8 space-y-6">
                    <div>
                        <div className="flex flex-wrap gap-2 mb-4">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-[0.5625rem] font-black uppercase tracking-widest border border-blue-100">
                                <Tag size={10} />
                                {categoryLabel(campaign.category)}
                            </span>
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[0.5625rem] font-black uppercase tracking-widest border ${campaign.type === 'REWARD'
                                ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                                : 'bg-orange-50 text-orange-600 border-orange-100'
                                }`}>
                                <Layers size={10} />
                                {getCampaignTypeLabel(campaign.type as any)}
                            </span>
                        </div>
                        <div className="flex items-center gap-2 mb-2">
                            <h3 className="text-xl font-black text-gray-900 leading-tight truncate group-hover:text-blue-600 transition">
                                {campaign.title}
                            </h3>
                        </div>
                        <div className="flex items-center gap-2 mb-2">
                            <span className="text-[0.625rem] font-mono font-bold text-gray-400 bg-gray-50 px-2 py-1 rounded border border-gray-200">
                                {campaign.campaignCode}
                            </span>
                        </div>
                        <p className="text-xs text-gray-400 font-medium line-clamp-2">{extractTextFromDescription(campaign.description)}</p>
                    </div>

                    <div className="space-y-4">
                        <CampaignGrowthProgress
                            currentAmount={campaign.currentAmount}
                            goalAmount={campaign.goalAmount}
                            variant="compact"
                            size="sm"
                            showTree={false}
                        />
                        <div className="flex justify-between text-[0.625rem] font-black text-gray-400 uppercase tracking-widest">
                            <span>{campaign._count.pledges} supporters</span>
                            <span>Ends: {campaign.endDate ? formatDate(campaign.endDate) : "No deadline"}</span>
                        </div>
                    </div>
                </div>
            </Link>

            {/* Action buttons - positioned absolutely to stay on top */}
            <div className="px-8 pb-8 space-y-3 relative z-10">
                <CampaignSubmitBar
                    slug={campaign.slug}
                    status={campaign.status}
                    rejectionReason={campaign.rejectionReason}
                    successPledgeCount={campaign._count.pledges}
                />
                <CloneCampaignButton slug={campaign.slug} />
                <ConfirmFulfillmentButton
                    slug={campaign.slug}
                    status={campaign.status}
                    hasProducts={Boolean(campaign.hasProducts)}
                    confirmedAt={campaign.fulfillmentConfirmedAt}
                />
                <div className="flex gap-2">
                <Link
                    href={`/dashboard/creator/statement/${campaign.id}`}
                    className="flex-1 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center hover:bg-emerald-600 hover:text-white transition active:scale-95 gap-2 font-black text-sm"
                    onClick={(e) => e.stopPropagation()}
                >
                    <FileText size={18} />
                    Report
                </Link>
                <Link
                    href={`/dashboard/creator/rewards/${campaign.slug}`}
                    className="flex-1 h-14 bg-orange-50 text-orange-600 rounded-2xl flex items-center justify-center hover:bg-orange-600 hover:text-white transition active:scale-95 gap-2 font-black text-sm"
                    onClick={(e) => e.stopPropagation()}
                >
                    <Gift size={18} />
                    Gift
                </Link>
                <Link
                    href={`/dashboard/creator/edit/${campaign.slug}`}
                    className="flex-1 h-14 bg-gray-50 text-gray-600 rounded-2xl flex items-center justify-center hover:bg-gray-900 hover:text-white transition active:scale-95 gap-2 font-black text-sm"
                    onClick={(e) => e.stopPropagation()}
                >
                    <Settings size={18} />
                    Edit
                </Link>
                </div>
            </div>
        </div>
    );
}
