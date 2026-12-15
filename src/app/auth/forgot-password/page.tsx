"use client";

import Link from "next/link";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, KeyRound, Loader2, Mail, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBrandName } from "@/i18n";

type SimulatedMail = {
  to: string;
  from: string;
  subject: string;
  resetUrl: string;
};

function ForgotPasswordContent() {
  const brandName = useBrandName();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");

  useEffect(() => {
    const emailParam = searchParams.get("email");
    if (emailParam) {
      setEmail(emailParam);
    }
  }, [searchParams]);
  const [message, setMessage] = useState("");
  const [debugResetUrl, setDebugResetUrl] = useState("");
  const [simulatedMail, setSimulatedMail] = useState<SimulatedMail | null>(null);
  const [gmailOpen, setGmailOpen] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    setDebugResetUrl("");
    setSimulatedMail(null);
    setGmailOpen(false);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Please check your email again.");
        return;
      }
      setMessage(data.message);
      if (data.debugResetUrl) setDebugResetUrl(data.debugResetUrl);
      if (data.simulation && data.simulatedMail?.resetUrl) setSimulatedMail(data.simulatedMail);
    } catch {
      setError("Could not send the request right now. Please try again later.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-16 bg-gradient-to-b from-cream via-[#f0f8f4] to-cream">
      <section className="w-full max-w-md">
        <Link href="/auth/login" className="inline-flex items-center gap-2 mb-8 text-sm font-semibold text-gray-600 hover:text-pgreen transition-colors">
          <ArrowLeft size={17} /> Back to sign in
        </Link>
        <div className="glass rounded-3xl p-8 shadow-xl border border-white/60">
          <div className="w-14 h-14 rounded-2xl bg-pgreen/10 text-pgreen flex items-center justify-center mb-6">
            <KeyRound size={28} />
          </div>
          <h1 className="font-display text-3xl font-extrabold text-dblue">Forgot password?</h1>
          <p className="mt-3 text-sm leading-6 text-gray-600">
            Enter the account email. If it exists, you will get a password-reset link that is valid for 30 minutes.
          </p>

          {message && (
            <div className="mt-6 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
              <div className="flex items-start gap-2">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
                <span>{message}</span>
              </div>
              {simulatedMail && (
                <Button
                  type="button"
                  onClick={() => setGmailOpen(true)}
                  className="mt-3 h-10 rounded-xl bg-white text-dblue border border-green-200 hover:bg-green-100"
                >
                  <Mail size={16} className="mr-2" /> Open Gmail
                </Button>
              )}
              {debugResetUrl && !simulatedMail && (
                <Link href={debugResetUrl} className="mt-3 block break-all font-semibold underline">
                  Open the development test link
                </Link>
              )}
            </div>
          )}
          {error && <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">{error}</div>}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="forgot-email" className="mb-1.5 block text-sm font-semibold text-dblue">Email</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <Input
                  id="forgot-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="email@example.com"
                  required
                  autoComplete="email"
                  className="h-12 rounded-2xl border border-gray-200 pl-12"
                />
              </div>
            </div>
            <Button type="submit" disabled={loading} className="h-12 w-full rounded-2xl gradient-green font-bold text-white">
              {loading ? <><Loader2 className="mr-2 animate-spin" size={18} /> Sending...</> : "Send password reset link"}
            </Button>
          </form>
        </div>
      </section>

      {gmailOpen && simulatedMail && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4" onClick={() => setGmailOpen(false)}>
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b px-4 py-3">
              <div className="flex items-center gap-2 font-semibold text-[#202124]">
                <span className="text-xl">M</span>
                <span>Gmail</span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[0.625rem] font-bold uppercase tracking-wide text-amber-800">Simulation</span>
              </div>
              <button type="button" onClick={() => setGmailOpen(false)} className="rounded-full p-1 text-gray-500 hover:bg-gray-100" aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <div className="border-b bg-[#f6f8fc] px-4 py-3">
              <p className="text-xs text-gray-500">Inbox</p>
              <p className="mt-1 text-sm font-semibold text-[#202124]">{simulatedMail.subject}</p>
            </div>
            <div className="px-4 py-4 text-sm text-[#202124]">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{simulatedMail.from}</p>
                  <p className="text-xs text-gray-500">to {simulatedMail.to}</p>
                </div>
                <p className="text-xs text-gray-400">just now</p>
              </div>
              <p>Hello,</p>
              <p className="mt-2">You requested a {brandName} password reset. The link is valid for 30 minutes and can be used only once.</p>
              <Link
                href={simulatedMail.resetUrl}
                className="mt-4 inline-flex h-10 items-center rounded-full bg-[#1a73e8] px-4 text-sm font-semibold text-white"
              >
                Reset password
              </Link>
              <p className="mt-4 text-xs text-gray-500">This is a simulated inbox. Real Gmail will not receive this email.</p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function ForgotPasswordPage() {
  return (
    <Suspense fallback={<main className="min-h-screen flex items-center justify-center bg-cream"><Loader2 className="animate-spin text-pgreen" /></main>}>
      <ForgotPasswordContent />
    </Suspense>
  );
}
