"use client";

import { useState, useCallback, useMemo, memo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import StructuredAddressForm from "@/components/address/StructuredAddressForm";
import { parseAddressLine } from "@/lib/vn-address";
import { formatVND } from "@/lib/utils";
import AmountInputWithSuggestions from "@/components/shared/AmountInputWithSuggestions";
import { useBrandName } from "@/i18n";

interface Reward {
    id: string;
    title: string;
    description?: string | null;
    minAmount: number;
    estimatedDelivery?: string | null;
    isPreorder?: boolean;
    onlineDepositPercent?: number;
    codDepositPercent?: number;
    availability?: "AVAILABLE" | "DEVELOPMENT";
    fulfillmentType?: "PHYSICAL" | "EMAIL" | "DOWNLOAD" | "LICENSE_KEY" | "DIGITAL_COMIC";
    maxQuantity?: number | null;
}

interface CheckoutRestorePayload {
    amount?: number;
    platformTipPercent?: number;
    isAnonymous?: boolean;
    displayName?: string | null;
    guestEmail?: string | null;
    shippingAddress?: string | null;
    paymentMethod?: "ONLINE" | "COD";
    paymentMethodId?: string | null;
    savePaymentMethod?: boolean;
    quantity?: number;
    shippingMethod?: "STANDARD" | "EXPRESS" | "EMAIL" | "DOWNLOAD";
}

interface PledgeFormContentProps {
    campaignId: string;
    campaignSlug?: string;
    rewards?: Reward[];
    donationType?: "general" | "reward";
    preselectedReward?: Reward | null;
    restoredPayload?: CheckoutRestorePayload | null;
    initialQuantity?: number;
    showHeader?: boolean;
    campaignTitle?: string;
}

const PLATFORM_TIP_OPTIONS = [0, 5, 10, 15];
const SLIDER_TIP_MAX = 100;
const INPUT_TIP_MAX = 1000;
const PRESET_AMOUNTS = [
    50_000, 100_000, 150_000, 200_000, 500_000,
    1_000_000, 2_000_000, 5_000_000, 10_000_000, 20_000_000,
];

function formatPresetLabel(amount: number) {
    if (amount >= 1_000_000 && amount % 1_000_000 === 0) return `${amount / 1_000_000}tr`;
    if (amount >= 1_000 && amount % 1_000 === 0) return `${amount / 1_000}k`;
    return formatVND(amount);
}

const PAYMENT_METHODS = {
    ONLINE: {
        id: "ONLINE",
        label: "Thanh toán trực tuyến",
        description: "Chuyển khoản tới tài khoản ngân hàng trung gian",
        colors: {
            border: "border-green-500",
            bg: "bg-green-50",
            text: "text-green-700",
            button: "from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700",
            accent: "green",
        },
    },
    COD: {
        id: "COD",
        label: "Thanh toán khi nhận hàng",
        description: "Hàng có sẵn thanh toán khi nhận; hàng đặt trước cần đặt cọc",
        colors: {
            border: "border-amber-500",
            bg: "bg-amber-50",
            text: "text-amber-700",
            button: "from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700",
            accent: "amber",
        },
    },
} as const;

function clampTipPercent(value: number) {
    if (!Number.isFinite(value)) return 0;
    return Math.min(Math.max(Math.round(value), 0), INPUT_TIP_MAX);
}

function getSliderColors(accent: string) {
    switch (accent) {
        case "amber":
            return { primary: "rgb(217 119 6)", secondary: "rgb(245 158 11)" };
        default:
            return { primary: "rgb(22 163 74)", secondary: "rgb(16 185 129)" };
    }
}

const PledgeFormContent = memo(function PledgeFormContent({
    campaignId,
    rewards = [],
    donationType = "general",
    preselectedReward,
    restoredPayload,
    initialQuantity = 1,
    showHeader = true,
    campaignTitle,
}: PledgeFormContentProps) {
    const router = useRouter();
    const brandName = useBrandName();
    const { data: session, status } = useSession();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [selectedRewardId, setSelectedRewardId] = useState<string | null>(preselectedReward?.id ?? null);
    const [customAmount, setCustomAmount] = useState(preselectedReward?.minAmount ? Number(preselectedReward.minAmount) : 100000);
    const [displayCustomAmount, setDisplayCustomAmount] = useState("100.000");
    const [tipPercent, setTipPercent] = useState(5);
    const [isAnonymous, setIsAnonymous] = useState(false);
    const [acceptedPledgeConsent, setAcceptedPledgeConsent] = useState(false);
    const [displayName, setDisplayName] = useState("");
    const [guestEmail, setGuestEmail] = useState("");
    const [shippingAddress, setShippingAddress] = useState("");
    const [paymentMethod, setPaymentMethod] = useState<"ONLINE" | "COD">("ONLINE");
    const [quantity, setQuantity] = useState(Math.min(99, Math.max(1, initialQuantity)));
    const [shippingMethod, setShippingMethod] = useState<"STANDARD" | "EXPRESS" | "EMAIL" | "DOWNLOAD">(
        preselectedReward?.fulfillmentType && preselectedReward.fulfillmentType !== "PHYSICAL" ? "EMAIL" : "STANDARD"
    );

    useEffect(() => {
        if (!restoredPayload) return;
        if (typeof restoredPayload.amount === "number" && Number.isFinite(restoredPayload.amount)) {
            setCustomAmount(restoredPayload.amount);
            setDisplayCustomAmount(restoredPayload.amount.toLocaleString("de-DE"));
        }
        if (typeof restoredPayload.platformTipPercent === "number") {
            setTipPercent(clampTipPercent(restoredPayload.platformTipPercent));
        }
        if (typeof restoredPayload.isAnonymous === "boolean") setIsAnonymous(restoredPayload.isAnonymous);
        if (typeof restoredPayload.displayName === "string") setDisplayName(restoredPayload.displayName);
        if (typeof restoredPayload.guestEmail === "string") setGuestEmail(restoredPayload.guestEmail);
        if (typeof restoredPayload.shippingAddress === "string") setShippingAddress(restoredPayload.shippingAddress);
        if (restoredPayload.paymentMethod === "ONLINE" || restoredPayload.paymentMethod === "COD") setPaymentMethod(restoredPayload.paymentMethod);
        if (typeof restoredPayload.quantity === "number") setQuantity(Math.min(99, Math.max(1, restoredPayload.quantity)));
        if (restoredPayload.shippingMethod) setShippingMethod(restoredPayload.shippingMethod);
    }, [restoredPayload]);

    const isAuthenticated = status === "authenticated" && session?.user;
    const isLoading = status === "loading";
    const currentUser = session?.user;

    const isRewardDonation = donationType === "reward";
    const isGeneralDonation = donationType === "general";
    const effectiveSelectedRewardId = isRewardDonation ? preselectedReward?.id || null : selectedRewardId;
    const selectedReward = useMemo(() => rewards.find((item) => item.id === effectiveSelectedRewardId), [rewards, effectiveSelectedRewardId]);
    const isPreorder = Boolean(selectedReward?.isPreorder);
    const isReadyProduct = selectedReward?.availability === "AVAILABLE" && !isPreorder;
    const isDigitalProduct = Boolean(selectedReward && selectedReward.fulfillmentType && selectedReward.fulfillmentType !== "PHYSICAL");
    const allowsCod = Boolean(isRewardDonation && !isDigitalProduct && (isReadyProduct || isPreorder));

    useEffect(() => {
        if (!allowsCod && paymentMethod === "COD") setPaymentMethod("ONLINE");
    }, [allowsCod, paymentMethod]);

    useEffect(() => {
        if (!selectedReward) return;
        setShippingMethod(selectedReward.fulfillmentType && selectedReward.fulfillmentType !== "PHYSICAL" ? "EMAIL" : "STANDARD");
    }, [selectedReward?.id, selectedReward?.fulfillmentType]);

    const needsShippingAddress = Boolean(isRewardDonation && selectedReward && !isDigitalProduct);
    const savedShippingAddress = (currentUser as { shippingAddress?: string } | undefined)?.shippingAddress || "";
    const userHasShippingAddress = isAuthenticated && parseAddressLine(savedShippingAddress).ok;
    const unitAmount = isRewardDonation && selectedReward ? Number(selectedReward.minAmount) : customAmount;
    const productSubtotal = isRewardDonation && selectedReward ? unitAmount * quantity : unitAmount;
    const effectiveTipPercent = isReadyProduct || paymentMethod === "COD" ? 0 : tipPercent;
    const finalTipAmount = Math.round((productSubtotal * effectiveTipPercent) / 100);
    const shippingFee = needsShippingAddress && shippingMethod === "EXPRESS" ? 30000 : 0;
    const finalChargeAmount = isPreorder && paymentMethod === "COD"
        ? Math.round(productSubtotal * (selectedReward?.codDepositPercent ?? 50) / 100)
        : productSubtotal + finalTipAmount + shippingFee;

    const handleAmountChange = useCallback((numericValue: number, displayValue: string) => {
        setCustomAmount(numericValue);
        setDisplayCustomAmount(displayValue);
    }, []);

    const handleSubmit = useCallback(async (event: React.FormEvent) => {
        event.preventDefault();
        setLoading(true);
        setError("");
        try {
            if (isRewardDonation && !isAuthenticated) {
                setError("Đăng nhập để đặt gói quà, nhập địa chỉ hoặc nhận trong Kho đồ");
                router.push(`/auth/login?callbackUrl=${encodeURIComponent(window.location.pathname + window.location.search)}`);
                setLoading(false);
                return;
            }
            if (needsShippingAddress && !userHasShippingAddress && !shippingAddress.trim()) {
                setError("Vui lòng nhập địa chỉ nhận hàng để nhận gói quà");
                setLoading(false);
                return;
            }
            if (!acceptedPledgeConsent) {
                setError("Vui lòng tích đồng ý Chính sách Bảo vệ Dữ liệu Cá nhân trước khi ủng hộ");
                setLoading(false);
                return;
            }
            if (!isAuthenticated && !guestEmail.trim()) {
                setError("Vui lòng nhập địa chỉ Gmail để nhận giấy xác nhận ủng hộ");
                setLoading(false);
                return;
            }
            void fetch("/api/me/consents", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    purpose: "CHECKOUT_FULFILLMENT",
                    granted: true,
                    guestIdentifier: !isAuthenticated ? guestEmail.trim() : undefined,
                }),
            }).catch(() => undefined);
            const res = await fetch("/api/payments", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    campaignId,
                    rewardId: isRewardDonation ? effectiveSelectedRewardId : undefined,
                    amount: unitAmount,
                    quantity,
                    shippingMethod,
                    platformTipPercent: tipPercent,
                    isAnonymous,
                    paymentMethod,
                    displayName: isAnonymous ? undefined : isAuthenticated ? currentUser?.name || undefined : displayName || undefined,
                    guestEmail: isAuthenticated ? currentUser?.email || undefined : guestEmail || undefined,
                    shippingAddress: needsShippingAddress
                        ? (userHasShippingAddress ? (currentUser as { shippingAddress?: string })?.shippingAddress : shippingAddress)
                        : undefined,
                }),
            });
            const data = await res.json();
            if (!res.ok) throw new Error(data.error || "Đã xảy ra lỗi");
            const confirmation = typeof data.confirmationUrl === "string" ? data.confirmationUrl : "";
            if (confirmation.includes("status=success")) {
                window.dispatchEvent(new CustomEvent("tute-notification", {
                    detail: {
                        title: "Ủng hộ thành công",
                        message: campaignTitle ? `Bạn vừa ủng hộ “${campaignTitle}”.` : "Ủng hộ của bạn đã được ghi nhận.",
                    },
                }));
            }
            if (data.paymentUrl) window.location.href = data.paymentUrl;
            else if (confirmation) router.push(confirmation);
            else if (data.pledgeId) router.push(`/payment-success?ref=${encodeURIComponent(data.transactionId || data.pledgeId)}&status=pending`);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Không thể xử lý ủng hộ");
        } finally {
            setLoading(false);
        }
    }, [acceptedPledgeConsent, campaignId, campaignTitle, currentUser, displayName, effectiveSelectedRewardId, guestEmail, isAnonymous, isAuthenticated, isRewardDonation, needsShippingAddress, paymentMethod, quantity, router, shippingAddress, shippingMethod, tipPercent, unitAmount, userHasShippingAddress]);

    const currentMethod = PAYMENT_METHODS[paymentMethod];
    const sliderColors = getSliderColors(currentMethod.colors.accent);
    const sliderValue = Math.min(tipPercent, SLIDER_TIP_MAX);
    const isAmberTip = currentMethod.colors.accent === "amber";

    return (
        <div className={showHeader ? "bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden" : ""}>
            {showHeader && (
                <div className="bg-gradient-to-r from-emerald-600 to-green-600 px-6 py-5">
                    <h2 className="text-white font-bold text-xl">Ủng hộ dự án</h2>
                    <p className="text-emerald-100 text-sm mt-1">Giúp creator biến ý tưởng thành hiện thực</p>
                </div>
            )}
            {isLoading ? (
                <div className={showHeader ? "p-6" : ""}>
                    <div className="flex items-center justify-center py-8">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900" />
                        <span className="ml-2 text-gray-600">Đang tải...</span>
                    </div>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className={showHeader ? "p-6 space-y-6" : "space-y-6"}>
                    {error && <div className="text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm">{error}</div>}

                    {isRewardDonation && selectedReward ? (
                        <div className="p-4 border-2 border-emerald-500 bg-emerald-50 rounded-xl">
                            <p className="text-sm font-medium text-gray-800">{selectedReward.title}</p>
                            <p className="text-sm font-semibold text-emerald-600">{formatVND(selectedReward.minAmount)}</p>
                            <div className="flex items-center gap-2 mt-3">
                                <button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} className="w-7 h-7 rounded-lg border border-gray-200">−</button>
                                <span className="w-8 text-center text-sm font-bold">{quantity}</span>
                                <button type="button" onClick={() => setQuantity((value) => Math.min(selectedReward.maxQuantity || 99, value + 1))} className="w-7 h-7 rounded-lg border border-gray-200">+</button>
                            </div>
                        </div>
                    ) : isGeneralDonation ? (
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Số tiền ủng hộ (₫)</label>
                            <AmountInputWithSuggestions
                                value={displayCustomAmount}
                                onChange={handleAmountChange}
                                className="input-themed w-full border rounded-xl px-4 py-2.5 text-sm text-right font-semibold"
                                placeholder="Nhập số tiền"
                            />
                            <div className="mt-2 grid grid-cols-5 gap-2 sm:grid-cols-10">
                                {PRESET_AMOUNTS.map((amount) => {
                                    const isSelected = customAmount === amount;
                                    return (
                                        <button
                                            key={amount}
                                            type="button"
                                            onClick={() => {
                                                setCustomAmount(amount);
                                                setDisplayCustomAmount(amount.toLocaleString("de-DE"));
                                            }}
                                            className={`w-full text-center text-xs font-semibold border rounded-lg px-1 py-1.5 transition ${isSelected
                                                ? "bg-green-600 text-white border-green-600"
                                                : "btn-outline"
                                                }`}
                                            style={
                                                isSelected
                                                    ? {
                                                          backgroundColor: "var(--app-primary)",
                                                          color: "var(--app-primary-foreground)",
                                                          borderColor: "var(--app-primary)",
                                                      }
                                                    : undefined
                                            }
                                        >
                                            {formatPresetLabel(amount)}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    ) : null}

                    {!isReadyProduct && (
                        <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-2">
                                Tip nền tảng tuỳ chọn
                            </label>
                            <div className="flex gap-2 mb-3">
                                {PLATFORM_TIP_OPTIONS.map((pct) => (
                                    <button
                                        key={pct}
                                        type="button"
                                        onClick={() => setTipPercent(pct)}
                                        className={`flex-1 text-sm py-2 rounded-lg border transition ${tipPercent === pct
                                            ? isAmberTip
                                                ? "bg-amber-600 text-white border-amber-600"
                                                : "bg-green-600 text-white border-green-600"
                                            : "border-gray-200 hover:bg-gray-50"
                                            }`}
                                    >
                                        {pct === 0 ? "Không tip" : `${pct}%`}
                                    </button>
                                ))}
                            </div>
                            <div className="flex items-center gap-3">
                                <input
                                    type="range"
                                    min={0}
                                    max={SLIDER_TIP_MAX}
                                    value={sliderValue}
                                    onChange={(event) => setTipPercent(clampTipPercent(Number(event.target.value)))}
                                    className={`flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer ${isAmberTip ? "accent-amber-600" : "accent-green-600"}`}
                                    style={{
                                        background: `linear-gradient(to right, ${sliderColors.primary} 0%, ${sliderColors.primary} ${sliderValue}%, rgb(229 231 235) ${sliderValue}%, rgb(229 231 235) 100%)`,
                                    }}
                                    aria-label="Điều chỉnh phần trăm tip"
                                />
                                <div className="flex items-center gap-1">
                                    <input
                                        type="number"
                                        min={0}
                                        max={INPUT_TIP_MAX}
                                        value={tipPercent}
                                        onChange={(event) => setTipPercent(clampTipPercent(Number(event.target.value)))}
                                        className={`w-16 px-2 py-1 text-center text-sm font-bold border border-gray-200 rounded-lg outline-none focus:ring-2 ${isAmberTip ? "text-amber-700 focus:ring-amber-500" : "text-green-700 focus:ring-green-500"
                                            }`}
                                        aria-label="Ô nhập phần trăm tip"
                                    />
                                    <span className="text-sm font-medium text-gray-500">%</span>
                                </div>
                            </div>
                            <p className="mt-2 text-xs text-gray-500">
                                Kéo thanh trượt 0–{SLIDER_TIP_MAX}% hoặc nhập trực tiếp 0–{INPUT_TIP_MAX}%. Tip hiện tại: {formatVND(finalTipAmount)}.
                            </p>
                        </div>
                    )}

                    <label className="flex items-center gap-2 text-sm text-gray-700">
                        <input type="checkbox" checked={isAnonymous} onChange={(event) => setIsAnonymous(event.target.checked)} />
                        Ủng hộ ẩn danh
                    </label>

                    {!isAuthenticated && isGeneralDonation && (
                        <div>
                            <input type="email" value={guestEmail} onChange={(event) => setGuestEmail(event.target.value)} placeholder="Email nhận giấy xác nhận" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm" required />
                            <p className="mt-1 text-xs text-gray-500">
                                Giấy xác nhận ủng hộ sẽ được gửi tới email này sau khi đối soát.
                            </p>
                        </div>
                    )}

                    {!isAuthenticated && isRewardDonation && (
                        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 space-y-3">
                            <p>
                                Vui lòng đăng nhập để nhập địa chỉ nhận hàng và nhận gói quà.
                            </p>
                            <button
                                type="button"
                                onClick={() => router.push(`/auth/login?callbackUrl=${encodeURIComponent(typeof window !== "undefined" ? window.location.pathname + window.location.search : "/")}`)}
                                className="w-full bg-amber-600 hover:bg-amber-700 text-white font-semibold py-2.5 rounded-xl"
                            >
                                Đăng nhập để đặt gói quà
                            </button>
                        </div>
                    )}

                    {isAuthenticated && needsShippingAddress && !userHasShippingAddress && (
                        <StructuredAddressForm onValue={(value) => setShippingAddress(value.line)} />
                    )}

                    <div className="space-y-3">
                        <div>
                            <label className="block text-sm font-semibold text-gray-700">Phương thức thanh toán</label>
                            <p className="text-xs text-gray-500 mt-1">
                                {allowsCod
                                    ? "Chuyển khoản ngân hàng hoặc thanh toán khi nhận hàng (COD)."
                                    : "Chuyển khoản qua tài khoản ngân hàng trung gian của nền tảng."}
                            </p>
                        </div>
                        {allowsCod && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {Object.values(PAYMENT_METHODS).map((method) => {
                                    const isSelected = paymentMethod === method.id;
                                    return (
                                        <label key={method.id} className={`flex items-center justify-between p-4 border-2 rounded-xl cursor-pointer ${isSelected ? `${method.colors.border} ${method.colors.bg} ${method.colors.text}` : "border-gray-200"}`}>
                                            <div>
                                                <div className="font-medium">{method.label}</div>
                                                <div className="text-xs text-gray-500">{method.description}</div>
                                            </div>
                                            <input type="radio" name="paymentMethod" checked={isSelected} onChange={() => {
                                                setPaymentMethod(method.id as "ONLINE" | "COD");
                                            }} />
                                        </label>
                                    );
                                })}
                            </div>
                        )}
                        {paymentMethod === "ONLINE" && (
                            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                                Chuyển khoản tới <strong>tài khoản ngân hàng trung gian</strong>. Tiền được giữ an toàn cho tới khi chiến dịch kết thúc.
                            </div>
                        )}
                    </div>

                    <div className="bg-gray-50 rounded-xl p-4 space-y-2 text-sm">
                        <div className="flex justify-between text-gray-600">
                            <span>{isReadyProduct ? "Giá sản phẩm" : "Số tiền ủng hộ"}</span>
                            <span>{formatVND(productSubtotal)}</span>
                        </div>
                        {!isReadyProduct && paymentMethod !== "COD" && (
                            <div className="flex justify-between text-gray-600">
                                <span>Tip nền tảng ({effectiveTipPercent}%)</span>
                                <span>{formatVND(finalTipAmount)}</span>
                            </div>
                        )}
                        {shippingFee > 0 && (
                            <div className="flex justify-between text-gray-600">
                                <span>Phí giao hàng nhanh</span>
                                <span>{formatVND(shippingFee)}</span>
                            </div>
                        )}
                        <div className="flex justify-between font-bold text-gray-900 pt-2 border-t border-gray-200">
                            <span>{isPreorder && paymentMethod === "COD" ? "Tiền đặt cọc" : "Tổng cộng"}</span>
                            <span className={currentMethod.colors.text}>{formatVND(finalChargeAmount)}</span>
                        </div>
                    </div>

                    <label className="flex items-start gap-2.5 rounded-xl border border-gray-200 bg-gray-50 p-3 text-xs text-gray-700 leading-relaxed cursor-pointer">
                        <input
                            type="checkbox"
                            checked={acceptedPledgeConsent}
                            onChange={(event) => setAcceptedPledgeConsent(event.target.checked)}
                            className="mt-0.5 h-4 w-4 accent-emerald-600"
                        />
                        <span>
                            Tôi đồng ý cho {brandName} xử lý thông tin liên hệ/giao nhận (và chia sẻ cho Creator, đơn vị vận chuyển GHN nếu có quà vật lý) theo{" "}
                            <a href="/policy/privacy" target="_blank" rel="noreferrer" className="font-semibold text-pgreen underline">
                                Chính sách Bảo vệ Dữ liệu Cá nhân (Luật 91/2025/QH15)
                            </a>.
                        </span>
                    </label>

                    <button
                        type="submit"
                        disabled={loading || productSubtotal < 50000 || (isRewardDonation && !isAuthenticated)}
                        data-btn-type="gradient"
                        className="w-full gradient-green disabled:opacity-50 font-semibold py-3.5 rounded-xl transition hover:brightness-105"
                        style={{ color: "var(--app-btn-gradient-active-fg, var(--app-btn-gradient-fg, #ffffff))" }}
                    >
                        {loading
                            ? "Đang xử lý..."
                            : isRewardDonation && !isAuthenticated
                                ? "Đăng nhập để đặt gói quà"
                                : `Ủng hộ ${formatVND(finalChargeAmount)} →`}
                    </button>
                </form>
            )}
        </div>
    );
});

export default PledgeFormContent;
