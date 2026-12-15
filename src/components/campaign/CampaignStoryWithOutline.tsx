'use client';

import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { ListFilter, ChevronDown, AlignLeft } from 'lucide-react';
import RichTextRenderer from '@/components/shared/RichTextRenderer';
import { ProductBoxRenderer } from '@/components/shared/ProductBoxRenderer';

interface StoryHeading {
    id: string;
    text: string;
    level: number;
}

interface CampaignStoryWithOutlineProps {
    content: unknown;
}

function slugify(text: string): string {
    return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Strip Vietnamese diacritics
        .replace(/[đĐ]/g, 'd')
        .replace(/[^a-z0-9\s-]/g, '') // Keep letters and digits
        .trim()
        .replace(/\s+/g, '-')
        .slice(0, 50);
}

export default function CampaignStoryWithOutline({ content }: CampaignStoryWithOutlineProps) {
    const [headings, setHeadings] = useState<StoryHeading[]>([]);
    const [activeId, setActiveId] = useState<string>('');
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const contentRef = useRef<HTMLDivElement>(null);
    const headingEls = useRef<Map<string, HTMLElement>>(new Map());

    // Stamp ids onto the heading elements after each paint so React does not drop them
    useLayoutEffect(() => {
        const container = contentRef.current;
        if (!container) return;

        const elements = Array.from(container.querySelectorAll<HTMLHeadingElement>('h1, h2, h3'));
        const usedIds = new Set<string>();
        const parsed: StoryHeading[] = [];
        const map = new Map<string, HTMLElement>();

        elements.forEach((el, index) => {
            const text = el.textContent?.trim() || '';
            if (!text) return;

            const baseSlug = slugify(text) || `muc-${index + 1}`;
            let uniqueId = el.id && !usedIds.has(el.id) ? el.id : baseSlug;
            let count = 1;
            while (usedIds.has(uniqueId)) {
                uniqueId = `${baseSlug}-${count++}`;
            }
            usedIds.add(uniqueId);
            el.id = uniqueId;
            el.classList.add('scroll-mt-40');
            parsed.push({ id: uniqueId, text, level: Number(el.tagName[1]) || 2 });
            map.set(uniqueId, el);
        });

        headingEls.current = map;
        setHeadings((prev) => {
            if (
                prev.length === parsed.length &&
                prev.every((item, i) => item.id === parsed[i].id && item.text === parsed[i].text && item.level === parsed[i].level)
            ) {
                return prev;
            }
            return parsed;
        });
        setActiveId((prev) => prev || parsed[0]?.id || '');
    });

    // Scrollspy: watch scroll position and highlight the matching item in the margin
    useEffect(() => {
        if (headings.length === 0) return;

        const handleScroll = () => {
            const scrollY = window.scrollY;
            const offset = 160; // offset for the sticky navbar and tabs

            let currentActive = headings[0].id;
            for (const item of headings) {
                const el = document.getElementById(item.id);
                if (el) {
                    const top = el.getBoundingClientRect().top + window.pageYOffset;
                    if (scrollY >= top - offset) {
                        currentActive = item.id;
                    }
                }
            }
            setActiveId(currentActive);
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        handleScroll();

        return () => window.removeEventListener('scroll', handleScroll);
    }, [headings]);

    const scrollToHeading = (id: string) => {
        setActiveId(id);
        setIsMobileMenuOpen(false);
        window.requestAnimationFrame(() => {
            const el = headingEls.current.get(id) ?? contentRef.current?.querySelector<HTMLElement>(`[id="${CSS.escape(id)}"]`);
            if (!el) return;
            const offset = 160;
            const top = el.getBoundingClientRect().top + window.scrollY - offset;
            window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        });
    };

    const hasOutline = headings.length >= 2;

    return (
        <div className="w-full">
            {/* Mobile table of contents (small screens, when the story has at least 2 headings) */}
            {hasOutline && (
                <div className="mb-6 md:hidden">
                    <div className="rounded-2xl border border-gray-200 bg-gray-50/80 p-3 shadow-xs">
                        <button
                            type="button"
                            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                            className="flex w-full items-center justify-between text-left text-xs font-bold text-dblue"
                        >
                            <span className="flex items-center gap-2">
                                <AlignLeft size={16} className="text-pgreen" />
                                <span>Contents ({headings.length} sections)</span>
                            </span>
                            <ChevronDown
                                size={16}
                                className={`text-gray-400 transition-transform duration-200 ${
                                    isMobileMenuOpen ? 'rotate-180' : ''
                                }`}
                            />
                        </button>

                        {isMobileMenuOpen && (
                            <div className="mt-3 space-y-1 border-t border-gray-200/60 pt-2 max-h-60 overflow-y-auto">
                                {headings.map((item) => {
                                    const isActive = activeId === item.id;
                                    return (
                                        <a
                                            key={item.id}
                                            href={`#${item.id}`}
                                            onMouseDown={(event) => event.preventDefault()}
                                            onClick={(event) => {
                                                event.preventDefault();
                                                scrollToHeading(item.id);
                                            }}
                                            className={`flex w-full items-center text-left py-2 px-2.5 rounded-xl text-xs transition-colors ${
                                                isActive
                                                    ? 'bg-pgreen/10 text-pgreen font-bold'
                                                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                                            } ${item.level === 3 ? 'pl-6' : ''}`}
                                        >
                                            <span className="truncate">{item.text}</span>
                                        </a>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            )}

            <div className={`w-full ${hasOutline ? 'flex flex-col md:flex-row gap-8 items-start' : ''}`}>
                {/* Desktop sticky table of contents (Kickstarter-style side rail) */}
                {hasOutline && (
                    <aside className="hidden md:block w-52 lg:w-56 shrink-0 sticky top-32 self-start">
                        <div className="rounded-2xl bg-white/50 backdrop-blur-xs p-1">
                            <div className="flex items-center gap-1.5 pb-2 text-[0.6875rem] font-bold uppercase tracking-wider text-gray-400">
                                <AlignLeft size={13} className="text-pgreen" />
                                <span>Story contents</span>
                            </div>

                            {/* Contents list with a vertical scrollspy track */}
                            <nav
                                aria-label="Article contents"
                                className="relative border-l border-gray-200 max-h-[calc(100vh-12rem)] overflow-y-auto no-scrollbar py-1 space-y-1"
                            >
                                {headings.map((item) => {
                                    const isActive = activeId === item.id;
                                    return (
                                        <a
                                            key={item.id}
                                            href={`#${item.id}`}
                                            onMouseDown={(event) => event.preventDefault()}
                                            onClick={(event) => {
                                                event.preventDefault();
                                                scrollToHeading(item.id);
                                            }}
                                            title={item.text}
                                            className={`group flex w-full items-start text-left text-xs transition-all duration-200 -ml-px border-l-2 py-1.5 pr-2 ${
                                                item.level === 3 ? 'pl-5' : 'pl-3'
                                            } ${
                                                isActive
                                                    ? 'border-pgreen font-bold text-pgreen bg-pgreen/5 rounded-r-lg'
                                                    : 'border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-300'
                                            }`}
                                        >
                                            <span className="line-clamp-2 leading-snug">
                                                {item.text}
                                            </span>
                                        </a>
                                    );
                                })}
                            </nav>
                        </div>
                    </aside>
                )}

                {/* Main Content Area */}
                <div ref={contentRef} className="flex-1 min-w-0">
                    <div className="prose max-w-none">
                        <RichTextRenderer content={content} />
                        <ProductBoxRenderer />
                    </div>
                </div>
            </div>
        </div>
    );
}

