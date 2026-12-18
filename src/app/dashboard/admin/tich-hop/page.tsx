"use client";

import { useEffect, useState } from "react";
import { Loader2, Save, Settings } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { SecretKeyInput } from "@/components/ui/secret-key-input";
import { Button } from "@/components/ui/button";
import type { IntegrationSettings } from "@/lib/integration-settings";

const EMPTY: IntegrationSettings = {
  cloudinaryCloudName: "",
  cloudinaryApiKey: "",
  cloudinaryApiSecret: "",
  resendApiKey: "",
  resendFromEmail: "",
  emailFrom: "",
  securityAlertEmail: "",
  gmailSmtpUser: "",
  gmailSmtpAppPassword: "",
  escrowBankName: "Vietcombank",
  escrowBankBin: "970436",
  escrowAccountNumber: "",
  escrowAccountHolder: "",
  escrowBankBranch: "",
  platformLegalName: "",
  platformLegalAddress: "",
  platformTaxCode: "",
  platformPhone: "",
  platformInvoiceSymbol: "1C26TTF",
  shopeeWebhookSecret: "",
  cronSecret: "",
  cartGroupSettleLegacy: false,
  aiBsPublicUrl: "https://ai-bs.vercel.app",
  assistantTelemetryReadKey: "",
  ekycProvider: "",
  ekycPassScore: 80,
  ekycReviewScore: 60,
  ekycAutoVerify: true,
  fptEkycBaseUrl: "",
  fptEkycApiKey: "",
  vnptEkycBaseUrl: "",
  vnptEkycClientId: "",
  vnptEkycClientSecret: "",
  vneidApiBaseUrl: "",
  vneidApiKey: "",
  sepayWebhookApiKey: "",
  sepayApiToken: "",
  sepayBankAccountId: "",
  sepayRefundEnabled: false,
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-4xl border border-gray-100 bg-white p-8 shadow-sm space-y-4">
      <div className="text-lg font-black text-gray-900">{title}</div>
      {children}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-xs font-bold uppercase tracking-wider text-gray-400">
      {label}
      <div className="mt-2">{children}</div>
    </label>
  );
}

export default function AdminIntegrationPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<IntegrationSettings>(EMPTY);

  useEffect(() => {
    fetch("/api/admin/integration-settings")
      .then((r) => r.json())
      .then((data) => {
        if (data?.settings) setSettings({ ...EMPTY, ...data.settings });
      })
      .catch(() => toast.error("Could not load integration settings"))
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/integration-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      if (data?.settings) setSettings({ ...EMPTY, ...data.settings });
      toast.success("Integration settings saved");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const set = (patch: Partial<IntegrationSettings>) => setSettings((s) => ({ ...s, ...patch }));

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50/50 px-6 py-12 flex items-center gap-2 text-gray-400">
        <Loader2 className="h-5 w-5 animate-spin" /> Loading...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 px-6 py-12">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1 text-[0.625rem] font-black uppercase tracking-widest text-gray-500">
              <Settings size={12} /> Integration settings
            </div>
            <h1 className="text-4xl font-black tracking-tight text-gray-900">Tích hợp & thông tin pháp nhân</h1>
            <p className="mt-2 text-gray-500">Giá trị lưu trong cơ sở dữ liệu, ưu tiên hơn biến môi trường. Để trống sẽ dùng giá trị từ .env.</p>
          </div>
          <Button onClick={save} disabled={saving} className="h-11 bg-emerald-700 hover:bg-emerald-800">
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Lưu tất cả
          </Button>
        </div>

        <Section title="Cloudinary (upload ảnh/video)">
          <Field label="Cloud name"><Input value={settings.cloudinaryCloudName} onChange={(e) => set({ cloudinaryCloudName: e.target.value })} className="h-11" /></Field>
          <Field label="API key"><SecretKeyInput value={settings.cloudinaryApiKey} onChange={(e) => set({ cloudinaryApiKey: e.target.value })} className="h-11" /></Field>
          <Field label="API secret"><SecretKeyInput value={settings.cloudinaryApiSecret} onChange={(e) => set({ cloudinaryApiSecret: e.target.value })} className="h-11" /></Field>
        </Section>

        <Section title="Email (Resend)">
          <Field label="Resend API key"><SecretKeyInput value={settings.resendApiKey} onChange={(e) => set({ resendApiKey: e.target.value })} className="h-11" /></Field>
          <Field label="Resend from email"><Input value={settings.resendFromEmail} onChange={(e) => set({ resendFromEmail: e.target.value })} className="h-11" placeholder="onboarding@resend.dev" /></Field>
          <Field label="Email from (fallback)"><Input value={settings.emailFrom} onChange={(e) => set({ emailFrom: e.target.value })} className="h-11" /></Field>
          <Field label="Email nhận cảnh báo bảo mật (Security / DPO)"><Input type="email" value={settings.securityAlertEmail} onChange={(e) => set({ securityAlertEmail: e.target.value })} className="h-11" placeholder="security@fund.fitlhu.com" /></Field>
        </Section>

        <Section title="Email (Gmail SMTP - tạm thời)">
          <p className="text-xs text-gray-500">Dùng khi chưa verify domain Resend. Cần bật xác minh 2 bước trong Google Account và tạo App Password 16 ký tự.</p>
          <Field label="Gmail SMTP user"><Input value={settings.gmailSmtpUser} onChange={(e) => set({ gmailSmtpUser: e.target.value })} className="h-11" placeholder="tutefund@gmail.com" /></Field>
          <Field label="Gmail SMTP app password"><SecretKeyInput value={settings.gmailSmtpAppPassword} onChange={(e) => set({ gmailSmtpAppPassword: e.target.value })} className="h-11" /></Field>
        </Section>

        <Section title="Tài khoản escrow (nhận tiền người back)">
          <Field label="Tên ngân hàng"><Input value={settings.escrowBankName} onChange={(e) => set({ escrowBankName: e.target.value })} className="h-11" /></Field>
          <Field label="BIN ngân hàng"><Input value={settings.escrowBankBin} onChange={(e) => set({ escrowBankBin: e.target.value })} className="h-11" /></Field>
          <Field label="Số tài khoản"><Input value={settings.escrowAccountNumber} onChange={(e) => set({ escrowAccountNumber: e.target.value })} className="h-11" /></Field>
          <Field label="Chủ tài khoản"><Input value={settings.escrowAccountHolder} onChange={(e) => set({ escrowAccountHolder: e.target.value })} className="h-11" /></Field>
          <Field label="Chi nhánh"><Input value={settings.escrowBankBranch} onChange={(e) => set({ escrowBankBranch: e.target.value })} className="h-11" /></Field>
        </Section>

        <Section title="Thông tin pháp nhân / hóa đơn">
          <Field label="Tên công ty"><Input value={settings.platformLegalName} onChange={(e) => set({ platformLegalName: e.target.value })} className="h-11" /></Field>
          <Field label="Địa chỉ"><Input value={settings.platformLegalAddress} onChange={(e) => set({ platformLegalAddress: e.target.value })} className="h-11" /></Field>
          <Field label="Mã số thuế"><Input value={settings.platformTaxCode} onChange={(e) => set({ platformTaxCode: e.target.value })} className="h-11" /></Field>
          <Field label="Số điện thoại"><Input value={settings.platformPhone} onChange={(e) => set({ platformPhone: e.target.value })} className="h-11" /></Field>
          <Field label="Ký hiệu hóa đơn"><Input value={settings.platformInvoiceSymbol} onChange={(e) => set({ platformInvoiceSymbol: e.target.value })} className="h-11" /></Field>
        </Section>

        <Section title="Webhook & cron">
          <Field label="Shopee webhook secret"><SecretKeyInput value={settings.shopeeWebhookSecret} onChange={(e) => set({ shopeeWebhookSecret: e.target.value })} className="h-11" /></Field>
          <Field label="Cron secret"><SecretKeyInput value={settings.cronSecret} onChange={(e) => set({ cronSecret: e.target.value })} className="h-11" /></Field>
        </Section>

        <Section title="Cờ tính năng">
          <label className="flex items-center gap-3 text-sm font-semibold text-gray-800">
            <input type="checkbox" checked={settings.cartGroupSettleLegacy} onChange={(e) => set({ cartGroupSettleLegacy: e.target.checked })} />
            Cart group settle legacy mode
          </label>
          <label className="flex items-center gap-3 text-sm font-semibold text-gray-800">
            <input type="checkbox" checked={settings.sepayRefundEnabled} onChange={(e) => set({ sepayRefundEnabled: e.target.checked })} />
            SePay refund enabled
          </label>
          <label className="flex items-center gap-3 text-sm font-semibold text-gray-800">
            <input type="checkbox" checked={settings.ekycAutoVerify} onChange={(e) => set({ ekycAutoVerify: e.target.checked })} />
            eKYC auto verify
          </label>
        </Section>

        <Section title="AI backend">
          <Field label="AI_BS public URL"><Input value={settings.aiBsPublicUrl} onChange={(e) => set({ aiBsPublicUrl: e.target.value })} className="h-11" /></Field>
          <Field label="Assistant telemetry read key"><SecretKeyInput value={settings.assistantTelemetryReadKey} onChange={(e) => set({ assistantTelemetryReadKey: e.target.value })} className="h-11" /></Field>
        </Section>

        <Section title="eKYC nhà cung cấp">
          <Field label="Provider"><Input value={settings.ekycProvider} onChange={(e) => set({ ekycProvider: e.target.value })} className="h-11" placeholder="fpt / vnpt / vneid" /></Field>
          <Field label="Pass score"><Input type="number" value={settings.ekycPassScore} onChange={(e) => set({ ekycPassScore: Number(e.target.value) })} className="h-11" /></Field>
          <Field label="Review score"><Input type="number" value={settings.ekycReviewScore} onChange={(e) => set({ ekycReviewScore: Number(e.target.value) })} className="h-11" /></Field>
          <Field label="FPT base URL"><Input value={settings.fptEkycBaseUrl} onChange={(e) => set({ fptEkycBaseUrl: e.target.value })} className="h-11" /></Field>
          <Field label="FPT API key"><SecretKeyInput value={settings.fptEkycApiKey} onChange={(e) => set({ fptEkycApiKey: e.target.value })} className="h-11" /></Field>
          <Field label="VNPT base URL"><Input value={settings.vnptEkycBaseUrl} onChange={(e) => set({ vnptEkycBaseUrl: e.target.value })} className="h-11" /></Field>
          <Field label="VNPT client id"><SecretKeyInput value={settings.vnptEkycClientId} onChange={(e) => set({ vnptEkycClientId: e.target.value })} className="h-11" /></Field>
          <Field label="VNPT client secret"><SecretKeyInput value={settings.vnptEkycClientSecret} onChange={(e) => set({ vnptEkycClientSecret: e.target.value })} className="h-11" /></Field>
          <Field label="VNEID base URL"><Input value={settings.vneidApiBaseUrl} onChange={(e) => set({ vneidApiBaseUrl: e.target.value })} className="h-11" /></Field>
          <Field label="VNEID API key"><SecretKeyInput value={settings.vneidApiKey} onChange={(e) => set({ vneidApiKey: e.target.value })} className="h-11" /></Field>
        </Section>

        <Section title="SePay">
          <Field label="Webhook API key"><SecretKeyInput value={settings.sepayWebhookApiKey} onChange={(e) => set({ sepayWebhookApiKey: e.target.value })} className="h-11" /></Field>
          <Field label="API token"><SecretKeyInput value={settings.sepayApiToken} onChange={(e) => set({ sepayApiToken: e.target.value })} className="h-11" /></Field>
          <Field label="Bank account id"><Input value={settings.sepayBankAccountId} onChange={(e) => set({ sepayBankAccountId: e.target.value })} className="h-11" /></Field>
        </Section>

        <div className="flex justify-end">
          <Button onClick={save} disabled={saving} className="h-11 bg-emerald-700 hover:bg-emerald-800">
            {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Lưu tất cả
          </Button>
        </div>
      </div>
    </div>
  );
}
