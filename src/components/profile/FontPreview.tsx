'use client';

import { getFontDefinition, type ProfileFontId } from '@/lib/fonts/registry';

interface FontPreviewProps {
    fontId: ProfileFontId;
    fontHeadingId?: ProfileFontId;
    userName: string;
    userBio: string;
    projectTitle: string;
}

export function FontPreview({ fontId, fontHeadingId, userName, userBio, projectTitle }: FontPreviewProps) {
    const font = getFontDefinition(fontId);
    const headingFont = getFontDefinition(fontHeadingId || fontId);

    const containerStyle = {
        fontFamily: `${font.cssFamily}, ${font.fallback}`,
    };

    const headingStyle = fontHeadingId ? {
        fontFamily: `${headingFont.cssFamily}, ${headingFont.fallback}`,
    } : undefined;

    return (
        <div
            className="space-y-6 p-6 rounded-lg border-2 border-dashed border-gray-300 bg-white"
            style={containerStyle}
            role="region"
            aria-label="Xem trước font"
        >
            <div>
                <h2 className="text-3xl font-bold mb-2" style={headingStyle}>{userName}</h2>
                <p className="text-base text-gray-700 leading-relaxed">{userBio}</p>
            </div>

            <div>
                <h3 className="text-xl font-semibold mb-2" style={headingStyle}>Dự án nổi bật</h3>
                <p className="text-lg">{projectTitle}</p>
            </div>

            <div className="text-sm text-gray-500 border-t pt-4">
                Preview với font: <strong>{font.label}</strong>
                {fontHeadingId && fontHeadingId !== fontId && (
                    <span> (Nội dung) · Tiêu đề: <strong>{headingFont.label}</strong></span>
                )}
            </div>
        </div>
    );
}
