import LeafIcon from "@/components/shared/LeafIcon";
import { LAC_HONG_CRANE_PATH, LAC_HONG_LOGO_PATH } from "@/lib/brand-shared";

function LhuLockup({ size }: { size: "nav" | "footer" }) {
    const plate = size === "footer" ? "rounded-xl bg-white px-2.5 py-1.5" : "";
    const crane = size === "nav" ? "h-9 w-auto sm:h-11" : "h-10 w-auto";
    const name = size === "nav" ? "text-[0.8125rem] tracking-[0.04em] sm:text-sm" : "text-[0.6875rem] tracking-[0.03em]";
    const tag = size === "nav" ? "text-[0.5625rem]" : "text-[0.5rem]";
    return (
        <span className={`inline-flex items-center gap-2 ${plate}`}>
            <img src={LAC_HONG_CRANE_PATH} alt="" className={`${crane} object-contain`} />
            <span className={`${size === "nav" ? "hidden sm:flex" : "flex"} min-w-0 flex-col leading-none`}>
                <span
                    className={`font-extrabold uppercase text-[#345AA4] ${name}`}
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                >
                    Lac Hong University
                </span>
                <span
                    className={`mt-1 italic text-[#921C42] ${tag}`}
                    style={{ fontFamily: "var(--font-lora), Lora, Georgia, serif" }}
                >
                    Powered by Arizona State University®
                </span>
            </span>
        </span>
    );
}

export function SiteLogo({
    url,
    size = "nav",
    hideWordmark = false,
}: {
    url?: string | null;
    size?: "nav" | "footer";
    hideWordmark?: boolean;
}) {
    if (url === LAC_HONG_LOGO_PATH) {
        return <LhuLockup size={size} />;
    }

    if (url) {
        return (
            <img
                src={url}
                alt="Logo"
                className={
                    size === "nav"
                        ? hideWordmark
                            ? "h-11 sm:h-13 md:h-14 lg:h-15 w-auto max-w-[16rem] sm:max-w-[20rem] md:max-w-[24rem] object-contain transition-all"
                            : "h-9 sm:h-10 w-auto max-w-[10rem] sm:max-w-[13rem] object-contain transition-all"
                        : hideWordmark
                            ? "h-9 sm:h-11 w-auto max-w-[13rem] sm:max-w-[16rem] object-contain"
                            : "h-8 w-auto max-w-[8.5rem] object-contain"
                }
            />
        );
    }

    const box = size === "nav" ? "h-10 w-10 rounded-xl" : "h-8 w-8 rounded-lg ring-1 ring-white/20";
    const icon = size === "nav" ? "h-6 w-6" : "h-5 w-5";
    return (
        <span className={`${box} gradient-green inline-flex items-center justify-center`}>
            <LeafIcon className={icon} />
        </span>
    );
}
