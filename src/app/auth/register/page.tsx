"use client";

import { signIn } from "next-auth/react";
import { Globe, Sparkles, HeartHandshake, Users, Building2, User as UserIcon, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { pathAfterLogin } from "@/lib/post-login-path";
import { useBrandName } from "@/i18n";

function getSafeCallbackUrl(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  try {
    const parsed = new URL(value, "http://localhost");
    return parsed.origin === "http://localhost" ? value : "/";
  } catch {
    return "/";
  }
}

export default function RegisterPage() {
  const brandName = useBrandName();
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = useMemo(() => getSafeCallbackUrl(searchParams.get("callbackUrl")), [searchParams]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [accountType, setAccountType] = useState<"individual" | "organization">("individual");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [confirmAge16, setConfirmAge16] = useState(false);
  const [acceptMarketing, setAcceptMarketing] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!acceptedTerms) {
      setError("Vui lòng đồng ý với Điều khoản sử dụng và Chính sách bảo vệ dữ liệu cá nhân.");
      return;
    }
    if (!confirmAge16) {
      setError("Vui lòng xác nhận bạn từ đủ 16 tuổi trở lên (hoặc có sự đồng ý của người giám hộ hợp pháp).");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Confirmation password does not match");
      return;
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          isOrganization: accountType === "organization",
          acceptTerms: true,
          confirmAge16: true,
          acceptMarketing,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Sign-up failed");
      }

      const result = await signIn("credentials", {
        email: formData.email,
        password: formData.password,
        redirect: false,
      });

      if (result?.error) {
        setError("Sign-up succeeded, but log-in failed. Please log in manually.");
        setTimeout(() => router.replace(`/auth/login?callbackUrl=${encodeURIComponent(callbackUrl)}`), 2000);
      } else {
        try {
          sessionStorage.setItem("tutefund:just-logged-in", "1");
        } catch {
          // A private session may block storage.
        }
        window.location.assign(await pathAfterLogin(callbackUrl));
        return;
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="page-canvas min-h-screen flex items-center justify-center px-4 py-24 relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div
          className="absolute -top-20 -left-20 w-[40rem] h-[40rem] bg-pgreen/10 rounded-full blur-[120px] opacity-60"
          style={{ animation: "pulse 15s ease-in-out infinite" }}
        />
        <div
          className="absolute -bottom-40 -right-20 w-[50rem] h-[50rem] bg-tblue/10 rounded-full blur-[150px] opacity-40"
          style={{ animation: "pulse 20s ease-in-out 2s infinite" }}
        />
      </div>

      <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
        <div className="hidden lg:block space-y-8 animate-fade-in-up">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-fgreen/10 text-pgreen rounded-full text-xs font-black uppercase tracking-widest border border-fgreen/20">
            <Sparkles size={14} className="text-fgreen" />
            Join the community
          </div>
          <h1 className="font-display text-6xl font-black text-gray-900 tracking-tight leading-[1.1]">
            Open a campaign
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-pgreen via-fgreen to-tblue mt-2">
              Get paid after delivery
            </span>
          </h1>
          <p className="text-xl text-gray-600 font-medium leading-relaxed max-w-lg">
            Backers transfer into the platform escrow account. The team reconciles each transfer, and the creator withdraws once the reward is delivered.
          </p>
          <div className="grid grid-cols-2 gap-6 pt-8">
            <div className="glass-morphism p-6 rounded-3xl border border-white/20">
              <div className="w-12 h-12 bg-pgreen/10 rounded-2xl flex items-center justify-center text-pgreen mb-4">
                <Users size={24} />
              </div>
              <div className="text-2xl font-black text-gray-900 mb-1">KYC</div>
              <div className="text-xs text-gray-500 font-bold uppercase tracking-wider">Before public</div>
            </div>
            <div className="glass-morphism p-6 rounded-3xl border border-white/20">
              <div className="w-12 h-12 bg-fgreen/10 rounded-2xl flex items-center justify-center text-fgreen mb-4">
                <HeartHandshake size={24} />
              </div>
              <div className="text-2xl font-black text-gray-900 mb-1">7 days</div>
              <div className="text-xs text-gray-500 font-bold uppercase tracking-wider">Protection window</div>
            </div>
          </div>
        </div>

        <div className="w-full max-w-md mx-auto lg:mx-0 animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
          <div className="glass-morphism p-10 rounded-6xl border border-white/20 shadow-premium">
            <div className="text-center mb-10">
              <h2 className="font-display text-4xl font-black text-gray-900 mb-3 tracking-tight leading-[1.3]">Create account</h2>
              <p className="text-gray-600 font-medium">Create an account to open a campaign or back one.</p>
            </div>

            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => setAccountType("individual")} className={`p-4 rounded-2xl border-2 transition-all ${accountType === "individual" ? "border-pgreen bg-pgreen/5" : "border-gray-200 hover:border-gray-300"}`}>
                  <UserIcon size={24} className={`mx-auto mb-2 ${accountType === "individual" ? "text-pgreen" : "text-gray-400"}`} />
                  <div className={`text-sm font-bold ${accountType === "individual" ? "text-pgreen" : "text-gray-600"}`}>Individual</div>
                </button>
                <button type="button" onClick={() => setAccountType("organization")} className={`p-4 rounded-2xl border-2 transition-all ${accountType === "organization" ? "border-pgreen bg-pgreen/5" : "border-gray-200 hover:border-gray-300"}`}>
                  <Building2 size={24} className={`mx-auto mb-2 ${accountType === "organization" ? "text-pgreen" : "text-gray-400"}`} />
                  <div className={`text-sm font-bold ${accountType === "organization" ? "text-pgreen" : "text-gray-600"}`}>Organization</div>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <input id="name" type="text" placeholder={accountType === "organization" ? "Organization name" : "Full name"} value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required className="w-full h-14 px-4 rounded-2xl border-2 border-gray-200 focus:border-pgreen focus:outline-none transition-colors" />
                <input id="email" type="email" placeholder="Email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required className="w-full h-14 px-4 rounded-2xl border-2 border-gray-200 focus:border-pgreen focus:outline-none transition-colors" />
                <div className="relative">
                  <input id="password" type={showPassword ? "text" : "password"} placeholder="Password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} required minLength={6} className="w-full h-14 px-4 pr-12 rounded-2xl border-2 border-gray-200 focus:border-pgreen focus:outline-none transition-colors" />
                  <button type="button" onClick={() => setShowPassword((prev) => !prev)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl p-2 text-gray-400 transition hover:bg-pgreen/10 hover:text-pgreen focus:outline-none focus-visible:ring-2 focus-visible:ring-pgreen/30" aria-label={showPassword ? "Hide password" : "Show password"}>
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                <div className="relative">
                  <input id="confirmPassword" type={showConfirmPassword ? "text" : "password"} placeholder="Confirm password" value={formData.confirmPassword} onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })} required minLength={6} className="w-full h-14 px-4 pr-12 rounded-2xl border-2 border-gray-200 focus:border-pgreen focus:outline-none transition-colors" />
                  <button type="button" onClick={() => setShowConfirmPassword((prev) => !prev)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl p-2 text-gray-400 transition hover:bg-pgreen/10 hover:text-pgreen focus:outline-none focus-visible:ring-2 focus-visible:ring-pgreen/30" aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirmation password"}>
                    {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>

                <div className="space-y-2.5 rounded-2xl border border-gray-100 bg-gray-50/70 p-3.5">
                  <label className="flex items-start gap-3 text-xs text-gray-700 leading-relaxed cursor-pointer">
                    <input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-gray-300 text-pgreen focus:ring-pgreen" />
                    <span>
                      Tôi đồng ý với{" "}
                      <Link href="/policy/terms" target="_blank" className="text-pgreen hover:underline font-semibold">Điều khoản sử dụng</Link>
                      {" và "}
                      <Link href="/policy/privacy" target="_blank" className="text-pgreen hover:underline font-semibold">Chính sách Bảo vệ Dữ liệu Cá nhân</Link>
                      {" "}(Luật 91/2025/QH15) cho mục đích tạo và vận hành tài khoản. <span className="text-red-500">*</span>
                    </span>
                  </label>
                  <label className="flex items-start gap-3 text-xs text-gray-700 leading-relaxed cursor-pointer">
                    <input type="checkbox" checked={confirmAge16} onChange={(e) => setConfirmAge16(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-gray-300 text-pgreen focus:ring-pgreen" />
                    <span>
                      Tôi xác nhận từ đủ 16 tuổi trở lên (hoặc có sự đồng ý của cha mẹ/người giám hộ hợp pháp). <span className="text-red-500">*</span>
                    </span>
                  </label>
                  <label className="flex items-start gap-3 text-xs text-gray-500 leading-relaxed cursor-pointer">
                    <input type="checkbox" checked={acceptMarketing} onChange={(e) => setAcceptMarketing(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-gray-300 text-pgreen focus:ring-pgreen" />
                    <span>
                      (Tùy chọn) Tôi đồng ý nhận email thông báo chiến dịch nổi bật và bản tin từ {brandName}. Có thể rút đồng ý bất cứ lúc nào.
                    </span>
                  </label>
                </div>

                {error && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-red-600 text-sm font-medium">{error}</div>
                )}

                <button type="submit" disabled={isLoading} className="w-full h-14 bg-gradient-to-r from-pgreen to-fgreen hover:from-pgreen/90 hover:to-fgreen/90 text-white rounded-2xl font-bold transition-all hover:shadow-lg hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed">
                  {isLoading ? "Processing..." : "Sign up"}
                </button>
              </form>

              <div className="relative my-8">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-200" /></div>
                <div className="relative flex justify-center">
                  <span className="bg-white px-4 text-xs font-black text-gray-400 uppercase tracking-widest">Or</span>
                </div>
              </div>

              <button
                onClick={() => {
                  if (!acceptedTerms || !confirmAge16) {
                    setError("Vui lòng tích đồng ý Điều khoản, Chính sách bảo mật và xác nhận độ tuổi trước khi đăng ký bằng Google.");
                    return;
                  }
                  signIn("google", { callbackUrl });
                }}
                disabled={!acceptedTerms || !confirmAge16}
                className="w-full h-14 bg-white hover:bg-gray-50 border-2 border-gray-200 rounded-2xl font-bold text-gray-900 flex items-center justify-center gap-3 transition-all hover:shadow-lg hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Globe size={20} className="text-blue-600" />
                Sign up with Google
              </button>

              <div className="text-center">
                <p className="text-sm text-gray-600 font-medium">
                  Already have an account?{" "}
                  <Link href={`/auth/login?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="text-pgreen font-black hover:text-fgreen transition-colors underline decoration-2 underline-offset-4">
                    Log in now
                  </Link>
                </p>
              </div>
            </div>
          </div>

          <div className="lg:hidden grid grid-cols-2 gap-4 mt-8">
            <div className="glass-morphism p-6 rounded-2xl border border-white/20 text-center">
              <div className="text-2xl font-black text-gray-900 mb-1">KYC</div>
              <div className="text-xs text-gray-500 font-bold uppercase tracking-wider">Before public</div>
            </div>
            <div className="glass-morphism p-6 rounded-2xl border border-white/20 text-center">
              <div className="text-2xl font-black text-gray-900 mb-1">7 days</div>
              <div className="text-xs text-gray-500 font-bold uppercase tracking-wider">Protection window</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
