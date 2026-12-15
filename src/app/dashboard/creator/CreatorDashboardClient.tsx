'use client';

import { useState, useMemo } from 'react';
import { formatVND } from "@/lib/utils";
import Link from "next/link";
import { Plus, Rocket, Users, Target, Activity, Zap, Grid, List } from "lucide-react";
import { CreatorCampaignCard } from "@/components/dashboard/CreatorCampaignCard";
import CampaignSearch, { CampaignFilters } from "@/components/dashboard/CampaignSearch";
import CampaignListView from "@/components/dashboard/CampaignListView";
import { BrokenLinksPanel } from "@/components/dashboard/BrokenLinksPanel";

interface Campaign {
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
    createdAt: Date;
    projectId: string | null;
    _count: {
        pledges: number;
    };
    rejectionReason?: string | null;
    hasProducts?: boolean;
    fulfillmentConfirmedAt?: string | Date | null;
}

interface ProjectOption {
    id: string;
    title: string;
}

interface CreatorDashboardClientProps {
    campaigns: Campaign[];
    totalRaised: number;
    totalBackers: number;
    projects: ProjectOption[];
    isPro?: boolean;
}

export default function CreatorDashboardClient({
    campaigns = [], // Default value to avoid undefined
    totalRaised = 0,
    totalBackers = 0,
    projects = [],
    isPro = false,
}: CreatorDashboardClientProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [filters, setFilters] = useState<CampaignFilters>({});
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');

    // Filter campaigns based on search and filters
    const filteredCampaigns = useMemo(() => {
        // Guard campaigns
        if (!campaigns || !Array.isArray(campaigns)) {
            return [];
        }

        let filtered = campaigns;

        // Search filter
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            filtered = filtered.filter(campaign =>
                campaign.title.toLowerCase().includes(query) ||
                campaign.description.toLowerCase().includes(query) ||
                campaign.campaignCode.toLowerCase().includes(query)
            );
        }

        // Status filter
        if (filters.status) {
            filtered = filtered.filter(campaign => campaign.status === filters.status);
        }

        // Date range filter
        if (filters.dateRange) {
            const now = new Date();
            const filterDate = new Date();

            switch (filters.dateRange) {
                case 'today':
                    filterDate.setHours(0, 0, 0, 0);
                    break;
                case 'week':
                    filterDate.setDate(now.getDate() - 7);
                    break;
                case 'month':
                    filterDate.setDate(now.getDate() - 30);
                    break;
                case 'quarter':
                    filterDate.setMonth(now.getMonth() - 3);
                    break;
                case 'year':
                    filterDate.setFullYear(now.getFullYear() - 1);
                    break;
            }

            filtered = filtered.filter(campaign =>
                new Date(campaign.createdAt) >= filterDate
            );
        }

        // Amount range filter
        if (filters.amountRange) {
            filtered = filtered.filter(campaign => {
                const amount = campaign.currentAmount;
                switch (filters.amountRange) {
                    case '0-1000000':
                        return amount < 1000000;
                    case '1000000-10000000':
                        return amount >= 1000000 && amount < 10000000;
                    case '10000000-100000000':
                        return amount >= 10000000 && amount < 100000000;
                    case '100000000-1000000000':
                        return amount >= 100000000 && amount < 1000000000;
                    case '1000000000+':
                        return amount >= 1000000000;
                    default:
                        return true;
                }
            });
        }

        return filtered;
    }, [campaigns, searchQuery, filters]);

    return (
        <div className="min-h-screen bg-slate-50/50 pt-32 pb-24 px-6">
            <div className="max-w-7xl mx-auto space-y-8">

                {/* Header Section */}
                <div className="flex flex-col md:flex-row justify-between items-end gap-8 animate-fade-in-up">
                    <div className="space-y-4">
                        <div className="inline-flex items-center gap-2 px-3 py-1 bg-pgreen/10 text-pgreen rounded-full text-[0.625rem] font-black uppercase tracking-widest border border-pgreen/20">
                            <Zap size={12} fill="currentColor" /> {isPro ? "Creator Pro mode" : "Creator mode"}
                        </div>
                        <h1 className="text-5xl md:text-6xl font-black text-gray-900 tracking-tighter leading-none">My campaigns</h1>
                        <p className="text-lg text-gray-400 font-medium">Campaigns, orders and payouts for your projects.</p>
                    </div>

                    <div className="flex w-full flex-col gap-3 md:items-end">
                    <Link href="/campaigns/create" className="inline-flex h-14 items-center gap-3 rounded-2xl px-8 gradient-green text-white font-black shadow-xl transition hover:brightness-105 active:scale-95">
                        <Plus size={22} />
                        Start a new campaign
                    </Link>
                    <div className="flex flex-wrap gap-2 md:justify-end">
                      <Link href="/dashboard/creator/orders" className="rounded-full border border-blue-200 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-50">
                        Orders &amp; shipping
                      </Link>
                      <Link href="/dashboard/creator/payout" className="rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50">
                        Wallet &amp; payouts
                      </Link>
                      <Link href="/dashboard/creator/channels" className="rounded-full border border-pgreen/30 bg-white px-3 py-1.5 text-xs font-bold text-pgreen hover:bg-pgreen/10">
                        Multi-channel sales
                      </Link>
                      <Link href="/dashboard/creator/thue" className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 hover:border-pgreen hover:text-pgreen">
                        Tax ledger
                      </Link>
                      <Link href="/dashboard/creator/hoi-vien" className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 hover:border-pgreen hover:text-pgreen">
                        Member
                      </Link>
                      <Link href="/dashboard/bang-cap" className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 hover:border-pgreen hover:text-pgreen">
                        Credential
                      </Link>
                    </div>
                    </div>
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="bg-white p-10 rounded-6xl border border-gray-100 shadow-soft flex items-center gap-6 group hover:translate-y-[-4px] transition-all">
                        <div className="w-16 h-16 bg-blue-50 rounded-4xl flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors duration-500">
                            <Target size={32} />
                        </div>
                        <div>
                            <div className="text-[0.625rem] font-black text-gray-400 uppercase tracking-widest mb-1">Total raised</div>
                            <div className="text-2xl font-black text-gray-900">{formatVND(totalRaised)}</div>
                        </div>
                    </div>

                    <div className="bg-white p-10 rounded-6xl border border-gray-100 shadow-soft flex items-center gap-6 group hover:translate-y-[-4px] transition-all">
                        <div className="w-16 h-16 bg-emerald-50 rounded-4xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors duration-500">
                            <Users size={32} />
                        </div>
                        <div>
                            <div className="text-[0.625rem] font-black text-gray-400 uppercase tracking-widest mb-1">Supporter</div>
                            <div className="text-2xl font-black text-gray-900">{totalBackers} Backers</div>
                        </div>
                    </div>

                    <div className="bg-white p-10 rounded-6xl border border-gray-100 shadow-soft flex items-center gap-6 group hover:translate-y-[-4px] transition-all">
                        <div className="w-16 h-16 bg-orange-50 rounded-4xl flex items-center justify-center text-orange-600 group-hover:bg-orange-600 group-hover:text-white transition-colors duration-500">
                            <Activity size={32} />
                        </div>
                        <div>
                            <div className="text-[0.625rem] font-black text-gray-400 uppercase tracking-widest mb-1">Live campaigns</div>
                            <div className="text-2xl font-black text-gray-900">{(campaigns || []).filter(c => c.status === "ACTIVE").length} / {(campaigns || []).length}</div>
                        </div>
                    </div>
                </div>

                <BrokenLinksPanel isPro={isPro} />

                {/* Search and Filters */}
                <CampaignSearch
                    onSearch={setSearchQuery}
                    onFilter={setFilters}
                    totalCount={filteredCampaigns.length}
                />

                {/* View Mode Toggle & Campaign List */}
                <div className="space-y-6">
                    {/* View Mode Toggle */}
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <h2 className="text-sm font-black text-gray-400 uppercase tracking-widest">
                            Campaign list ({filteredCampaigns.length})
                        </h2>

                        <div className="flex w-full items-center gap-1 rounded-xl border border-gray-200 bg-white p-1 sm:w-auto">
                            <button
                                onClick={() => setViewMode('list')}
                                className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors sm:flex-none sm:px-4 ${viewMode === 'list'
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                <List size={16} />
                                List
                            </button>
                            <button
                                onClick={() => setViewMode('grid')}
                                className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors sm:flex-none sm:px-4 ${viewMode === 'grid'
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                <Grid size={16} />
                                Grid
                            </button>
                        </div>
                    </div>

                    {/* Campaign Display */}
                    {filteredCampaigns.length > 0 ? (
                        viewMode === 'list' ? (
                            <CampaignListView campaigns={filteredCampaigns} projects={projects} />
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                                {filteredCampaigns.map((campaign) => (
                                    <CreatorCampaignCard
                                        key={campaign.id}
                                        campaign={campaign}
                                    />
                                ))}
                            </div>
                        )
                    ) : (
                        <div className="py-32 text-center glass-morphism rounded-6xl">
                            <Rocket className="mx-auto text-gray-200 mb-6" size={64} />
                            <h3 className="text-2xl font-black text-gray-900 mb-2">
                                {(campaigns || []).length === 0
                                    ? "The world is waiting for your idea"
                                    : "No matching campaigns"
                                }
                            </h3>
                            <p className="text-gray-400 font-medium max-w-sm mx-auto">
                                {(campaigns || []).length === 0
                                    ? "No campaigns yet. Create one and submit it for review."
                                    : "Try changing the search keywords or filters to find the campaign you need."
                                }
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}