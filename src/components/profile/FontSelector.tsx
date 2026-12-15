'use client';

import { getFontDefinition, type ProfileFontId, PROFILE_FONTS } from '@/lib/fonts/registry';
import {
    POPULAR_GOOGLE_FONTS,
    extractGoogleFontName,
    loadGoogleFontInBrowser,
    isGoogleFontId,
    getGoogleFontFamilyCss,
} from '@/lib/fonts/google-fonts';
import { useEffect, useState } from 'react';
import { Plus, Sparkles, Check } from 'lucide-react';

export interface FontSelectorProps {
    currentFontId: ProfileFontId;
    currentHeadingFontId?: ProfileFontId;
    onSelect?: (fontId: ProfileFontId) => void;
    onSelectBodyFont?: (fontId: ProfileFontId) => void;
    onSelectHeadingFont?: (fontId: ProfileFontId) => void;
    disabled?: boolean;
}

export function FontSelector({
    currentFontId,
    currentHeadingFontId,
    onSelect,
    onSelectBodyFont,
    onSelectHeadingFont,
    disabled,
}: FontSelectorProps) {
    const hasHeadingSupport = Boolean(onSelectHeadingFont || currentHeadingFontId);
    const [activeTarget, setActiveTarget] = useState<'heading' | 'body'>(hasHeadingSupport ? 'heading' : 'body');

    const [headingFontId, setHeadingFontId] = useState<ProfileFontId>(
        currentHeadingFontId || currentFontId
    );
    const [bodyFontId, setBodyFontId] = useState<ProfileFontId>(currentFontId);

    const [customFontInput, setCustomFontInput] = useState('');
    const [showCustomInput, setShowCustomInput] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');

    useEffect(() => {
        if (currentHeadingFontId) {
            setHeadingFontId(currentHeadingFontId);
        }
    }, [currentHeadingFontId]);

    useEffect(() => {
        setBodyFontId(currentFontId);
    }, [currentFontId]);

    // Preload custom google fonts if active
    useEffect(() => {
        if (isGoogleFontId(headingFontId)) {
            loadGoogleFontInBrowser(headingFontId);
        }
        if (isGoogleFontId(bodyFontId)) {
            loadGoogleFontInBrowser(bodyFontId);
        }
    }, [headingFontId, bodyFontId]);

    const activeFontId = activeTarget === 'heading' ? headingFontId : bodyFontId;

    const handleSelect = (fontId: ProfileFontId) => {
        if (isGoogleFontId(fontId)) {
            loadGoogleFontInBrowser(fontId);
        }

        if (activeTarget === 'heading') {
            setHeadingFontId(fontId);
            if (onSelectHeadingFont) {
                onSelectHeadingFont(fontId);
            } else if (onSelect) {
                onSelect(fontId);
            }
        } else {
            setBodyFontId(fontId);
            if (onSelectBodyFont) {
                onSelectBodyFont(fontId);
            }
            if (onSelect) {
                onSelect(fontId);
            }
        }
    };

    const handleApplyCustomFont = (nameToApply?: string) => {
        const raw = nameToApply || customFontInput;
        const clean = extractGoogleFontName(raw);
        if (!clean) {
            setErrorMessage('Tên font không hợp lệ hoặc chứa ký tự đặc biệt.');
            return;
        }
        setErrorMessage('');
        loadGoogleFontInBrowser(clean);
        const googleId = `google:${clean}` as ProfileFontId;
        handleSelect(googleId);
        setCustomFontInput('');
    };

    const handleSyncBoth = () => {
        if (onSelectHeadingFont) onSelectHeadingFont(activeFontId);
        if (onSelectBodyFont) onSelectBodyFont(activeFontId);
        if (onSelect) onSelect(activeFontId);
        setHeadingFontId(activeFontId);
        setBodyFontId(activeFontId);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, fontId: ProfileFontId) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            handleSelect(fontId);
        }
    };

    const currentActiveFont = getFontDefinition(activeFontId);
    const currentHeadingFont = getFontDefinition(headingFontId);
    const currentBodyFont = getFontDefinition(bodyFontId);
    const isCustomActive = isGoogleFontId(activeFontId);
    const customActiveName = isCustomActive ? activeFontId.replace(/^google:/, '').trim() : null;

    return (
        <div className="space-y-4" role="region" aria-label="Font selection">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-gray-900">Chọn font</h3>
                {hasHeadingSupport && (
                    <button
                        type="button"
                        onClick={handleSyncBoth}
                        disabled={disabled}
                        className="text-xs font-semibold text-teal-700 hover:text-teal-900 hover:underline"
                    >
                        Áp dụng font này cho cả Tiêu đề & Nội dung
                    </button>
                )}
            </div>

            {hasHeadingSupport && (
                <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2 rounded-2xl bg-gray-100 p-1.5" role="tablist" aria-label="Kiểu font">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeTarget === 'heading'}
                            onClick={() => setActiveTarget('heading')}
                            className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 rounded-xl py-2 px-3 text-xs font-bold transition-all ${
                                activeTarget === 'heading'
                                    ? 'bg-white text-gray-900 shadow-sm'
                                    : 'text-gray-500 hover:text-gray-900'
                            }`}
                        >
                            <span>🔤 Phông Tiêu đề</span>
                            <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[0.6875rem] font-semibold text-teal-700 border border-teal-200">
                                {currentHeadingFont.label}
                            </span>
                        </button>

                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeTarget === 'body'}
                            onClick={() => setActiveTarget('body')}
                            className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 rounded-xl py-2 px-3 text-xs font-bold transition-all ${
                                activeTarget === 'body'
                                    ? 'bg-white text-gray-900 shadow-sm'
                                    : 'text-gray-500 hover:text-gray-900'
                            }`}
                        >
                            <span>📝 Phông Nội dung</span>
                            <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[0.6875rem] font-semibold text-teal-700 border border-teal-200">
                                {currentBodyFont.label}
                            </span>
                        </button>
                    </div>

                    <p className="text-xs text-gray-500">
                        {activeTarget === 'heading'
                            ? '👉 Đang chọn cho Tiêu đề (tên hiển thị, tiêu đề thẻ và các mục).'
                            : '👉 Đang chọn cho Nội dung (giới thiệu creator, mô tả chi tiết và văn bản).'}
                    </p>
                </div>
            )}

            {/* Custom Google Font Entry Box */}
            <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Sparkles size={16} className="text-teal-600" />
                        <span className="text-sm font-bold text-teal-900">
                            Thêm font từ Google Fonts
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowCustomInput(!showCustomInput)}
                        className="text-xs font-bold text-teal-700 hover:text-teal-900 hover:underline inline-flex items-center gap-1"
                    >
                        <Plus size={14} />
                        {showCustomInput ? 'Thu gọn' : 'Nhập font tuỳ chỉnh'}
                    </button>
                </div>

                {showCustomInput && (
                    <div className="space-y-3 pt-2">
                        <div className="text-xs text-gray-600">
                            Nhập bất kỳ font nào từ <a href="https://fonts.google.com" target="_blank" rel="noreferrer" className="text-teal-700 underline font-semibold">Google Fonts</a> (hơn 1.500 font miễn phí):
                        </div>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={customFontInput}
                                onChange={(e) => {
                                    setCustomFontInput(e.target.value);
                                    if (errorMessage) setErrorMessage('');
                                }}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                                        e.preventDefault();
                                        handleApplyCustomFont();
                                    }
                                }}
                                placeholder="VD: Dancing Script, Oswald, Comfortaa, Merriweather..."
                                className="flex-1 rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 placeholder-gray-400 focus:border-teal-600 focus:outline-none focus:ring-1 focus:ring-teal-600"
                            />
                            <button
                                type="button"
                                onClick={() => handleApplyCustomFont()}
                                className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white shadow hover:bg-teal-700 transition"
                            >
                                Áp dụng
                            </button>
                        </div>

                        {errorMessage && (
                            <p className="text-xs font-medium text-red-600">{errorMessage}</p>
                        )}
                    </div>
                )}

                {/* Popular suggestions list */}
                <div className="space-y-1.5 pt-1">
                    <div className="text-[0.6875rem] font-semibold uppercase tracking-wider text-teal-800">
                        Phổ biến cho trang cá nhân:
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {POPULAR_GOOGLE_FONTS.slice(0, 10).map((f) => (
                            <button
                                key={f.name}
                                type="button"
                                onClick={() => handleApplyCustomFont(f.name)}
                                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                                    customActiveName === f.name
                                        ? 'border-teal-600 bg-teal-600 text-white font-bold'
                                        : 'border-teal-200 bg-white text-teal-800 hover:border-teal-400 hover:bg-teal-100/50'
                                }`}
                            >
                                {f.name}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Highlight card if custom Google Font is active */}
            {isCustomActive && customActiveName && (
                <div
                    className="p-4 rounded-xl border-2 border-teal-600 bg-teal-50 text-left shadow-sm"
                    style={{ fontFamily: getGoogleFontFamilyCss(customActiveName) }}
                >
                    <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-base text-teal-900">{customActiveName}</span>
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-teal-600 text-white font-bold flex items-center gap-1">
                            <Check size={12} /> Đang chọn
                        </span>
                    </div>
                    <p className="text-base leading-relaxed text-gray-800">
                        {customActiveName} — Font Google tuỳ chỉnh cho {activeTarget === 'heading' ? 'Tiêu đề' : 'Nội dung'}.
                    </p>
                </div>
            )}

            {/* Standard pre-packaged fonts */}
            <div className="grid gap-3 md:grid-cols-2">
                {PROFILE_FONTS.map((fontId) => {
                    const font = getFontDefinition(fontId);
                    const isSelected = activeFontId === fontId;

                    return (
                        <button
                            key={fontId}
                            type="button"
                            disabled={disabled}
                            onClick={() => handleSelect(fontId)}
                            onKeyDown={(event) => handleKeyDown(event, fontId)}
                            className={`
                p-4 rounded-lg border-2 text-left transition-all
                ${isSelected ? 'border-teal-600 bg-teal-50' : 'border-gray-200 hover:border-gray-300'}
                ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
              `}
                            aria-pressed={isSelected}
                            aria-label={`Chọn font ${font.label}`}
                        >
                            <div className="flex items-center justify-between mb-2">
                                <span className="font-semibold text-sm">{font.label}</span>
                                <span className="text-xs px-2 py-1 rounded bg-gray-100 text-gray-600">
                                    {font.category}
                                </span>
                            </div>

                            <p
                                className="text-base leading-relaxed"
                                style={{
                                    fontFamily: `${font.cssFamily}, ${font.fallback}`,
                                    minHeight: '48px',
                                }}
                            >
                                {font.previewText}
                            </p>
                        </button>
                    );
                })}
            </div>

            <div className="text-sm text-gray-600" role="status" aria-live="polite">
                Font đang chọn: <strong>{currentActiveFont.label}</strong>
                {hasHeadingSupport && (
                    <span className="ml-2 text-xs text-gray-500">
                        (Tiêu đề: <strong>{currentHeadingFont.label}</strong> · Nội dung: <strong>{currentBodyFont.label}</strong>)
                    </span>
                )}
            </div>
        </div>
    );
}
