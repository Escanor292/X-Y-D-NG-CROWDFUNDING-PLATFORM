'use client';

import { Users, HeartHandshake, Clock, TrendingUp } from 'lucide-react';
import CampaignGrowthProgress from './CampaignGrowthProgress';
import { useI18n } from '@/i18n';

interface CampaignStatsProps {
    totalBackers: number;
    totalFollowers: number;
    daysRemaining?: number;
    progressPercent: number;
    currentAmount: number;
    goalAmount: number;
    className?: string;
}

export default function CampaignStats({
    totalBackers,
    totalFollowers,
    daysRemaining,
    progressPercent,
    currentAmount,
    goalAmount,
    className = ""
}: CampaignStatsProps) {
    const { locale } = useI18n();

    const formatAmount = (amount: number) => {
        const value = Number(amount);
        if (!Number.isFinite(value)) return "0";
        if (value >= 1_000_000_000) {
            const n = (value / 1_000_000_000).toFixed(1);
            return locale === "vi" ? `${n} tỷ` : `${n} billion`;
        } else if (value >= 1_000_000) {
            const n = (value / 1_000_000).toFixed(1);
            return locale === "vi" ? `${n} triệu` : `${n} million`;
        } else {
            return value.toLocaleString(locale === "vi" ? "vi-VN" : "en-US");
        }
    };

    return (
        <div className={`space-y-6 ${className}`}>
            {/* Progress Bar */}
            <div className="space-y-3">
                <CampaignGrowthProgress
                    currentAmount={currentAmount}
                    goalAmount={goalAmount}
                    size="lg"
                    showTree={true}
                />
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 gap-4">
                {/* Backers */}
                <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                            <Users className="w-4 h-4 text-blue-600" />
                        </div>
                        <span className="text-sm font-medium text-blue-800">Supporter</span>
                    </div>
                    <div className="text-2xl font-bold text-blue-900">
                        {totalBackers.toLocaleString('vi-VN')}
                    </div>
                </div>

                {/* Followers */}
                <div className="bg-red-50 rounded-xl p-4 border border-red-100">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                            <HeartHandshake className="w-4 h-4 text-red-600 fill-red-600" />
                        </div>
                        <span className="text-sm font-medium text-red-800">Followers</span>
                    </div>
                    <div className="text-2xl font-bold text-red-900">
                        {totalFollowers.toLocaleString('vi-VN')}
                    </div>
                </div>

                {/* Days Remaining */}
                {daysRemaining !== undefined && (
                    <div className="bg-purple-50 rounded-xl p-4 border border-purple-100">
                        <div className="flex items-center gap-3 mb-2">
                            <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                                <Clock className="w-4 h-4 text-purple-600" />
                            </div>
                            <span className="text-sm font-medium text-purple-800">Days left</span>
                        </div>
                        <div className="text-2xl font-bold text-purple-900">
                            {daysRemaining > 0 ? daysRemaining : 'Expired'}
                        </div>
                    </div>
                )}

                {/* Progress */}
                <div className="bg-green-50 rounded-xl p-4 border border-green-100">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                            <TrendingUp className="w-4 h-4 text-green-600" />
                        </div>
                        <span className="text-sm font-medium text-green-800">Nearing the goal</span>
                    </div>
                    <div className="text-2xl font-bold text-green-900">
                        {Number.isFinite(Number(progressPercent)) ? Number(progressPercent).toFixed(1) : "0.0"}%
                    </div>
                </div>
            </div>
        </div>
    );
}