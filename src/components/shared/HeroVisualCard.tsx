"use client";

import { useEffect, useState, type PointerEvent } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { HeartHandshake } from "lucide-react";
import { LAC_HONG_CRANE_PATH, type HeroMark, type HeroMode, type HeroSlide } from "@/lib/brand-shared";

const LeafIcon = dynamic(() => import("./LeafIcon"), {
    ssr: false,
    loading: () => <div className="h-28 w-28 animate-pulse rounded-full bg-white/40" />,
});

export function HeroVisualCard({
    mode,
    heroMark = "leaf",
    intervalSec,
    slides,
    seedTitle,
    seedSub,
    helpingLabel,
    recentSupport,
    recentAmount,
}: {
    mode: HeroMode;
    heroMark?: HeroMark;
    intervalSec: number;
    slides: HeroSlide[];
    seedTitle: string;
    seedSub: string;
    helpingLabel: string;
    recentSupport: string;
    recentAmount: string;
}) {
    const showPhotos = mode !== "current" && slides.length > 0;
    const [index, setIndex] = useState(0);
    const [paused, setPaused] = useState(false);
    const [reduceMotion, setReduceMotion] = useState(false);
    const slideKey = slides.map((slide) => slide.url).join("|");

    useEffect(() => {
        setIndex(0);
    }, [slideKey, mode]);

    useEffect(() => {
        const media = window.matchMedia("(prefers-reduced-motion: reduce)");
        const apply = () => setReduceMotion(media.matches);
        apply();
        media.addEventListener("change", apply);
        return () => media.removeEventListener("change", apply);
    }, []);

    useEffect(() => {
        if (!showPhotos || mode !== "rotate" || slides.length < 2 || paused || reduceMotion) return;
        const timer = window.setInterval(() => {
            if (document.hidden) return;
            setIndex((current) => (current + 1) % slides.length);
        }, intervalSec * 1000);
        return () => window.clearInterval(timer);
    }, [showPhotos, mode, slides.length, intervalSec, paused, reduceMotion]);

    const active = slides[Math.min(index, Math.max(slides.length - 1, 0))];

    const scrub = (event: PointerEvent<HTMLDivElement>) => {
        if (mode !== "pointer" || slides.length < 2) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (rect.width <= 0) return;
        const ratio = (event.clientX - rect.left) / rect.width;
        const next = Math.min(slides.length - 1, Math.max(0, Math.floor(ratio * slides.length)));
        setIndex(next);
    };

    return (
        <>
            <div
                className="relative z-10 h-full overflow-hidden rounded-3xl border border-white/70 shadow-2xl"
                onPointerMove={scrub}
                onPointerDown={scrub}
                onPointerEnter={() => setPaused(true)}
                onPointerLeave={() => setPaused(false)}
            >
                {showPhotos ? (
                    <>
                        {slides.map((slide, slideIndex) => (
                            <img
                                key={slide.url}
                                src={slide.url}
                                alt={slide.title || "Illustration"}
                                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
                                    slideIndex === index ? "opacity-100" : "opacity-0"
                                }`}
                            />
                        ))}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-black/10" />
                        <div className="relative z-10 flex h-full flex-col items-center justify-end px-5 pb-4 text-center text-white">
                            {active?.href ? (
                                <Link href={active.href} className="font-display text-xl font-bold leading-tight hover:underline">
                                    {active.title || seedTitle}
                                </Link>
                            ) : (
                                <h3 className="font-display text-xl font-bold leading-tight">
                                    {active?.title || seedTitle}
                                </h3>
                            )}
                            <div className="mt-3 rounded-full border border-white/30 bg-white/15 px-4 py-1.5 text-xs font-semibold">
                                ✨ {helpingLabel}
                            </div>
                            {slides.length > 1 && (
                                <div className="mt-3 flex items-center gap-1.5">
                                    {slides.map((slide, slideIndex) => (
                                        <button
                                            key={`${slide.url}-${slideIndex}`}
                                            type="button"
                                            aria-label={slide.title || `Photo ${slideIndex + 1}`}
                                            aria-current={slideIndex === index}
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                setIndex(slideIndex);
                                            }}
                                            className={`h-1.5 rounded-full transition-all ${
                                                slideIndex === index ? "w-4 bg-white" : "w-1.5 bg-white/50"
                                            }`}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>
                    </>
                ) : heroMark === "crane" ? (
                    <>
                        <div className="absolute inset-0 hero-glass backdrop-blur-xl" />
                        <div className="absolute inset-0 bg-gradient-to-br from-[#345AA4]/10 via-white to-[#E1B442]/25" />
                        <div className="relative z-10 flex h-full flex-col items-center justify-center px-6">
                            <div className="crane-glide mb-2">
                                <img
                                    src={LAC_HONG_CRANE_PATH}
                                    alt=""
                                    className="h-28 w-auto drop-shadow-md lg:h-32"
                                />
                            </div>
                            <h3 className="text-center font-display text-2xl font-bold text-[#345AA4]">{seedTitle}</h3>
                            <p className="mt-1 text-center text-sm font-light text-gray-500">{seedSub}</p>
                            <div className="mt-4 rounded-full border border-[#345AA4]/20 bg-[#345AA4]/5 px-5 py-2 text-xs font-semibold text-[#345AA4] backdrop-blur-sm">
                                ✨ {helpingLabel}
                            </div>
                        </div>
                    </>
                ) : (
                    <>
                        <div className="absolute inset-0 hero-glass backdrop-blur-xl" />
                        <div className="absolute inset-0 bg-gradient-to-br from-pgreen/5 via-transparent to-tblue/5" />
                        <div className="relative z-10 flex h-full flex-col items-center justify-center px-6">
                            <div className="leaf-float mb-3">
                                <LeafIcon className="h-28 w-28 lg:h-32 lg:w-32" />
                            </div>
                            <h3 className="text-center font-display text-2xl font-bold text-pgreen">{seedTitle}</h3>
                            <p className="mt-1 text-center text-sm font-light text-gray-500">{seedSub}</p>
                            <div className="mt-4 rounded-full border border-pgreen/20 bg-pgreen/5 px-5 py-2 text-xs font-semibold text-pgreen backdrop-blur-sm">
                                ✨ {helpingLabel}
                            </div>
                        </div>
                    </>
                )}
            </div>

            <div className="absolute -right-2 -top-3 z-20 rounded-2xl border border-white/80 bg-white/70 px-4 py-3 shadow-2xl backdrop-blur-md lg:-right-4">
                <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full gradient-green shadow-lg">
                        <HeartHandshake className="h-5 w-5 text-white" />
                    </div>
                    <div>
                        <div className="text-xs font-semibold text-gray-500">{recentSupport}</div>
                        <div className="font-display text-base font-bold text-pgreen">{recentAmount}</div>
                    </div>
                </div>
            </div>
        </>
    );
}
