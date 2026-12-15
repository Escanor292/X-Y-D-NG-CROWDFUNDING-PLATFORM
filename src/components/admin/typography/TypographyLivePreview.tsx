"use client";

import { resolveFontVar, type TypographyConfig } from "@/lib/typography-shared";
import { extractGoogleFontName, loadGoogleFontInBrowser } from "@/lib/fonts/google-fonts";
import { useMemo, useEffect } from "react";
import { useBrandName } from "@/i18n";

type TypographyLivePreviewProps = {
    config: TypographyConfig;
};

export function TypographyLivePreview({ config }: TypographyLivePreviewProps) {
    const brandName = useBrandName();
    useEffect(() => {
        const headingName = extractGoogleFontName(config.headingFont);
        if (headingName) loadGoogleFontInBrowser(headingName);
        const bodyName = extractGoogleFontName(config.bodyFont);
        if (bodyName) loadGoogleFontInBrowser(bodyName);
    }, [config.headingFont, config.bodyFont]);

    // Build inline CSS variables for preview container (scoped, not global)
    const previewStyle = useMemo(() => {
        const displayVar = resolveFontVar(config.headingFont, "heading");
        const bodyVar = resolveFontVar(config.bodyFont, "body");

        return {
            "--preview-font-display": displayVar,
            "--preview-font-body": bodyVar,
            "--preview-font-scale": config.fontScale,
            "--preview-line-height": config.lineHeight,
            fontSize: `calc(${config.fontScale} * 1rem)`,
        } as React.CSSProperties;
    }, [config]);

    return (
        <div
            className="space-y-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800"
            style={previewStyle}
        >
            <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3 dark:border-gray-700">
                <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Early access
                </h3>
                <span className="rounded-full bg-pgreen/10 px-2 py-1 text-xs font-semibold text-pgreen">
                    Live Preview
                </span>
            </div>

            {/* h1 heading - use preview vars */}
            <h1
                className="text-3xl font-bold text-dblue dark:text-white sm:text-4xl"
                style={{ fontFamily: "var(--preview-font-display)" }}
            >
                Building a better future together
            </h1>

            {/* h2 heading */}
            <h2
                className="text-2xl font-bold text-pgreen"
                style={{ fontFamily: "var(--preview-font-display)" }}
            >
                Connect hearts, spread care
            </h2>

            {/* Body paragraph */}
            <p
                className="text-gray-700 dark:text-gray-300"
                style={{
                    fontFamily: "var(--preview-font-body)",
                    lineHeight: config.lineHeight
                }}
            >
                {brandName} is a community fundraising platform that connects generous people with meaningful
                projects and campaigns. We believe every small contribution can create a large
                change, and bring hope and opportunity to people in difficult circumstances.
            </p>

            {/* Reward card */}
            <div className="rounded-lg border border-pgreen/30 bg-pgreen/5 p-4">
                <div className="mb-2 flex items-baseline justify-between">
                    <h3
                        className="text-lg font-bold text-dblue dark:text-white"
                        style={{ fontFamily: "var(--preview-font-display)" }}
                    >
                        Basic support tier
                    </h3>
                    <span
                        className="text-xl font-black text-pgreen"
                        style={{ fontFamily: "var(--preview-font-display)" }}
                    >
                        100,000₫
                    </span>
                </div>
                <p
                    className="mb-3 text-sm text-gray-600 dark:text-gray-400"
                    style={{
                        fontFamily: "var(--preview-font-body)",
                        lineHeight: config.lineHeight
                    }}
                >
                    Receive a sincere thank-you and a digital certificate of recognition
                </p>
                <button
                    className="w-full rounded-lg bg-pgreen px-4 py-2 font-semibold text-white transition-colors hover:bg-pgreen/90"
                    style={{ fontFamily: "var(--preview-font-body)" }}
                >
                    Support now
                </button>
            </div>

            {/* Comment block */}
            <div className="rounded-lg bg-gray-50 p-4 dark:bg-gray-900">
                <p
                    className="text-sm italic text-gray-600 dark:text-gray-400"
                    style={{
                        fontFamily: "var(--preview-font-body)",
                        lineHeight: config.lineHeight
                    }}
                >
                    "Thank you for standing with this campaign. Your support is a huge
                    reason we can keep spreading care!"
                </p>
                <p
                    className="mt-2 text-xs font-semibold text-gray-500 dark:text-gray-500"
                    style={{ fontFamily: "var(--preview-font-body)" }}
                >
                    — Nguyễn Văn A, Fundraiser
                </p>
            </div>
        </div>
    );
}
