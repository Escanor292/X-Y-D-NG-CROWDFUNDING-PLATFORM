"use client";

/**
 * Trình quản lý bo góc (Design System → tab "Bo góc").
 * Lưu vào platform_settings qua /api/admin/radius, layout.tsx inject CSS var
 * nên toàn bộ nền tảng đổi theo ngay lần tải trang kế tiếp.
 */

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { RotateCcw, Save, Squircle, Info } from "lucide-react";
import {
    type RadiusConfig,
    type RadiusRole,
    DEFAULT_RADIUS_CONFIG,
    RADIUS_PRESETS,
    RADIUS_BASE_MIN,
    RADIUS_BASE_MAX,
    RADIUS_ROLE_STEP,
    radiusGuidelines,
    resolveRadiusRoles,
    radiusSteps,
} from "@/lib/radius-shared";
import { RadiusLivePreview } from "./RadiusLivePreview";

interface RadiusManagerShellProps {
    initialActive: RadiusConfig;
}

const ROLE_META: Array<{ key: RadiusRole; label: string; hint: string }> = [
    { key: "control", label: "Nút & ô nhập", hint: "Nút, input, select, tab" },
    { key: "card", label: "Card", hint: "Card chiến dịch, item danh sách" },
    { key: "panel", label: "Panel / Modal", hint: "Hộp thoại, drawer, khối lớn" },
];

export function RadiusManagerShell({ initialActive }: RadiusManagerShellProps) {
    const router = useRouter();
    const [draft, setDraft] = useState<RadiusConfig>(initialActive);
    const [active, setActive] = useState<RadiusConfig>(initialActive);
    const [saving, setSaving] = useState(false);

    const roles = useMemo(() => resolveRadiusRoles(draft), [draft]);
    const steps = useMemo(() => radiusSteps(draft.base), [draft.base]);
    const guidelines = useMemo(() => radiusGuidelines(draft), [draft]);
    const dirty = JSON.stringify(draft) !== JSON.stringify(active);

    const update = useCallback((patch: Partial<RadiusConfig>) => {
        setDraft((prev) => ({ ...prev, ...patch, presetId: "custom" }));
    }, []);

    const applyPreset = useCallback((presetId: string) => {
        const preset = RADIUS_PRESETS.find((item) => item.id === presetId);
        if (preset) setDraft({ ...preset.config });
    }, []);

    const save = useCallback(async () => {
        setSaving(true);
        try {
            const res = await fetch("/api/admin/radius", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ config: draft }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || "Không lưu được cấu hình bo góc.");
            setActive(data.active);
            setDraft(data.active);
            toast.success("Đã áp dụng bo góc cho toàn nền tảng.");
            router.refresh();
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Không lưu được cấu hình bo góc.");
        } finally {
            setSaving(false);
        }
    }, [draft, router]);

    const reset = useCallback(async () => {
        setSaving(true);
        try {
            const res = await fetch("/api/admin/radius", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "reset" }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(data.error || "Không đặt lại được.");
            setActive(data.active);
            setDraft(data.active);
            toast.success("Đã đặt lại bo góc mặc định (chuẩn 8px).");
            router.refresh();
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Không đặt lại được.");
        } finally {
            setSaving(false);
        }
    }, [router]);

    return (
        <div className="grid gap-6 lg:grid-cols-2">
            {/* Cột điều khiển */}
            <div className="space-y-6">
                <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                    <div className="flex items-start gap-2">
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                            <Squircle className="h-4 w-4" />
                        </span>
                        <div>
                            <h2 className="text-lg font-bold text-dblue dark:text-white">Bộ bo góc toàn nền tảng</h2>
                            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                                Chọn bộ dựng sẵn hoặc tự chỉnh mốc. Mặc định là bộ đang chạy nên không đổi giao diện.
                            </p>
                        </div>
                    </div>

                    <div className="mt-4 grid gap-2">
                        {RADIUS_PRESETS.map((preset) => {
                            const selected = draft.presetId === preset.id;
                            return (
                                <button
                                    key={preset.id}
                                    type="button"
                                    onClick={() => applyPreset(preset.id)}
                                    className={`rounded-xl border p-3 text-left transition ${
                                        selected
                                            ? "border-emerald-500 bg-emerald-50/60 dark:border-emerald-500 dark:bg-emerald-950/20"
                                            : "border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600"
                                    }`}
                                >
                                    <span className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-bold text-gray-900 dark:text-white">
                                            {preset.name}
                                        </span>
                                        <span className="font-mono text-[0.6875rem] text-gray-400">
                                            {preset.config.base}px
                                        </span>
                                    </span>
                                    <span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">
                                        {preset.description}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Mốc + 3 vai trò */}
                <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                    <h2 className="text-lg font-bold text-dblue dark:text-white">Tuỳ chỉnh chi tiết</h2>

                    <div className="mt-4">
                        <div className="flex items-center justify-between">
                            <label htmlFor="radius-base" className="text-sm font-bold text-gray-800 dark:text-gray-100">
                                Mốc bo góc
                            </label>
                            <span className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                                {draft.base}px
                            </span>
                        </div>
                        <input
                            id="radius-base"
                            type="range"
                            min={RADIUS_BASE_MIN}
                            max={RADIUS_BASE_MAX}
                            step={1}
                            value={draft.base}
                            onChange={(event) => update({ base: Number(event.target.value) })}
                            className="mt-2 w-full accent-emerald-600"
                        />
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                            Thang tự suy ra: xs {steps.xs} · sm {steps.sm} · md {steps.md} · lg {steps.lg} · xl {steps.xl} · 2xl {steps["2xl"]} · 3xl {steps["3xl"]} · 4xl {steps["4xl"]}
                        </p>
                    </div>

                    <div className="mt-5 space-y-4 border-t border-gray-100 pt-4 dark:border-gray-700">
                        {ROLE_META.map((role) => {
                            const override = draft[role.key];
                            const autoValue = steps[RADIUS_ROLE_STEP[role.key]];
                            const value = roles[role.key];
                            return (
                                <div key={role.key}>
                                    <div className="flex items-center justify-between gap-3">
                                        <div>
                                            <span className="text-sm font-bold text-gray-800 dark:text-gray-100">
                                                {role.label}
                                            </span>
                                            <p className="text-[0.6875rem] text-gray-500 dark:text-gray-400">{role.hint}</p>
                                        </div>
                                        <label className="flex cursor-pointer items-center gap-1.5 text-[0.6875rem] font-semibold text-gray-500 dark:text-gray-400">
                                            <input
                                                type="checkbox"
                                                checked={override === null}
                                                onChange={(event) =>
                                                    update({
                                                        [role.key]: event.target.checked ? null : value,
                                                    } as Partial<RadiusConfig>)
                                                }
                                                className="accent-emerald-600"
                                            />
                                            Tự động ({autoValue}px)
                                        </label>
                                    </div>
                                    <div className="mt-1.5 flex items-center gap-3">
                                        <input
                                            type="range"
                                            min={0}
                                            max={48}
                                            step={1}
                                            disabled={override === null}
                                            value={value}
                                            onChange={(event) =>
                                                update({ [role.key]: Number(event.target.value) } as Partial<RadiusConfig>)
                                            }
                                            className="w-full accent-emerald-600 disabled:opacity-40"
                                        />
                                        <span className="w-12 shrink-0 text-right font-mono text-xs font-bold text-gray-700 dark:text-gray-200">
                                            {value}px
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2 border-t border-gray-100 pt-4 dark:border-gray-700">
                        <button
                            type="button"
                            onClick={save}
                            disabled={saving || !dirty}
                            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                        >
                            <Save className="h-4 w-4" />
                            {saving ? "Đang áp dụng..." : "Áp dụng toàn sàn"}
                        </button>
                        <button
                            type="button"
                            onClick={reset}
                            disabled={saving}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-bold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
                        >
                            <RotateCcw className="h-4 w-4" />
                            Về mặc định
                        </button>
                    </div>

                    <p className="mt-3 flex items-start gap-1.5 text-[0.6875rem] text-gray-500 dark:text-gray-400">
                        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        Đang áp dụng: mốc {active.base}px
                        {active.presetId === DEFAULT_RADIUS_CONFIG.presetId ? " (bộ chuẩn)" : ` (bộ ${active.presetId})`}.
                        {dirty ? " Bản đang chỉnh chưa được lưu." : ""}
                    </p>
                </div>

                {/* Quy chuẩn chuyên nghiệp */}
                <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                    <h2 className="text-lg font-bold text-dblue dark:text-white">Quy chuẩn bo góc theo thành phần</h2>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Không chọn bo góc tuỳ hứng: mỗi thành phần đi theo một bậc cố định, đúng vai trò.
                    </p>
                    <div className="mt-3 overflow-x-auto">
                        <table className="w-full min-w-[520px] text-left text-xs">
                            <thead>
                                <tr className="border-b border-gray-100 text-[0.6875rem] uppercase tracking-wider text-gray-400 dark:border-gray-700">
                                    <th className="py-2 pr-3 font-bold">Thành phần</th>
                                    <th className="py-2 pr-3 font-bold">Token</th>
                                    <th className="py-2 pr-3 font-bold">Giá trị</th>
                                    <th className="py-2 font-bold">Quy tắc</th>
                                </tr>
                            </thead>
                            <tbody>
                                {guidelines.map((row) => (
                                    <tr key={row.token + row.element} className="border-b border-gray-50 align-top dark:border-gray-800">
                                        <td className="py-2 pr-3 font-semibold text-gray-800 dark:text-gray-100">{row.element}</td>
                                        <td className="py-2 pr-3 font-mono text-[0.6875rem] text-emerald-700 dark:text-emerald-400">{row.token}</td>
                                        <td className="py-2 pr-3 font-mono text-[0.6875rem] font-bold text-gray-700 dark:text-gray-200">{row.value}</td>
                                        <td className="py-2 text-gray-500 dark:text-gray-400">{row.rule}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Cột xem trước */}
            <div className="lg:sticky lg:top-6 lg:self-start">
                <RadiusLivePreview config={draft} />
            </div>
        </div>
    );
}
