"use client";

import { useEffect, useState } from "react";
import { Check, Globe, LayoutTemplate, Link2, Loader2, Save, Trash2 } from "lucide-react";
import type { ProfileCustomizationConfig } from "@/lib/profile-customization";
import { toast } from "sonner";

type Template = {
  id: string;
  slug: string;
  title: string;
  description: string;
  visibility: "PRIVATE" | "UNLISTED" | "PUBLIC";
  status: string;
  useCount: number;
  authorName?: string;
  config: ProfileCustomizationConfig;
};

const STATUS_LABEL: Record<string, string> = {
  DRAFT: "Private",
  PENDING: "Pending review",
  PUBLISHED: "Published",
  REJECTED: "Reject",
};

export function ProfileTemplateLibrary({
  config,
  onApply,
}: {
  config: ProfileCustomizationConfig;
  onApply: (next: ProfileCustomizationConfig) => void;
}) {
  const [tab, setTab] = useState<"community" | "mine">("community");
  const [community, setCommunity] = useState<Template[]>([]);
  const [mine, setMine] = useState<Template[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"PRIVATE" | "PUBLIC">("PRIVATE");
  const [busy, setBusy] = useState(false);

  const load = () => {
    fetch("/api/profile/templates?scope=public")
      .then((res) => res.json())
      .then((body) => setCommunity(body.templates || []))
      .catch(() => setCommunity([]));
    fetch("/api/profile/templates?scope=mine")
      .then((res) => res.json())
      .then((body) => setMine(body.templates || []))
      .catch(() => setMine([]));
  };

  useEffect(() => {
    load();
  }, []);

  const apply = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/profile/templates/${id}/apply`, { method: "POST" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Could not apply");
      onApply(body.draft);
      toast.success("Template applied to the draft");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/profile/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, visibility, config }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Could not save the template");
      setTitle("");
      setDescription("");
      setTab("mine");
      load();
      toast.success(visibility === "PUBLIC" ? "Template submitted for review" : "Template saved");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  const share = async (slug: string) => {
    const url = `${window.location.origin}/t/${slug}`;
    await navigator.clipboard.writeText(url);
    toast.success("Share link copied");
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this template?")) return;
    const res = await fetch(`/api/profile/templates/${id}`, { method: "DELETE" });
    const body = await res.json();
    if (!res.ok) return toast.error(body.error || "Could not delete");
    load();
  };

  const list = tab === "mine" ? mine : community;

  return (
    <section className="rounded-5xl border border-pgreen/10 bg-white/90 p-6 shadow-soft backdrop-blur sm:p-8">
      <div className="mb-4 flex items-center gap-2">
        <LayoutTemplate className="text-pgreen" size={20} />
        <h2 className="font-display text-xl font-black text-dblue">Community template library</h2>
      </div>
      <p className="mb-4 text-sm text-gray-500">The template only includes colors and layout, not the creator's own content.</p>

      <div className="mb-5 grid gap-3 rounded-2xl border border-gray-200 p-4">
        <div className="text-sm font-black text-dblue">Save the current design as a template</div>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Template name, e.g. Purple Summer"
          className="rounded-xl border border-gray-200 px-3 py-2 text-sm"
          maxLength={60}
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short description"
          className="rounded-xl border border-gray-200 px-3 py-2 text-sm"
          rows={2}
          maxLength={200}
        />
        <div className="flex flex-wrap items-center gap-2">
          {(["PRIVATE", "PUBLIC"] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setVisibility(item)}
              className={`rounded-full px-3 py-1 text-xs font-bold ${visibility === item ? "bg-pgreen text-white" : "bg-gray-100 text-gray-600"}`}
            >
              {item === "PRIVATE" ? "Private" : "Public"}
            </button>
          ))}
          <button
            type="button"
            onClick={save}
            disabled={busy || title.trim().length < 2}
            className="ml-auto inline-flex items-center gap-2 rounded-xl bg-dblue px-3 py-2 text-sm font-bold text-white disabled:opacity-50"
          >
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            Save template
          </button>
        </div>
      </div>

      <div className="mb-3 flex gap-2">
        <button type="button" onClick={() => setTab("community")} className={`rounded-full px-3 py-1 text-xs font-bold ${tab === "community" ? "bg-pgreen text-white" : "bg-gray-100 text-gray-600"}`}>
          Community
        </button>
        <button type="button" onClick={() => setTab("mine")} className={`rounded-full px-3 py-1 text-xs font-bold ${tab === "mine" ? "bg-pgreen text-white" : "bg-gray-100 text-gray-600"}`}>
          Mine ({mine.length})
        </button>
      </div>

      {list.length === 0 ? (
        <p className="text-sm text-gray-400">{tab === "mine" ? "No templates yet." : "No public templates yet."}</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {list.map((item) => (
            <div key={item.id} className="overflow-hidden rounded-2xl border border-gray-200">
              <div className="h-2" style={{ background: `linear-gradient(90deg, ${item.config.theme.gradientColors.join(", ")})` }} />
              <div className="p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-black text-dblue">{item.title}</div>
                  <div className="mt-0.5 text-xs text-gray-400">
                    {item.authorName || "You"} · {item.useCount} uses · {STATUS_LABEL[item.status] || item.status}
                  </div>
                </div>
                <span className="h-8 w-8 rounded-full" style={{ background: item.config.theme.primary }} />
              </div>
              {item.description && <p className="mt-2 text-xs text-gray-500">{item.description}</p>}
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" disabled={busy} onClick={() => apply(item.id)} className="inline-flex items-center gap-1 rounded-lg bg-pgreen px-2.5 py-1 text-xs font-bold text-white">
                  <Check size={12} /> Use
                </button>
                <button type="button" onClick={() => share(item.slug)} className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-bold text-gray-600">
                  {item.visibility === "PUBLIC" ? <Globe size={12} /> : <Link2 size={12} />} Copy link
                </button>
                {tab === "mine" && (
                  <button type="button" onClick={() => remove(item.id)} className="inline-flex items-center gap-1 rounded-lg border border-red-100 px-2.5 py-1 text-xs font-bold text-red-600">
                    <Trash2 size={12} /> Delete
                  </button>
                )}
              </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
