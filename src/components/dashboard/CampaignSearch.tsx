'use client';

import { useState, useEffect } from 'react';
import { Search, Filter, X, Calendar, Target, Users } from 'lucide-react';
import { useI18n } from '@/i18n';

interface CampaignSearchProps {
    onSearch: (query: string) => void;
    onFilter: (filters: CampaignFilters) => void;
    totalCount: number;
}

export interface CampaignFilters {
    status?: string;
    dateRange?: string;
    amountRange?: string;
}

export default function CampaignSearch({ onSearch, onFilter, totalCount }: CampaignSearchProps) {
    const { locale } = useI18n();
    const [searchQuery, setSearchQuery] = useState('');
    const [showFilters, setShowFilters] = useState(false);
    const [filters, setFilters] = useState<CampaignFilters>({});

    useEffect(() => {
        const debounceTimer = setTimeout(() => {
            onSearch(searchQuery);
        }, 300);

        return () => clearTimeout(debounceTimer);
    }, [searchQuery, onSearch]);

    const handleFilterChange = (key: keyof CampaignFilters, value: string) => {
        const newFilters = { ...filters, [key]: value || undefined };
        setFilters(newFilters);
        onFilter(newFilters);
    };

    const clearFilters = () => {
        setFilters({});
        onFilter({});
    };

    const hasActiveFilters = Object.values(filters).some(value => value);

    return (
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            {/* Search Bar */}
            <div className="flex items-center gap-4 mb-4">
                <div className="flex-1 relative">
                    <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                    <input
                        type="text"
                        placeholder="Search campaigns by name or campaign code..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                    />
                    {searchQuery && (
                        <button
                            onClick={() => setSearchQuery('')}
                            className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                        >
                            <X size={16} />
                        </button>
                    )}
                </div>

                <button
                    onClick={() => setShowFilters(!showFilters)}
                    className={`flex items-center gap-2 px-4 py-3 rounded-xl border transition-colors ${showFilters || hasActiveFilters
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                        }`}
                >
                    <Filter size={16} />
                    Filters
                    {hasActiveFilters && (
                        <span className="bg-emerald-600 text-white text-xs px-2 py-0.5 rounded-full">
                            {Object.values(filters).filter(Boolean).length}
                        </span>
                    )}
                </button>
            </div>

            {/* Filters Panel */}
            {showFilters && (
                <div className="border-t border-gray-100 pt-4 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* Status Filter */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Status
                            </label>
                            <select
                                value={filters.status || ''}
                                onChange={(e) => handleFilterChange('status', e.target.value)}
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            >
                                <option value="">All statuses</option>
                                <option value="DRAFT">Draft</option>
                                <option value="ACTIVE">Live</option>
                                <option value="COMPLETED">Complete</option>
                                <option value="CANCELLED">Canceled</option>
                            </select>
                        </div>

                        {/* Date Range Filter */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Created at
                            </label>
                            <select
                                value={filters.dateRange || ''}
                                onChange={(e) => handleFilterChange('dateRange', e.target.value)}
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            >
                                <option value="">All time</option>
                                <option value="today">Today</option>
                                <option value="week">Past 7 days</option>
                                <option value="month">Past 30 days</option>
                                <option value="quarter">Past 3 months</option>
                                <option value="year">This year</option>
                            </select>
                        </div>

                        {/* Amount Range Filter */}
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Amount raised
                            </label>
                            <select
                                value={filters.amountRange || ''}
                                onChange={(e) => handleFilterChange('amountRange', e.target.value)}
                                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            >
                                <option value="">All levels</option>
                                <option value="0-1000000">{locale === 'vi' ? 'Dưới 1 triệu' : 'Under 1 million'}</option>
                                <option value="1000000-10000000">{locale === 'vi' ? '1–10 triệu' : '1–10 million'}</option>
                                <option value="10000000-100000000">{locale === 'vi' ? '10–100 triệu' : '10–100 million'}</option>
                                <option value="100000000-1000000000">{locale === 'vi' ? '100 triệu–1 tỷ' : '100 million–1 billion'}</option>
                                <option value="1000000000+">{locale === 'vi' ? 'Trên 1 tỷ' : 'Over 1 billion'}</option>
                            </select>
                        </div>
                    </div>

                    {/* Clear Filters */}
                    {hasActiveFilters && (
                        <div className="flex justify-end">
                            <button
                                onClick={clearFilters}
                                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-600 hover:text-gray-800 transition-colors"
                            >
                                <X size={14} />
                                Clear filters
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* Results Count */}
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
                <div className="text-sm text-gray-600">
                    Showing <span className="font-semibold">{totalCount}</span> campaigns
                    {searchQuery && (
                        <span> cho "<span className="font-semibold">{searchQuery}</span>"</span>
                    )}
                </div>

                {(searchQuery || hasActiveFilters) && (
                    <button
                        onClick={() => {
                            setSearchQuery('');
                            clearFilters();
                        }}
                        className="text-sm text-emerald-600 hover:text-emerald-700 font-medium"
                    >
                        Clear all
                    </button>
                )}
            </div>
        </div>
    );
}