"use client";

import { useState } from "react";
import { Building2, Landmark, Check, Save } from "lucide-react";
import { useBrandName } from "@/i18n";

export function SettingsApp() {
  const brandName = useBrandName();
  const [tradeName, setTradeName] = useState(`Household business / ${brandName} company`);
  const [taxCode, setTaxCode] = useState("0318452201");
  const [address, setAddress] = useState("12 Nguyễn Văn Thủ, Đa Kao, District 1, Ho Chi Minh City");
  const [bankName, setBankName] = useState("Vietcombank");
  const [bankAccount, setBankAccount] = useState("0000000001");
  const [bankOwner, setBankOwner] = useState("CONG TY TUTE FUND");
  const [vatRate, setVatRate] = useState("8");
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="p-4 md:p-6 max-w-4xl space-y-6">
      <div className="pb-3 border-b border-gray-200 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-gray-900 tracking-tight">
            Odoo ERP system settings
          </h1>
          <p className="text-xs text-gray-500">
            Legal entity details, the VietQR escrow account, and the tax rate
          </p>
        </div>
        <button
          onClick={handleSave}
          className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-pgreen to-fgreen hover:opacity-95 text-white text-xs font-bold shadow transition"
        >
          {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          <span>{saved ? "Settings saved" : "Save changes"}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Company Profile */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-gray-100 font-bold text-sm text-gray-900">
            <Building2 className="h-4 w-4 text-pgreen" />
            <span>Business / Organization profile</span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-gray-700 font-medium mb-1">
                Organization / household business name:
              </label>
              <input
                type="text"
                value={tradeName}
                onChange={(e) => setTradeName(e.target.value)}
                className="w-full h-8 px-2.5 rounded-lg border border-gray-300 text-xs text-gray-900"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-1">
                Tax ID:
              </label>
              <input
                type="text"
                value={taxCode}
                onChange={(e) => setTaxCode(e.target.value)}
                className="w-full h-8 px-2.5 rounded-lg border border-gray-300 text-xs text-gray-900"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-1">
                Registered address:
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full h-8 px-2.5 rounded-lg border border-gray-300 text-xs text-gray-900"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-1">
                VAT rate applied (%):
              </label>
              <input
                type="number"
                value={vatRate}
                onChange={(e) => setVatRate(e.target.value)}
                className="w-24 h-8 px-2.5 rounded-lg border border-gray-300 text-xs text-gray-900"
              />
            </div>
          </div>
        </div>

        {/* Bank & VietQR Escrow Account */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-gray-100 font-bold text-sm text-gray-900">
            <Landmark className="h-4 w-4 text-pgreen" />
            <span>Bank account for VietQR (Escrow)</span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block text-gray-700 font-medium mb-1">
                Receiving bank:
              </label>
              <input
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full h-8 px-2.5 rounded-lg border border-gray-300 text-xs text-gray-900"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-1">
                Bank account number:
              </label>
              <input
                type="text"
                value={bankAccount}
                onChange={(e) => setBankAccount(e.target.value)}
                className="w-full h-8 px-2.5 rounded-lg border border-gray-300 font-mono text-xs text-gray-900"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-medium mb-1">
                Account holder name:
              </label>
              <input
                type="text"
                value={bankOwner}
                onChange={(e) => setBankOwner(e.target.value)}
                className="w-full h-8 px-2.5 rounded-lg border border-gray-300 text-xs text-gray-900 uppercase font-semibold"
              />
            </div>

            <div className="p-3 bg-emerald-50 rounded-lg border border-emerald-100 text-[0.6875rem] text-pgreen leading-relaxed">
              This account is used to generate a dynamic VietQR code for POS counter payments and every support pledge on the platform.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
