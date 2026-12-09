"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";
import { ArrowRight, Loader2, User } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ImageUpload } from "@/components/shared/ImageUpload";
import { decodeCccdQrFromImage } from "@/lib/ekyc/decode-cccd-qr-browser";
import { EkycWizard } from "@/components/kyc/EkycWizard";
import StructuredAddressForm from "@/components/address/StructuredAddressForm";

const emptyLegal = {
  fullName: "", dateOfBirth: "", idCardNumber: "", idCardType: "CCCD",
  idCardFrontImage: "", idCardBackImage: "", idCardIssueDate: "", idCardIssuePlace: "",
  permanentAddress: "", currentAddress: "", phone: "", email: "",
  displayName: "", bio: "", website: "", bankAccount: "", bankName: "", taxCode: "",
};

export default function UpgradeIndividualPage() {
  const router = useRouter();
  const { data: session, status, update } = useSession();
  const [loading, setLoading] = useState(false);
  const [modeReady, setModeReady] = useState(false);
  const [ekycEnabled, setEkycEnabled] = useState(false);
  const [kycStatus, setKycStatus] = useState<string | null>(null);
  const [ekycDone, setEkycDone] = useState(false);
  const [qrNote, setQrNote] = useState("");
  const [formData, setFormData] = useState(emptyLegal);

  useEffect(() => {
    if (status === "loading") return;
    if (!session) {
      toast.error("Please log in");
      router.push("/auth/login?callbackUrl=/upgrade/individual");
      return;
    }
    const user = session.user as any;
    if (user?.role === "CREATOR" || user?.role === "ADMIN") {
      toast.success("You are already a Creator");
      router.push("/dashboard/creator");
      return;
    }
    if (user?.role && user.role !== "BACKER" && user.role !== "CREATOR_PENDING") {
      toast.error("This account cannot upgrade to Creator");
      router.push("/dashboard");
      return;
    }
    if (user?.isOrganization) {
      router.push("/upgrade/organization");
      return;
    }
    Promise.all([
      fetch("/api/user/profile").then((r) => r.json()).catch(() => null),
      fetch("/api/kyc/status").then((r) => r.json()).catch(() => null),
    ]).then(([profile, kycRes]) => {
      if (profile) {
        setFormData((prev) => ({
          ...prev,
          fullName: profile.name || "",
          phone: profile.phone || "",
          email: profile.email || "",
          displayName: profile.displayName || profile.name || "",
          bio: profile.bio || "",
          website: profile.website || "",
          permanentAddress: profile.shippingAddress || "",
          bankAccount: profile.bankAccount || "",
          bankName: profile.bankName || "",
          idCardNumber: profile.idCard || "",
        }));
      }
      const enabled = kycRes?.ekycEnabled !== false;
      const statusValue = kycRes?.kyc?.status || null;
      setEkycEnabled(enabled);
      setKycStatus(statusValue);
      if (statusValue === "VERIFIED" || statusValue === "PENDING") setEkycDone(true);
      if (kycRes?.kyc?.fullName) {
        setFormData((prev) => ({
          ...prev,
          fullName: kycRes.kyc.fullName || prev.fullName,
          displayName: prev.displayName || kycRes.kyc.fullName || "",
        }));
      }
    }).finally(() => setModeReady(true));
  }, [session, status, router]);

  const scanBack = async (file: File) => {
    try {
      const parsed = await decodeCccdQrFromImage(file);
      if (!parsed?.idCardNumber) {
        setQrNote("Could not read the QR code. Take a clear photo of the code on the back, or enter it manually.");
        return;
      }
      setFormData((prev) => ({
        ...prev,
        fullName: parsed.fullName || prev.fullName,
        idCardNumber: parsed.idCardNumber || prev.idCardNumber,
        idCardType: "CCCD",
        dateOfBirth: (parsed.dateOfBirth || prev.dateOfBirth || "").slice(0, 10),
        idCardIssueDate: (parsed.idCardIssueDate || prev.idCardIssueDate || "").slice(0, 10),
        permanentAddress: parsed.permanentAddress || prev.permanentAddress,
        currentAddress: parsed.permanentAddress || prev.currentAddress,
      }));
      setQrNote(`QR read: ${parsed.idCardNumber}${parsed.fullName ? ` · ${parsed.fullName}` : ""}`);
      toast.success("QR scanned and CCCD details filled in");
    } catch {
      setQrNote("Could not read the QR code. Please enter it manually.");
    }
  };

  const submitUpgrade = async (payload: Record<string, string>) => {
    setLoading(true);
    try {
      const res = await fetch("/api/user/upgrade-creator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "individual", ...payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error during upgrade");
      await update?.({ role: data.role });
      if (data.role === "CREATOR") {
        toast.success("Profile activated as Creator.");
        router.push("/dashboard/creator");
      } else {
        toast.success("Creator upgrade request sent. Waiting for admin approval.");
        router.push("/upgrade");
      }
      router.refresh();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const missing = [
      [formData.fullName, "Full name"], [formData.dateOfBirth, "Date of birth"], [formData.idCardNumber, "Citizen ID number"],
      [formData.idCardFrontImage, "CCCD front"], [formData.idCardBackImage, "CCCD back"],
      [formData.permanentAddress, "Permanent address"], [formData.currentAddress, "Current address"],
      [formData.phone, "Phone number"], [formData.email, "Email"],
    ].filter(([v]) => !v).map(([, n]) => n);
    if (missing.length) { toast.error(`Please fill in: ${missing.join(", ")}`); return; }
    await submitUpgrade(formData);
  };

  const handleExtrasSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.displayName && !formData.fullName) {
      toast.error("Enter the Creator display name");
      return;
    }
    await submitUpgrade({
      fullName: formData.fullName,
      displayName: formData.displayName,
      phone: formData.phone,
      email: formData.email,
      currentAddress: formData.currentAddress,
      bankAccount: formData.bankAccount,
      bankName: formData.bankName,
      bio: formData.bio,
      website: formData.website,
      taxCode: formData.taxCode,
    });
  };

  if (status === "loading" || !modeReady) {
    return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-emerald-700" /></div>;
  }

  const showWizard = ekycEnabled && !ekycDone && kycStatus !== "VERIFIED" && kycStatus !== "PENDING";
  const pending = (session?.user as any)?.role === "CREATOR_PENDING";

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-green-50/30 px-4 py-12">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="text-center">
          <h1 className="text-4xl font-black">Upgrade to Creator — individual</h1>
          <p className="mt-2 text-sm text-pgreen font-semibold">Signed up as an individual / household — no need to choose again.</p>
          <p className="mt-2 text-gray-600">
            {pending
              ? "Profile pending review. You can add more information if admin asks."
              : ekycEnabled
              ? showWizard
                ? "Complete e-identification to submit an upgrade request."
                : "Identity verified. Add your Creator details, then submit the request."
              : "Submit both sides of your ID card. Admin will review the upgrade."}
          </p>
        </div>

        {pending ? (
          <div className="rounded-3xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
            Current role: CREATOR_PENDING. The Upgrade to Creator button in the navigation becomes Creator profile until an admin approves it.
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
        ) : ekycEnabled ? (
          <form onSubmit={handleExtrasSubmit} className="space-y-6">
            <section className="rounded-3xl border bg-white p-8 space-y-4">
              <h2 className="flex items-center gap-2 text-2xl font-black"><User className="text-emerald-700" /> Creator info</h2>
              <p className="text-sm text-emerald-800">
                {kycStatus === "VERIFIED" ? "eKYC profile confirmed." : "eKYC profile submitted. Admin reviews it in parallel with the upgrade."}
              </p>
              <Input placeholder="Creator display name" value={formData.displayName} onChange={(e) => setFormData({ ...formData, displayName: e.target.value })} />
              <Input placeholder="Phone" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} />
              <div>
                <p className="mb-2 text-sm font-semibold">Current address</p>
                <StructuredAddressForm onValue={(value) => setFormData((prev) => ({ ...prev, currentAddress: value.line }))} />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <Input placeholder="Payout account number when the campaign ends" value={formData.bankAccount} onChange={(e) => setFormData({ ...formData, bankAccount: e.target.value })} />
                <Input placeholder="Payout bank" value={formData.bankName} onChange={(e) => setFormData({ ...formData, bankName: e.target.value })} />
              </div>
              <Input placeholder="Household / individual MST (if registered for tax)" value={formData.taxCode} onChange={(e) => setFormData({ ...formData, taxCode: e.target.value })} />
            </section>
            <Button type="submit" disabled={loading} className="h-14 w-full bg-emerald-700 text-lg font-bold hover:bg-emerald-800">
              {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : null}
              Submit upgrade request
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </form>
        ) : (
          <form onSubmit={handleManualSubmit} className="space-y-6">
            <section className="rounded-3xl border bg-white p-8 space-y-4">
              <h2 className="flex items-center gap-2 text-2xl font-black"><User className="text-emerald-700" /> Legal information</h2>
              {qrNote && <p className="text-sm text-emerald-800">{qrNote}</p>}
              <div className="grid gap-4 md:grid-cols-2">
                <Input placeholder="Legal name" value={formData.fullName} onChange={(e) => setFormData({ ...formData, fullName: e.target.value })} required />
                <Input type="date" value={formData.dateOfBirth} onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })} required />
                <select className="h-11 rounded-xl border-2 px-3" value={formData.idCardType} onChange={(e) => setFormData({ ...formData, idCardType: e.target.value })}>
                  <option value="CCCD">CCCD</option><option value="CMND">CMND</option><option value="PASSPORT">Passport</option>
                </select>
                <Input placeholder="12-digit citizen ID number" value={formData.idCardNumber} onChange={(e) => setFormData({ ...formData, idCardNumber: e.target.value })} required />
                <Input type="date" value={formData.idCardIssueDate} onChange={(e) => setFormData({ ...formData, idCardIssueDate: e.target.value })} />
                <Input placeholder="Place of issue" value={formData.idCardIssuePlace} onChange={(e) => setFormData({ ...formData, idCardIssuePlace: e.target.value })} />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <ImageUpload label="CCCD front *" value={formData.idCardFrontImage} onChange={(url) => setFormData({ ...formData, idCardFrontImage: url })} capture purpose="kyc" />
                <ImageUpload label="CCCD back * (with QR)" value={formData.idCardBackImage} onChange={(url) => setFormData({ ...formData, idCardBackImage: url })} onFile={scanBack} capture purpose="kyc" />
              </div>
            </section>
            <section className="rounded-3xl border bg-white p-8 space-y-4">
              <div>
                <p className="mb-2 text-sm font-semibold">Permanent address</p>
                <StructuredAddressForm onValue={(value) => setFormData((prev) => ({ ...prev, permanentAddress: value.line }))} />
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold">Current address</p>
                <StructuredAddressForm onValue={(value) => setFormData((prev) => ({ ...prev, currentAddress: value.line }))} />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <Input placeholder="Phone" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} required />
                <Input type="email" value={formData.email} disabled />
              </div>
              <Input placeholder="Creator display name" value={formData.displayName} onChange={(e) => setFormData({ ...formData, displayName: e.target.value })} />
              <Input placeholder="Household / individual MST (if registered for tax)" value={formData.taxCode} onChange={(e) => setFormData({ ...formData, taxCode: e.target.value })} />
              <Input placeholder="Account number" value={formData.bankAccount} onChange={(e) => setFormData({ ...formData, bankAccount: e.target.value })} />
              <Input placeholder="Bank" value={formData.bankName} onChange={(e) => setFormData({ ...formData, bankName: e.target.value })} />
            </section>
            <Button type="submit" disabled={loading} className="h-14 w-full bg-emerald-700 text-lg font-bold hover:bg-emerald-800">
              {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : null}
              Submit upgrade request
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
