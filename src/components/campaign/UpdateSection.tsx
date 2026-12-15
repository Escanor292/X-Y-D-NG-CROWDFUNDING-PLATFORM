"use client";

import { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { PlusCircle, Sparkles, Send, Search, Tag, Pin, Edit2, Trash2, X } from "lucide-react";
import { asStringList } from "@/lib/campaign-helpers";
import { ImageUpload } from "@/components/shared/ImageUpload";
import { Button } from "@/components/ui/button";
import { ProductionEditor } from "@/components/editor";
import { EDITOR_PLACEHOLDERS } from "@/lib/editor/constants";
import RichTextRenderer from "@/components/shared/RichTextRenderer";
import { ProductBoxRenderer } from "@/components/shared/ProductBoxRenderer";
import { formatFullDateTime } from "@/lib/utils";
import QuickAiWriter from "@/components/ai/QuickAiWriter";

interface UpdateSectionProps {
  campaignId: string;
  slug: string;
  isCreator: boolean;
}

// Tag list, each with its own colors
const TAG_CONFIG: Record<string, { bg: string; text: string; border: string }> = {
  "Progress": { bg: "bg-blue-100", text: "text-blue-700", border: "border-blue-200" },
  "Production": { bg: "bg-purple-100", text: "text-purple-700", border: "border-purple-200" },
  "Experiment": { bg: "bg-orange-100", text: "text-orange-700", border: "border-orange-200" },
  "Shipping": { bg: "bg-cyan-100", text: "text-cyan-700", border: "border-cyan-200" },
  "Packing": { bg: "bg-pink-100", text: "text-pink-700", border: "border-pink-200" },
  "Design": { bg: "bg-indigo-100", text: "text-indigo-700", border: "border-indigo-200" },
  "Materials": { bg: "bg-amber-100", text: "text-amber-700", border: "border-amber-200" },
  "Quality": { bg: "bg-emerald-100", text: "text-emerald-700", border: "border-emerald-200" },
  "Improvement": { bg: "bg-teal-100", text: "text-teal-700", border: "border-teal-200" },
  "Complete": { bg: "bg-green-100", text: "text-green-700", border: "border-green-200" },
  "Challenge": { bg: "bg-red-100", text: "text-red-700", border: "border-red-200" },
  "Success": { bg: "bg-lime-100", text: "text-lime-700", border: "border-lime-200" },
  "Thank you": { bg: "bg-rose-100", text: "text-rose-700", border: "border-rose-200" },
  "Notifications": { bg: "bg-slate-100", text: "text-slate-700", border: "border-slate-200" }
};

const AVAILABLE_TAGS = Object.keys(TAG_CONFIG);

const getTagStyle = (tag: string) => {
  return TAG_CONFIG[tag] || { bg: "bg-gray-100", text: "text-gray-700", border: "border-gray-200" };
};

export default function UpdateSection({ campaignId, slug, isCreator }: UpdateSectionProps) {
  const { data: session } = useSession();
  const formRef = useRef<HTMLDivElement>(null); // Form ref
  const [updates, setUpdates] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null); // Id of the update being edited
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [selectedTag, setSelectedTag] = useState<string>(""); // Only one tag
  const [isPinned, setIsPinned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  // Search & Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTag, setFilterTag] = useState("");
  const [allTags, setAllTags] = useState<string[]>([]);

  useEffect(() => {
    fetchUpdates();
  }, [slug, searchQuery, filterTag]);

  const fetchUpdates = async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append("search", searchQuery);
      if (filterTag) params.append("tag", filterTag);

      const res = await fetch(`/api/campaigns/${slug}/updates?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setUpdates(data.map((update: { tags?: unknown }) => ({ ...update, tags: asStringList(update.tags) })));

      if (!filterTag && !searchQuery) {
        const uniqueTags = Array.from(new Set<string>(data.flatMap((update: { tags?: unknown }) => asStringList(update.tags))));
        setAllTags(uniqueTags);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setFetching(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    setLoading(true);
    try {
      const url = editingId
        ? `/api/campaigns/${slug}/updates/${editingId}`
        : `/api/campaigns/${slug}/updates`;

      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content,
          imageUrl,
          tags: selectedTag ? [selectedTag] : [], // Only one tag
          isPinned,
        })
      });

      const data = await res.json();
      if (res.ok) {
        if (editingId) {
          // Replace the update in the list
          setUpdates(updates.map(u => u.id === editingId ? data : u));
        } else {
          // Prepend the new update
          setUpdates([data, ...updates]);
        }

        // Reset form
        setTitle("");
        setContent("");
        setImageUrl("");
        setSelectedTag("");
        setIsPinned(false);
        setEditingId(null);
        setShowForm(false);
      } else {
        alert(data.error || "Error saving update");
      }
    } catch (err) {
      console.error(err);
      alert("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (update: any) => {
    setEditingId(update.id);
    setTitle(update.title);
    setContent(update.content);
    setImageUrl(update.imageUrl || "");
    setSelectedTag(update.tags?.[0] || "");
    setIsPinned(update.isPinned || false);
    setShowForm(true);

    // Scroll to form sau khi render
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setTitle("");
    setContent("");
    setImageUrl("");
    setSelectedTag("");
    setIsPinned(false);
    setShowForm(false);
  };

  const handleDelete = async (updateId: string) => {
    if (!confirm("Delete this update?")) return;

    try {
      const res = await fetch(`/api/campaigns/${slug}/updates/${updateId}`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (res.ok) {
        setUpdates(updates.filter(u => u.id !== updateId));
      } else {
        alert(data.error || "Error deleting update");
      }
    } catch (err) {
      console.error(err);
      alert("Something went wrong");
    }
  };

  return (
    <div className="space-y-12">
      {/* Form toggle (project owner only) */}
      {isCreator && (
        <div className="flex justify-between items-center bg-blue-50 border border-blue-100 p-8 rounded-5xl shadow-soft">
          <div>
            <h3 className="text-xl font-black text-gray-900 mb-1 tracking-tight">Update project progress</h3>
            <p className="text-xs text-blue-600 font-black uppercase tracking-widest leading-relaxed">Share the good news with your supporters!</p>
          </div>
          <Button
            onClick={() => setShowForm(!showForm)}
            className="h-14 px-8 bg-blue-600 text-white font-black rounded-2xl hover:bg-black transition flex items-center gap-2 shadow-lg active:scale-95"
          >
            <PlusCircle size={20} />
            {showForm ? "Close form" : "Post an update"}
          </Button>
        </div>
      )}

      {/* Post an update */}
      {showForm && (
        <div ref={formRef} className="bg-white rounded-5xl border border-gray-100 p-10 shadow-premium animate-in slide-in-from-top-4 duration-500">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-black text-gray-900">
              {editingId ? "Edit update" : "Post an update"}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="text-gray-400 hover:text-gray-600 flex items-center gap-2 text-sm font-bold"
              >
                <X size={16} />
                Cancel editing
              </button>
            )}
          </div>
          <form onSubmit={handleSubmit} className="space-y-8">
            <div className="space-y-4">
              <label className="text-xs font-black text-gray-900 uppercase tracking-widest">Newsletter title</label>
              <input
                className="w-full p-6 bg-gray-50 border-0 rounded-3xl focus:ring-2 focus:ring-blue-600 text-lg font-black placeholder:text-gray-400 leading-none"
                placeholder="E.g. We've reached 50% of the goal! 🎉"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-black text-gray-900 uppercase tracking-widest">Detailed content</label>
                <QuickAiWriter
                  task="campaign-progress"
                  defaultTitle={title}
                  onApply={setContent}
                  label="AI viết bản cập nhật"
                />
              </div>
              <ProductionEditor
                content={content}
                onChange={setContent}
                config={{
                  placeholder: EDITOR_PLACEHOLDERS.UPDATE_POST,
                  autosave: false,
                  enableBubbleMenu: true,
                }}
              />
            </div>

            <div className="space-y-4">
              <label className="text-xs font-black text-gray-900 uppercase tracking-widest flex items-center gap-2">
                <Tag size={14} />
                Category (pick one)
              </label>

              <select
                className="w-full p-4 bg-gray-50 border-0 rounded-3xl focus:ring-2 focus:ring-blue-600 text-sm font-bold"
                value={selectedTag}
                onChange={(e) => setSelectedTag(e.target.value)}
              >
                <option value="">-- None --</option>
                {AVAILABLE_TAGS.map((tag) => (
                  <option key={tag} value={tag}>{tag}</option>
                ))}
              </select>

              {selectedTag && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500 font-bold">Selected:</span>
                  <span className={`inline-flex items-center gap-1 px-4 py-2 ${getTagStyle(selectedTag).bg} ${getTagStyle(selectedTag).text} border ${getTagStyle(selectedTag).border} rounded-full text-sm font-bold`}>
                    #{selectedTag}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center gap-3 p-4 bg-amber-50 rounded-2xl border border-amber-200">
              <input
                type="checkbox"
                id="isPinned"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="w-5 h-5 rounded"
              />
              <label htmlFor="isPinned" className="text-sm font-bold text-amber-900 flex items-center gap-2 cursor-pointer">
                <Pin size={16} />
                Pin this update to the top (important)
              </label>
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={loading}
                className="h-18 px-12 bg-gray-900 text-white font-black rounded-4xl hover:bg-blue-600 transition flex items-center gap-3 shadow-xl active:scale-95"
              >
                <Send size={20} />
                {editingId ? "Update" : "Publish update"}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Search & Filter */}
      <div className="bg-white rounded-4xl border border-gray-100 p-6 shadow-soft space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by name or content..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border-0 rounded-xl focus:ring-2 focus:ring-blue-600 text-sm"
            />
          </div>

          {allTags.length > 0 && (
            <div className="flex items-center gap-2">
              <Tag className="text-gray-400" size={18} />
              <select
                value={filterTag}
                onChange={(e) => setFilterTag(e.target.value)}
                className="px-4 py-3 bg-gray-50 border-0 rounded-xl focus:ring-2 focus:ring-blue-600 text-sm font-bold"
              >
                <option value="">All categories</option>
                {allTags.map((tag) => (
                  <option key={tag} value={tag}>{tag}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {(searchQuery || filterTag) && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-gray-500 font-bold">Filtering:</span>
            {searchQuery && (
              <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full font-bold">
                "{searchQuery}"
              </span>
            )}
            {filterTag && (
              <span className={`px-3 py-1 ${getTagStyle(filterTag).bg} ${getTagStyle(filterTag).text} rounded-full font-bold`}>
                #{filterTag}
              </span>
            )}
            <button
              onClick={() => { setSearchQuery(""); setFilterTag(""); }}
              className="ml-2 text-gray-400 hover:text-gray-600 underline"
            >
              Clear filters
            </button>
          </div>
        )}
      </div>

      {/* Layout with Sidebar - Kickstarter style */}
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar - List of updates */}
        {!fetching && updates.length > 0 && (
          <div className="lg:w-64 flex-shrink-0">
            <div className="bg-white rounded-2xl border border-gray-200 p-4 sticky top-4">
              <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4 px-2">
                Update list
              </h3>
              <div className="space-y-1 max-h-[600px] overflow-y-auto">
                {updates.map((update) => (
                  <a
                    key={update.id}
                    href={`#update-${update.id}`}
                    className="block px-3 py-2 rounded-lg hover:bg-gray-50 transition group"
                  >
                    <div className="flex items-start gap-2">
                      {update.isPinned && (
                        <Pin size={12} className="text-amber-500 mt-1 flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-gray-900 group-hover:text-blue-600 transition truncate">
                          {update.title}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(update.createdAt).toLocaleDateString('vi-VN')}
                        </p>
                        {asStringList(update.tags).length > 0 && (
                          <span className={`inline-block mt-1 px-2 py-0.5 ${getTagStyle(asStringList(update.tags)[0]).bg} ${getTagStyle(asStringList(update.tags)[0]).text} rounded text-xs font-bold`}>
                            {asStringList(update.tags)[0]}
                          </span>
                        )}
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Main Content - Update details */}
        <div className="flex-1 min-w-0">
          <div className="relative space-y-12">
            <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest border-b pb-4">
              Campaign update history ({updates.length})
            </h3>

            {fetching ? (
              <div className="py-24 text-center text-gray-400 font-bold animate-pulse uppercase tracking-widest text-xs italic">Syncing data...</div>
            ) : updates.length > 0 ? (
              <div className="space-y-16">
                {updates.map((update, idx) => (
                  <div key={update.id} id={`update-${update.id}`} className="relative group animate-fade-in-up scroll-mt-4">
                    <div className="space-y-4">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <h4 className="text-2xl font-black text-gray-900 tracking-tight leading-[0.9] group-hover:text-blue-600 transition">{update.title}</h4>
                          {update.isPinned && (
                            <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded-lg text-[0.625rem] font-black uppercase flex items-center gap-1">
                              <Pin size={10} />
                              Ghim
                            </span>
                          )}
                        </div>
                        <span className="text-[0.625rem] text-gray-400 font-black uppercase tracking-widest leading-none bg-gray-50 px-3 py-1 rounded-full">{formatFullDateTime(update.createdAt)}</span>
                      </div>

                      {asStringList(update.tags).length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {asStringList(update.tags).map((tag: string) => {
                            const style = getTagStyle(tag);
                            return (
                              <button
                                key={tag}
                                type="button"
                                onClick={() => setFilterTag(tag)}
                                className={`px-4 py-2 ${style.bg} ${style.text} border ${style.border} rounded-full text-sm font-bold shadow-sm`}
                              >
                                #{tag}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <div className="bg-white border border-gray-100 p-10 rounded-5xl shadow-soft group-hover:shadow-premium transition-all duration-500">
                        <div className="mb-8">
                          <>
                            <RichTextRenderer content={update.content} />
                            <ProductBoxRenderer />
                          </>
                        </div>
                        {update.imageUrl && (
                          <div className="relative w-full h-[400px] overflow-hidden rounded-4xl border border-gray-100 shadow-inner group/img">
                            <img src={update.imageUrl} alt="Update visuals" className="w-full h-full object-cover group-hover/img:scale-110 transition-transform duration-700" />
                          </div>
                        )}

                        {/* Edit & Delete buttons for creator */}
                        {isCreator && (
                          <div className="flex items-center gap-3 mt-6 pt-6 border-t border-gray-100">
                            <button
                              onClick={() => handleEdit(update)}
                              className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition text-sm font-bold"
                            >
                              <Edit2 size={16} />
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(update.id)}
                              className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition text-sm font-bold"
                            >
                              <Trash2 size={16} />
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-24 text-center glass-morphism rounded-6xl">
                <PlusCircle className="mx-auto text-gray-200 mb-4" size={56} />
                <p className="text-gray-400 font-black text-xs uppercase tracking-widest italic">
                  {searchQuery || filterTag ? "No matching results." : "No updates from the project owner yet."}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
