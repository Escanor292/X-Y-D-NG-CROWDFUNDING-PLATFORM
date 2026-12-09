"use client";

import { signIn } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { Globe, Lock, Mail, AlertCircle, Loader2 } from "lucide-react";
import LeafIcon from "@/components/shared/LeafIcon";
import { pathAfterLogin } from "@/lib/post-login-path";
import Link from "next/link";

function getSafeCallbackUrl(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return "/";
  try {
    const parsed = new URL(value, "http://localhost");
    return parsed.origin === "http://localhost" ? value : "/";
  } catch {
    return "/";
  }
}

export default function LoginPage() {
  const searchParams = useSearchParams();
  const callbackUrl = useMemo(() => getSafeCallbackUrl(searchParams.get("callbackUrl")), [searchParams]);
  const queryError = searchParams.get("error");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [acceptedGoogleTerms, setAcceptedGoogleTerms] = useState(false);

  useEffect(() => {
    if (!queryError) return;
    if (queryError === "CredentialsSignin") {
      setError("Incorrect email or password.");
    } else if (queryError === "AccessDenied") {
      setError("This account is not allowed to log in.");
    } else {
      setError("Could not log in. Please try again.");
    }
  }, [queryError]);

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError("Incorrect email or password.");
        setLoading(false);
        return;
      }

      try {
        sessionStorage.setItem("tutefund:just-logged-in", "1");
      } catch {
        // A private session may block storage. Still continue to the page.
      }
      // Do a full reload so SessionProvider reads the cookie that was just set. router.replace does not.
      window.location.assign(await pathAfterLogin(callbackUrl));
    } catch (err) {
      setError("A system error occurred.");
      setLoading(false);
    }
  };

  return (
    <div className="page-canvas min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
      {/* Decorative background */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div
          className="absolute top-10 left-[5%] w-96 h-96 bg-gradient-to-br from-fgreen/20 via-fgreen/8 to-transparent rounded-full blur-3xl opacity-70"
          style={{ animation: 'pulse 8s ease-in-out infinite' }}
        />
        <div
          className="absolute top-32 right-[8%] w-80 h-80 bg-gradient-to-tl from-tblue/15 via-transparent to-transparent rounded-full blur-3xl opacity-60"
          style={{ animation: 'pulse 10s ease-in-out 2s infinite' }}
        />
        <div
          className="absolute bottom-10 left-[20%] w-[30rem] h-[30rem] bg-gradient-to-tr from-pgreen/10 to-transparent rounded-full blur-[100px] opacity-40"
          style={{ animation: 'pulse 12s ease-in-out 1s infinite' }}
        />
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Title Only */}
        <div className="text-center mb-10">
          <h1 className="font-display font-extrabold text-4xl text-dblue mb-3 tracking-tight">Welcome back</h1>
          <p className="text-gray-500 font-medium">Log in to your account</p>
        </div>

        {/* Form Card */}
        <div className="glass rounded-3xl p-8 shadow-xl">
          <form onSubmit={handleEmailLogin} className="space-y-5">
            {error && (
              <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 text-sm font-semibold slide-up">
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-semibold text-dblue mb-1.5">
                  Email
                </label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-pgreen transition" size={18} />
                  <Input
                    id="email"
                    type="email"
                    placeholder="email@example.com"
                    className="pl-12 h-12 glass border border-gray-200 rounded-2xl focus:ring-2 focus:ring-pgreen focus:border-transparent transition-all font-medium"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-semibold text-dblue mb-1.5">
                  Password
                </label>
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-pgreen transition z-10" size={18} />
                  <PasswordInput
                    id="password"
                    placeholder="••••••••"
                    className="pl-12 h-12 glass border border-gray-200 rounded-2xl focus:ring-2 focus:ring-pgreen focus:border-transparent transition-all font-medium"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="mt-2 text-right">
                <Link
                  href={`/auth/forgot-password${email.trim() ? `?email=${encodeURIComponent(email.trim())}` : ""}`}
                  className="text-sm font-semibold text-pgreen hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full h-12 gradient-green text-white font-bold rounded-2xl hover:shadow-xl hover:shadow-green-200 transition-all active:scale-95"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin mr-2" size={18} />
                  Signing in...
                </>
              ) : (
                "Log in"
              )}
            </Button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-gray-200" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-4 text-gray-400 font-semibold tracking-wider">Or</span>
            </div>
          </div>

          <label className="mb-3 flex items-start gap-2.5 text-xs text-gray-600 leading-relaxed cursor-pointer">
            <input
              type="checkbox"
              checked={acceptedGoogleTerms}
              onChange={(e) => setAcceptedGoogleTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-pgreen focus:ring-pgreen"
            />
            <span>
              Tôi đồng ý với{" "}
              <Link href="/policy/terms" target="_blank" className="text-pgreen font-semibold hover:underline">Điều khoản sử dụng</Link>
              {" và "}
              <Link href="/policy/privacy" target="_blank" className="text-pgreen font-semibold hover:underline">Chính sách Bảo vệ Dữ liệu Cá nhân</Link>
              {" "}(Luật 91/2025/QH15) khi tiếp tục bằng Google.
            </span>
          </label>

          <Button
            variant="outline"
            disabled={!acceptedGoogleTerms}
            className="w-full h-12 flex items-center justify-center gap-3 glass border border-gray-200 rounded-2xl font-semibold text-gray-700 hover:border-pgreen hover:text-pgreen transition-all disabled:opacity-50"
            onClick={() => {
              if (!acceptedGoogleTerms) {
                setError("Vui lòng tích đồng ý Điều khoản & Chính sách bảo mật trước khi tiếp tục bằng Google.");
                return;
              }
              signIn("google", { callbackUrl });
            }}
          >
            <Globe className="h-5 w-5" />
            Continue with Google
          </Button>

          <p className="text-center text-sm text-gray-500 mt-6">
            Don't have an account yet?{" "}
            <a href={`/auth/register?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="text-pgreen font-semibold hover:underline">
              Sign up for free
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
