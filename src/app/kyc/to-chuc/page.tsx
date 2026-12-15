"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { Building2, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ImageUpload } from "@/components/shared/ImageUpload";
import { decodeCccdQrFromImage } from "@/lib/ekyc/decode-cccd-qr-browser";
import { EkycWizard } from "@/components/kyc/EkycWizard";
import StructuredAddressForm from "@/components/address/StructuredAddressForm";
import { useBrandName } from "@/i18n";

export default function OrganizationUpgradePage() {
  const brandName = useBrandName();
  const router = useRouter();
  const { data: session, status, update } = useSession();
  const [busy, setBusy] = useState(false);
  const [looking, setLooking] = useState(false);
  const [registryAddress, setRegistryAddress] = useState("");
  const [modeReady, setModeReady] = useState(false);
  const [ekycEnabled, setEkycEnabled] = useState(false);
  const [kycStatus, setKycStatus] = useState<string | null>(null);
  const [ekycDone, setEkycDone] = useState(false);
  const [kycConsent, setKycConsent] = useState(false);
  const [qrNote, setQrNote] = useState("");
  const [form, setForm] = useState({
    taxCode: "", companyName: "", companyAddress: "", representative: "",
    businessLicense: "", authorizationUrl: "", fullName: "", idCardNumber: "",
    idCardType: "CCCD", idCardFrontImage: "", idCardBackImage: "", dateOfBirth: "",
    permanentAddress: "", currentAddress: "", phone: "", bankAccount: "", bankName: "",
    displayName: "", bio: "",
  });

  useEffect(() => {
    if (status === "loading") return;
    if (!session) {
      toast.error("Please log in");
      router.push("/auth/login?callbackUrl=/upgrade/organization");
      return;
    }
    const user = session.user as any;
    if (user?.role === "CREATOR" || user?.role === "ADMIN") {
      router.push("/dashboard/creator");
      return;
    }
    if (user && user.isOrganization === false) {
      router.push("/upgrade/individual");
      return;
    }
    fetch("/api/kyc/status")
      .then((r) => r.json())
      .then((data) => {
        const enabled = data?.ekycEnabled !== false;
        const statusValue = data?.kyc?.status || null;
        setEkycEnabled(enabled);
        setKycStatus(statusValue);
        if (statusValue === "VERIFIED" || statusValue === "PENDING") setEkycDone(true);
        if (data?.kyc?.fullName) {
          setForm((p) => ({ ...p, fullName: data.kyc.fullName || p.fullName, representative: data.kyc.fullName || p.representative }));
        }
      })
      .catch(() => null)
      .finally(() => setModeReady(true));
  }, [session, status, router]);

  const scanBack = async (file: File) => {
    try {
      const parsed = await decodeCccdQrFromImage(file);
      if (!parsed?.idCardNumber) {
        setQrNote("Could not read the QR code on the back. Take a clear photo or enter it manually.");
        return;
      }
      setForm((p) => ({
        ...p,
        fullName: parsed.fullName || p.fullName,
        idCardNumber: parsed.idCardNumber || p.idCardNumber,
        idCardType: "CCCD",
        dateOfBirth: (parsed.dateOfBirth || p.dateOfBirth || "").slice(0, 10),
        permanentAddress: parsed.permanentAddress || p.permanentAddress,
        currentAddress: parsed.permanentAddress || p.currentAddress,
      }));
      setQrNote(`Read the representative CCCD QR: ${parsed.idCardNumber}`);
      toast.success("QR scanned and the representative's CCCD was filled in");
    } catch {
      setQrNote("Could not read the QR code on the back. Enter it manually.");
    }
  };

  const lookup = async () => {
    setLooking(true);
    try {
      const res = await fetch(`/api/kyc/ekyb/lookup?taxCode=${encodeURIComponent(form.taxCode)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not look up");
      const b = data.business;
      setForm((p) => ({
        ...p,
        companyName: b.name || p.companyName,
        representative: b.representative || p.representative,
        displayName: b.name || p.displayName,
      }));
      setRegistryAddress(typeof b.address === "string" ? b.address : "");
      toast.success(b.source === "vietqr" ? "Filled in from the lookup portal. Please reselect the address by ward or commune." : "MST is valid. Fill in the rest manually.");
    } catch (e: any) { toast.error(e.message); } finally { setLooking(false); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!kycConsent) {
      toast.error("Vui lòng tích đồng ý xử lý dữ liệu cá nhân nhạy cảm theo Luật 91/2025/QH15.");
      return;
    }
    if (!form.taxCode || !form.companyName || !form.businessLicense) {
      toast.error("Tax ID, company name, and business registration file required");
      return;
    }
    if (!ekycDone && (!form.fullName || !form.idCardNumber || !form.idCardFrontImage || !form.idCardBackImage)) {
      toast.error("The representative must provide both sides of their CCCD");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/user/upgrade-creator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "organization", ...form }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send");
      await update?.({ role: data.role, isOrganization: true });
      if (data.role === "CREATOR") {
        toast.success("Business profile recorded.");
        router.push("/dashboard/creator");
      } else {
        toast.success("Business profile submitted. Admin will review again.");
        router.push("/upgrade");
      }
      router.refresh();
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };

  const showWizard = ekycEnabled && !ekycDone && kycStatus !== "VERIFIED" && kycStatus !== "PENDING";
  const pending = (session?.user as any)?.role === "CREATOR_PENDING";

  if (status === "loading" || !modeReady) {
    return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-emerald-700" /></div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50/30 px-4 py-12">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-700 text-white"><Building2 /></div>
          <h1 className="text-3xl font-black">Organization verification</h1>
          <p className="mt-2 text-sm font-semibold text-emerald-800">Signed up as an organization / company — no need to choose again.</p>
          <p className="mt-2 text-gray-600">
            {pending
              ? "Profile is awaiting review. You can add a tax ID or business registration if an admin asks."
              : showWizard
              ? "Verify the representative first, then submit the tax ID and business registration."
              : "Submit your tax ID and business registration. Admin gives final approval."}
          </p>
        </div>

        {pending ? (
          <div className="rounded-3xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
            Profile is awaiting review. After an admin verifies it, the account can fundraise.
          </div>
        ) : null}

        {showWizard ? (
          <EkycWizard
            onComplete={({ status: next }) => {
              if (next === "REJECTED") {
                setKycStatus("REJECTED");
                return;
              }
              setKycStatus(next);
              setEkycDone(true);
            }}
          />
        ) : (
          <form onSubmit={submit} className="space-y-6">
            <section className="rounded-3xl border bg-white p-6 space-y-4">
              <h2 className="font-black">Legal entity</h2>
              <div className="flex gap-2">
                <Input placeholder="Tax ID" value={form.taxCode} onChange={(e) => setForm({ ...form, taxCode: e.target.value })} />
                <Button type="button" variant="outline" onClick={lookup} disabled={looking}>{looking ? <Loader2 className="h-4 w-4 animate-spin" /> : "Lookup"}</Button>
              </div>
              <Input placeholder="Business name" value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
              <div>
                <p className="mb-2 text-sm font-semibold">Registered address</p>
                {registryAddress ? <p className="mb-2 text-xs text-amber-700">Address on the registration certificate: {registryAddress}. Choose it again by ward or commune and province or city.</p> : null}
                <StructuredAddressForm onValue={(value) => setForm((prev) => ({ ...prev, companyAddress: value.line }))} />
              </div>
              <Input placeholder="Legal representative" value={form.representative} onChange={(e) => setForm({ ...form, representative: e.target.value })} />
              <div className="grid gap-4 md:grid-cols-2">
                <Input placeholder="Payout account number" value={form.bankAccount} onChange={(e) => setForm({ ...form, bankAccount: e.target.value })} />
                <Input placeholder="Bank" value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} />
              </div>
              <ImageUpload label="Business registration certificate" value={form.businessLicense} onChange={(url) => setForm({ ...form, businessLicense: url })} purpose="kyc" />
              <ImageUpload label="Letter of authorization (if needed)" value={form.authorizationUrl} onChange={(url) => setForm({ ...form, authorizationUrl: url })} purpose="kyc" />
            </section>
            {!ekycEnabled && (
              <section className="rounded-3xl border bg-white p-6 space-y-4">
                <h2 className="font-black">Representative's CCCD</h2>
                {qrNote && <p className="text-sm text-emerald-800">{qrNote}</p>}
                <Input placeholder="Name on CCCD" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
                <Input placeholder="12-digit citizen ID number" value={form.idCardNumber} onChange={(e) => setForm({ ...form, idCardNumber: e.target.value })} />
                <Input type="date" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} />
                <div>
                  <p className="mb-2 text-sm font-semibold">Permanent address</p>
                  <StructuredAddressForm onValue={(value) => setForm((prev) => ({ ...prev, permanentAddress: value.line }))} />
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <ImageUpload label="CCCD front" value={form.idCardFrontImage} onChange={(url) => setForm({ ...form, idCardFrontImage: url })} capture purpose="kyc" />
                  <ImageUpload label="CCCD back (with QR)" value={form.idCardBackImage} onChange={(url) => setForm({ ...form, idCardBackImage: url })} onFile={scanBack} capture purpose="kyc" />
                </div>
              </section>
            )}
            <label className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs text-gray-700 leading-relaxed cursor-pointer">
              <input type="checkbox" checked={kycConsent} onChange={(e) => setKycConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-emerald-700" />
              <span>
                Tôi đồng ý cho {brandName} thu thập và xử lý hồ sơ pháp lý doanh nghiệp, CCCD người đại diện và tài khoản ngân hàng (dữ liệu cá nhân nhạy cảm) cho mục đích định danh Creator và giải ngân theo Luật Bảo vệ dữ liệu cá nhân số 91/2025/QH15.
              </span>
            </label>
            <Button type="submit" disabled={busy || !kycConsent} className="h-12 w-full bg-emerald-700 hover:bg-emerald-800">
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Submit business profile
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
