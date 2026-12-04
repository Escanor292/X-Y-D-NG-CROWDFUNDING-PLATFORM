"use client";

import { useState } from "react";
import Link from "next/link";

export default function FeedbackPage() {
  const [category, setCategory] = useState("IDEA");
  const [message, setMessage] = useState("");
  const [pageUrl, setPageUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [sending, setSending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSending(true);
    setError(null);
    const response = await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category, message, pageUrl }),
    });
    const data = await response.json();
    setSending(false);
    if (!response.ok) {
      setError(data.error || "Could not send feedback");
      return;
    }
    setDone(true);
    setMessage("");
    setPageUrl("");
  }

  return (
    <main className="min-h-screen bg-cream px-6 pb-20 pt-28">
      <div className="mx-auto max-w-2xl">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-pgreen">Platform</p>
        <h1 className="mt-2 font-display text-4xl font-black text-dblue md:text-5xl">Feedback</h1>
        <p className="mt-3 text-gray-600">Send bugs, ideas, or unclear points so the platform can improve. This is not for reporting violations. Use the Report button for violations.</p>
        {done ? (
          <div className="mt-8 rounded-4xl bg-white p-6 shadow-sm">
            <h2 className="font-display text-2xl font-bold text-dblue">Feedback received</h2>
            <p className="mt-2 text-sm text-gray-600">Admin will review it on the management page. There is no automatic reply.</p>
            <button type="button" onClick={() => setDone(false)} className="mt-4 font-bold text-pgreen">Send another suggestion</button>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-8 space-y-4 rounded-4xl bg-white p-6 shadow-sm">
            <label className="block text-sm font-bold text-dblue">Type
              <select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-1 h-12 w-full rounded-2xl border border-gray-200 px-4">
                <option value="IDEA">Improvement idea</option>
                <option value="BUG">Error while using</option>
                <option value="OTHER">Something else</option>
              </select>
            </label>
            <label className="block text-sm font-bold text-dblue">Content
              <textarea value={message} onChange={(event) => setMessage(event.target.value)} className="mt-1 min-h-36 w-full rounded-2xl border border-gray-200 px-4 py-3" placeholder="What should the platform change or add?" />
            </label>
            <label className="block text-sm font-bold text-dblue">Related page, if any
              <input value={pageUrl} onChange={(event) => setPageUrl(event.target.value)} className="mt-1 h-12 w-full rounded-2xl border border-gray-200 px-4" placeholder="/campaigns" />
            </label>
            <button disabled={sending} className="h-12 rounded-2xl bg-gradient-to-r from-pgreen to-fgreen px-6 font-bold text-white disabled:opacity-60">
              {sending ? "Sending..." : "Send feedback"}
            </button>
            {error && <p className="text-sm font-medium text-red-600">{error}</p>}
            {error?.includes("log in") && <Link href="/auth/login?callbackUrl=/gop-y" className="block text-sm font-bold text-pgreen">Log in</Link>}
          </form>
        )}
      </div>
    </main>
  );
}
