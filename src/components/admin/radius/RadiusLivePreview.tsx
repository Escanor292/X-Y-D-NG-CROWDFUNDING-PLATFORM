"use client";

/**
 * Khung xem trước bo góc.
 * Các giá trị px lấy trực tiếp từ config đang chỉnh (chưa lưu), nên admin
 * nhìn thấy đúng kết quả trước khi bấm áp dụng.
 */

import {
    type RadiusConfig,
    resolveRadiusRoles,
    radiusSteps,
} from "@/lib/radius-shared";

interface RadiusLivePreviewProps {
    config: RadiusConfig;
}

export function RadiusLivePreview({ config }: RadiusLivePreviewProps) {
    const roles = resolveRadiusRoles(config);
    const steps = radiusSteps(config.base);

    const scaleRows: Array<{ key: string; token: string; value: number }> = [
        { key: "xs", token: "--radius-xs", value: steps.xs },
        { key: "sm", token: "--radius-sm", value: steps.sm },
        { key: "md", token: "--radius-md", value: steps.md },
        { key: "lg", token: "--radius-lg", value: steps.lg },
        { key: "xl", token: "--radius-xl", value: steps.xl },
        { key: "2xl", token: "--radius-2xl", value: steps["2xl"] },
        { key: "3xl", token: "--radius-3xl", value: steps["3xl"] },
        { key: "4xl", token: "--radius-4xl", value: steps["4xl"] },
        { key: "5xl", token: "--radius-5xl", value: steps["5xl"] },
    ];

    return (
        <div className="space-y-4">
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-dblue dark:text-white">Xem trước trực tiếp</h2>
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                        Mốc {config.base}px
                    </span>
                </div>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Ba khối dưới đây dùng đúng 3 vai trò: điều khiển, card, panel — kèm pill và bo góc lồng nhau.
                </p>

                {/* Điều khiển: nút + ô nhập + pill */}
                <div className="mt-4 space-y-3 rounded-xl border border-dashed border-gray-200 p-4 dark:border-gray-700">
                    <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-gray-400">
                        Điều khiển — {roles.control}px
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                        <span
                            className="bg-emerald-600 px-4 py-2 text-sm font-bold text-white"
                            style={{ borderRadius: roles.control }}
                        >
                            Gây quỹ ngay
                        </span>
                        <span
                            className="border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 dark:border-gray-600 dark:text-gray-200"
                            style={{ borderRadius: roles.control }}
                        >
                            Xem chi tiết
                        </span>
                        <span
                            className="rounded-full bg-gray-100 px-3 py-1 text-xs font-bold text-gray-600 dark:bg-gray-700 dark:text-gray-300"
                        >
                            Pill (tròn hoàn toàn)
                        </span>
                    </div>
                    <input
                        readOnly
                        value="Ô nhập liệu"
                        className="w-full border border-gray-300 px-3 py-2 text-sm text-gray-600 outline-none dark:border-gray-600 dark:bg-gray-900 dark:text-gray-300"
                        style={{ borderRadius: roles.control }}
                    />
                </div>

                {/* Card + bo góc lồng nhau */}
                <div className="mt-3 space-y-2 rounded-xl border border-dashed border-gray-200 p-4 dark:border-gray-700">
                    <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-gray-400">
                        Card — {roles.card}px (lồng trong {roles.inner}px)
                    </span>
                    <div
                        className="border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-700 dark:bg-gray-900"
                        style={{ borderRadius: roles.card }}
                    >
                        <div
                            className="flex h-16 items-center justify-center bg-gradient-to-br from-emerald-500 to-teal-400 text-xs font-bold text-white"
                            style={{ borderRadius: roles.inner }}
                        >
                            Ảnh trong card
                        </div>
                        <p className="mt-2 text-sm font-bold text-gray-800 dark:text-gray-100">
                            Chiến dịch mẫu
                        </p>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                            <div className="h-full w-2/3 rounded-full bg-emerald-500" />
                        </div>
                    </div>
                </div>

                {/* Panel / modal */}
                <div className="mt-3 space-y-2 rounded-xl border border-dashed border-gray-200 p-4 dark:border-gray-700">
                    <span className="text-[0.6875rem] font-bold uppercase tracking-wider text-gray-400">
                        Panel / modal — {roles.panel}px
                    </span>
                    <div
                        className="border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900"
                        style={{ borderRadius: roles.panel }}
                    >
                        <div className="border-b border-gray-100 px-4 py-3 text-sm font-bold text-gray-800 dark:border-gray-800 dark:text-gray-100">
                            Xác nhận ủng hộ
                        </div>
                        <div className="px-4 py-3 text-xs text-gray-500 dark:text-gray-400">
                            Khối lớn dùng bậc cao nhất để tỉ lệ đường cong đồng đều với card.
                        </div>
                    </div>
                </div>
            </div>

            {/* Thang bo góc */}
            <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                <h3 className="text-sm font-bold text-dblue dark:text-white">Thang bo góc đang áp dụng</h3>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Thang suy ra từ mốc {config.base}px. Class Tailwind cũ tự động đọc các biến này.
                </p>
                <div className="mt-3 space-y-1.5">
                    {scaleRows.map((row) => (
                        <div key={row.key} className="flex items-center gap-3">
                            <span className="w-20 shrink-0 font-mono text-[0.6875rem] text-gray-500 dark:text-gray-400">
                                {row.token}
                            </span>
                            <div className="h-6 flex-1 border border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40"
                                style={{ borderRadius: row.value }}
                            />
                            <span className="w-12 shrink-0 text-right font-mono text-[0.6875rem] font-bold text-gray-700 dark:text-gray-200">
                                {row.value}px
                            </span>
                        </div>
                    ))}
                    <div className="flex items-center gap-3">
                        <span className="w-20 shrink-0 font-mono text-[0.6875rem] text-gray-500 dark:text-gray-400">
                            --radius-pill
                        </span>
                        <div className="h-6 flex-1 rounded-full border border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40" />
                        <span className="w-12 shrink-0 text-right font-mono text-[0.6875rem] font-bold text-gray-700 dark:text-gray-200">
                            999px
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
