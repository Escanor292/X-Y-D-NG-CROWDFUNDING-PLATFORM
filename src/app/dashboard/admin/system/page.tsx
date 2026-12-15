"use client";

import { useEffect, useState } from "react";
import { BarChart3, Loader2, Megaphone, Search, Settings, Shield } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { SecretKeyInput } from "@/components/ui/secret-key-input";
import { Button } from "@/components/ui/button";
import SimulationToggle from "@/components/admin/SimulationToggle";
import GoongDiagnostics from "@/components/admin/GoongDiagnostics";
import GoongMapPreview from "@/components/admin/GoongMapPreview";

type SettingsPayload = {
  ekycEnabled: boolean;
  kycMode: string;
  ga4MeasurementId: string;
  ga4Configured: boolean;
  simulationMode?: boolean;
  systemBanner?: { enabled: boolean; message: string; href: string };
  sitemapPath: string;
  robotsPath: string;
  goongApiKey?: string;
  goongMaptilesKey?: string;
};

function StatusPill({ ok, okLabel, offLabel }: { ok: boolean; okLabel: string; offLabel: string }) {
  return (
    <span className={`rounded-full px-2.5 py-1 text-[0.625rem] font-black uppercase tracking-wider ${ok ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-500"
      }`}>
      {ok ? okLabel : offLabel}
    </span>
  );
}

export default function AdminSystemPage() {
  const [loading, setLoading] = useState(true);
  const [savingEkyc, setSavingEkyc] = useState(false);
  const [savingGa4, setSavingGa4] = useState(false);
  const [savingBanner, setSavingBanner] = useState(false);
  const [ekycEnabled, setEkycEnabled] = useState(true);
  const [ga4MeasurementId, setGa4MeasurementId] = useState("");
  const [ga4Configured, setGa4Configured] = useState(false);
  const [bannerEnabled, setBannerEnabled] = useState(false);
  const [bannerMessage, setBannerMessage] = useState("");
  const [bannerHref, setBannerHref] = useState("");
  const [sitemapPath, setSitemapPath] = useState("/sitemap.xml");
  const [robotsPath, setRobotsPath] = useState("/robots.txt");
  const [goongApiKey, setGoongApiKey] = useState("");
  const [goongMaptilesKey, setGoongMaptilesKey] = useState("");
  const [savingGoong, setSavingGoong] = useState(false);

  const apply = (data: SettingsPayload) => {
    if (typeof data.ekycEnabled === "boolean") setEkycEnabled(data.ekycEnabled);
    setGa4MeasurementId(data.ga4MeasurementId || "");
    setGa4Configured(Boolean(data.ga4Configured));
    if (data.systemBanner) {
      setBannerEnabled(Boolean(data.systemBanner.enabled));
      setBannerMessage(data.systemBanner.message || "");
      setBannerHref(data.systemBanner.href || "");
    }
    if (data.sitemapPath) setSitemapPath(data.sitemapPath);
    if (data.robotsPath) setRobotsPath(data.robotsPath);
    if (data.goongApiKey !== undefined) setGoongApiKey(data.goongApiKey || "");
    if (data.goongMaptilesKey !== undefined) setGoongMaptilesKey(data.goongMaptilesKey || "");
  };

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then(apply)
      .catch(() => toast.error("Could not load system settings"))
      .finally(() => setLoading(false));
  }, []);

  const toggleEkyc = async () => {
    const next = !ekycEnabled;
    setSavingEkyc(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ekycEnabled: next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      apply(data);
      toast.success(data.ekycEnabled ? "eKYC enabled" : "eKYC turned off — users submit KYC manually");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setSavingEkyc(false);
    }
  };

  const saveBanner = async () => {
    setSavingBanner(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemBanner: { enabled: bannerEnabled, message: bannerMessage, href: bannerHref },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      apply(data);
      toast.success(data.systemBanner?.enabled ? "System banner enabled" : "Banner saved. It is off on the public page.");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setSavingBanner(false);
    }
  };

  const saveGa4 = async () => {
    setSavingGa4(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ga4MeasurementId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      apply(data);
      toast.success(data.ga4Configured ? "Google Analytics 4 enabled" : "GA4 turned off");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setSavingGa4(false);
    }
  };

  const saveGoong = async () => {
    setSavingGoong(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goongApiKey, goongMaptilesKey }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      apply(data);
      toast.success("Goong API keys saved");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setSavingGoong(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 px-6 py-12">
      <div className="mx-auto max-w-3xl space-y-8">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1 text-[0.625rem] font-black uppercase tracking-widest text-gray-500">
            <Settings size={12} /> System admin
          </div>
          <h1 className="text-4xl font-black tracking-tight text-gray-900">Platform settings</h1>
          <p className="mt-2 text-gray-500">eKYC, announcement banners, GA4 measurement, sitemap, and payment simulation.</p>
        </div>

        <div className="rounded-4xl border border-amber-100 bg-white p-8 shadow-sm">
          <div className="text-lg font-black text-gray-900">Simulation mode</div>
          <p className="mt-1 mb-4 text-sm text-gray-500">
            Only admin accounts can use this path. Everyone else still pays by bank transfer.
          </p>
          <SimulationToggle />
        </div>

        <div className="rounded-4xl border border-gray-100 bg-white p-8 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-lg font-black text-gray-900">
                <Megaphone size={18} className="text-sky-600" /> System banner
              </div>
              <p className="mt-1 text-sm text-gray-500">
                One line under the header on every public page. Leave the link empty to show text only. Turn it off and visitors will not see it.
              </p>
            </div>
            <button
              type="button"
              disabled={savingBanner || loading}
              onClick={() => setBannerEnabled((value) => !value)}
              className={`relative h-8 w-14 shrink-0 rounded-full transition ${bannerEnabled ? "bg-emerald-600" : "bg-gray-300"}`}
              aria-pressed={bannerEnabled}
            >
              <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition ${bannerEnabled ? "left-7" : "left-1"}`} />
            </button>
          </div>
          <textarea
            value={bannerMessage}
            onChange={(e) => setBannerMessage(e.target.value)}
            maxLength={240}
            rows={3}
            placeholder="Example: Reconciliation maintenance from 22:00 to 23:00 today."
            className="mt-4 w-full rounded-2xl border border-gray-200 px-4 py-3 text-sm text-gray-900 outline-none focus:border-emerald-500"
          />
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <Input
              placeholder="/campaigns or https://..."
              value={bannerHref}
              onChange={(e) => setBannerHref(e.target.value)}
              className="h-11"
            />
            <Button onClick={saveBanner} disabled={savingBanner || loading} className="h-11 bg-emerald-700 hover:bg-emerald-800">
              {savingBanner ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Save banner
            </Button>
          </div>
        </div>

        <div className="rounded-4xl border border-gray-100 bg-white p-8 shadow-sm">
          <div className="mb-5 text-lg font-black text-gray-900">SEO & Analytics status</div>
          {loading ? (
            <div className="flex items-center gap-2 text-gray-400"><Loader2 className="h-5 w-5 animate-spin" /> Loading...</div>
          ) : (
            <div className="divide-y divide-gray-100 rounded-2xl border border-gray-100">
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                  <BarChart3 size={16} className="text-amber-500" /> Google Analytics 4 (GA4)
                </div>
                <StatusPill ok={ga4Configured} okLabel="Active" offLabel="Not configured" />
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                  <Search size={16} className="text-emerald-600" /> Sitemap.xml
                </div>
                <a href={sitemapPath} target="_blank" rel="noreferrer" className="text-xs font-bold text-emerald-700 underline">
                  Active
                </a>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                  <Shield size={16} className="text-sky-600" /> robots.txt
                </div>
                <a href={robotsPath} target="_blank" rel="noreferrer" className="text-xs font-bold text-emerald-700 underline">
                  Active
                </a>
              </div>
            </div>
          )}
        </div>

        <div className="rounded-4xl border border-gray-100 bg-white p-8 shadow-sm">
          <div className="text-lg font-black text-gray-900">Google Analytics 4</div>
          <p className="mt-1 text-sm text-gray-500">
            Paste the Measurement ID from Google Analytics. Leave it blank and save to turn it off. Sitemap and Open Graph run on their own and do not need GA4.
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Input
              placeholder="G-XXXXXXXX"
              value={ga4MeasurementId}
              onChange={(e) => setGa4MeasurementId(e.target.value)}
              className="h-11"
            />
            <Button onClick={saveGa4} disabled={savingGa4 || loading} className="h-11 bg-emerald-700 hover:bg-emerald-800">
              {savingGa4 ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Save Analytics
            </Button>
          </div>
        </div>

        <div className="rounded-4xl border border-gray-100 bg-white p-8 shadow-sm">
          <div className="text-lg font-black text-gray-900">Khoá Goong API</div>
          <p className="mt-1 text-sm text-gray-500">
            Khoá API cho geocoding/autocomplete và khoá Maptiles cho hiển thị bản đồ. Lấy từ <a href="https://account.goong.vn" target="_blank" rel="noreferrer" className="font-bold text-emerald-700 underline">Goong Console</a>.
          </p>
          <div className="mt-4 space-y-3">
            <SecretKeyInput
              placeholder="Khoá API Goong (geocoding, autocomplete)"
              value={goongApiKey}
              onChange={(e) => setGoongApiKey(e.target.value)}
              className="h-11"
            />
            <SecretKeyInput
              placeholder="Khoá Maptiles Goong (bản đồ)"
              value={goongMaptilesKey}
              onChange={(e) => setGoongMaptilesKey(e.target.value)}
              className="h-11"
            />
            <Button onClick={saveGoong} disabled={savingGoong || loading} className="h-11 bg-emerald-700 hover:bg-emerald-800">
              {savingGoong ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Lưu khoá Goong
            </Button>
          </div>

          <GoongDiagnostics apiKey={goongApiKey} maptilesKey={goongMaptilesKey} />
          <GoongMapPreview />
        </div>

        <div className="rounded-4xl border border-gray-100 bg-white p-8 shadow-sm">
          <div className="text-lg font-black text-gray-900">API Giao Hàng Nhanh (GHN)</div>
          <p className="mt-1 text-sm text-gray-500">
            Token, ShopId và điểm lấy hàng dùng để tính phí, tạo vận đơn thật và đồng bộ trạng thái giao hàng từ GHN.
            Khoá được lưu trong cơ sở dữ liệu, không nằm trong mã nguồn.
          </p>
          <a
            href="/dashboard/admin/van-chuyen"
            className="mt-4 inline-flex h-11 items-center rounded-xl bg-emerald-700 px-5 text-sm font-bold text-white hover:bg-emerald-800"
          >
            Mở cấu hình GHN
          </a>
        </div>

        <div className="rounded-4xl border border-gray-100 bg-white p-8 shadow-sm">
          {loading ? (
            <div className="flex items-center gap-2 text-gray-400"><Loader2 className="h-5 w-5 animate-spin" /> Loading...</div>
          ) : (
            <div className="flex items-start justify-between gap-6">
              <div>
                <div className="text-lg font-black text-gray-900">eKYC</div>
                <p className="mt-1 text-sm text-gray-500">
                  {ekycEnabled
                    ? "On: OCR / liveness / NFC wizard and eKYB."
                    : "Off: citizen ID photo form + admin review. eKYC API is blocked."}
                </p>
                <p className="mt-2 text-xs font-bold uppercase tracking-wider text-gray-400">
                  Mode: {ekycEnabled ? "EKYC" : "MANUAL"}
                </p>
              </div>
              <button
                type="button"
                disabled={savingEkyc}
                onClick={toggleEkyc}
                className={`relative h-8 w-14 shrink-0 rounded-full transition ${ekycEnabled ? "bg-emerald-600" : "bg-gray-300"
                  } ${savingEkyc ? "opacity-60" : ""}`}
                aria-pressed={ekycEnabled}
              >
                <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition ${ekycEnabled ? "left-7" : "left-1"
                  }`} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
