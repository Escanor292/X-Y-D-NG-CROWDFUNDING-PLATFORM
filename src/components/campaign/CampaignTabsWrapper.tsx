'use client';

import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { formatVND, formatDate } from "@/lib/utils";
import { BookOpen } from "lucide-react";
import CommentSection from "@/components/campaign/CommentSection";
import UpdateSection from "@/components/campaign/UpdateSection";
import CampaignStoryWithOutline from "@/components/campaign/CampaignStoryWithOutline";
import BackerLink from "@/components/campaign/BackerLink";
import CampaignRewards from "@/components/campaign/CampaignRewards";
import LinkedBlogsSection from "@/components/campaign/LinkedBlogsSection";
import { useI18n } from "@/i18n";

interface CampaignTabsWrapperProps {
    campaign: any;
    isCreator: boolean;
    slug: string;
    daysLeft: number | string;
    percentRaised: number;
}

const tabTriggerClass =
    "relative py-3.5 px-1 -mb-px text-sm font-semibold transition-all duration-200 border-b-2 border-transparent text-gray-500 hover:text-gray-900 bg-transparent rounded-none data-[state=active]:border-pgreen data-[state=active]:text-pgreen data-[state=active]:font-bold data-[state=active]:bg-transparent data-[state=active]:shadow-none cursor-pointer";

export default function CampaignTabsWrapper({
    campaign,
    isCreator,
    slug,
    daysLeft,
    percentRaised
}: CampaignTabsWrapperProps) {
    const { t } = useI18n();
    return (
        <div className="w-full">
            <Tabs defaultValue="details" className="w-full">
                {/* Tabs Navigation */}
                <div className="border-b border-gray-200 bg-white mb-6 sticky top-16 z-20 backdrop-blur-md bg-white/95">
                    <TabsList className="h-auto bg-transparent p-0 gap-6 sm:gap-8 w-full justify-start overflow-x-auto no-scrollbar">
                        <TabsTrigger value="details" className={tabTriggerClass}>
                            {t("campaign.tabStory")}
                        </TabsTrigger>
                        <TabsTrigger value="updates" className={tabTriggerClass}>
                            {t("campaign.tabUpdates")}
                        </TabsTrigger>
                        <TabsTrigger value="blogs" className={`${tabTriggerClass} flex items-center gap-2`}>
                            <BookOpen className="h-4 w-4" />
                            Blog
                            {campaign.linkedBlogs && campaign.linkedBlogs.length > 0 && (
                                <span className="ml-1 px-2 py-0.5 bg-emerald-100 text-emerald-800 text-xs font-semibold rounded-full">
                                    {campaign.linkedBlogs.length}
                                </span>
                            )}
                        </TabsTrigger>
                        <TabsTrigger value="backers" className={tabTriggerClass}>
                            {t("campaign.tabBackers")}
                            {(campaign as any)._count?.pledges > 0 && (
                                <span className="ml-1.5 text-xs text-gray-400 font-normal">
                                    ({(campaign as any)._count.pledges})
                                </span>
                            )}
                        </TabsTrigger>
                        <TabsTrigger value="comments" className={tabTriggerClass}>
                            {t("campaign.tabTalk")}
                        </TabsTrigger>
                    </TabsList>
                </div>

                {/* Content */}
                <div className="w-full">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Main Content */}
                        <div className="lg:col-span-2">
                            <TabsContent value="details" className="mt-0">
                                <CampaignStoryWithOutline
                                    content={campaign.longDescription || campaign.description}
                                />
                            </TabsContent>

                            <TabsContent value="updates" className="mt-0">
                                <UpdateSection campaignId={campaign.id} slug={slug} isCreator={isCreator} />
                            </TabsContent>

                            <TabsContent value="blogs" className="mt-0">
                                <LinkedBlogsSection linkedBlogs={campaign.linkedBlogs || []} />
                            </TabsContent>

                            <TabsContent value="backers" className="mt-0">
                                <div className="space-y-6">
                                    <h2 className="text-2xl font-bold text-gray-900">
                                        {t("campaign.tabBackers")} ({(campaign as any)._count?.pledges || 0})
                                    </h2>
                                    {campaign.pledges && campaign.pledges.length > 0 ? (
                                        <div className="space-y-4">
                                            {campaign.pledges.map((pledge: any) => (
                                                <div key={pledge.id} className="bg-white border border-gray-200 rounded-lg p-4">
                                                    <BackerLink
                                                        userId={pledge.userId}
                                                        userName={pledge.users?.name}
                                                        displayName={pledge.displayName}
                                                        isAnonymous={pledge.isAnonymous}
                                                        userAvatar={pledge.users?.avatar}
                                                    />
                                                    <div className="mt-2 text-sm text-gray-500">
                                                        {t("supporters.gave")} {formatVND(pledge.amount)} • {formatDate(pledge.createdAt)}
                                                    </div>
                                                </div>
                                            ))}
                                            {(campaign as any)._count?.pledges > 5 && (
                                                <div className="text-center py-4">
                                                    <p className="text-sm text-gray-500">
                                                        {t("supporters.more", { n: (campaign as any)._count.pledges - 5 })}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <p className="text-gray-600">{t("supporters.empty")}</p>
                                    )}
                                </div>
                            </TabsContent>

                            <TabsContent value="comments" className="mt-0">
                                <CommentSection campaignId={campaign.id} slug={slug} />
                            </TabsContent>
                        </div>

                        {/* Sidebar */}
                        <div className="lg:col-span-1">
                            <div className="lg:sticky lg:top-32 space-y-6">
                                {/* Rewards Section */}
                                <CampaignRewards
                                    campaignId={campaign.id}
                                    rewards={campaign.rewards || []}
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </Tabs>
        </div>
    );
}
