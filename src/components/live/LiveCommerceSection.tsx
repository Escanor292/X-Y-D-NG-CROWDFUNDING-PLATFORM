"use client";

import { useCallback, useState, useEffect } from "react";
import LiveStreamPlayer from "./LiveStreamPlayer";
import { formatVND } from "@/lib/utils";
import { Sparkles, ShoppingBag, ShieldCheck, CheckCircle2, ChevronRight, Gift } from "lucide-react";
import CheckoutButton from "@/app/campaigns/[slug]/CheckoutButton";

export interface LiveRewardItem {
  id: string;
  title: string;
  minAmount: number;
  description?: string | null;
  imageUrl?: string | null;
  currentStock?: number | null;
}

interface LiveCommerceSectionProps {
  videoUrl: string;
  campaignId: string;
  campaignTitle: string;
  rewards?: LiveRewardItem[];
}

type LiveDonation = {
  id: string;
  name: string;
  amount: number;
  rewardTitle: string | null;
  createdAt: string;
};

type LiveCommentItem = {
  id: string;
  name: string;
  avatar: string | null;
  content: string;
  createdAt: string;
};

function clockLabel(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
}

export default function LiveCommerceSection({
  videoUrl,
  campaignId,
  campaignTitle,
  rewards = [],
}: LiveCommerceSectionProps) {
  const [pinnedIndex, setPinnedIndex] = useState(0);
  const [donations, setDonations] = useState<LiveDonation[]>([]);
  const [comments, setComments] = useState<LiveCommentItem[]>([]);
  const [alertIndex, setAlertIndex] = useState(0);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const pinnedReward = rewards.length > 0 ? rewards[pinnedIndex] : null;

  const loadFeed = useCallback(async () => {
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/live`, { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setDonations(Array.isArray(data.donations) ? data.donations : []);
      setComments(Array.isArray(data.comments) ? data.comments : []);
    } catch {
      // Mạng chập chờn thì giữ dữ liệu cũ, lần poll sau thử lại.
    }
  }, [campaignId]);

  useEffect(() => {
    void loadFeed();
    const timer = setInterval(() => void loadFeed(), 8000);
    return () => clearInterval(timer);
  }, [loadFeed]);

  // Mỗi 6 giây nhảy sang khoản ủng hộ kế tiếp để không che màn hình live.
  useEffect(() => {
    if (donations.length < 2) return;
    const timer = setInterval(() => setAlertIndex((index) => index + 1), 6000);
    return () => clearInterval(timer);
  }, [donations.length]);

  const activeAlert = donations.length ? donations[alertIndex % donations.length] : null;

  const submitComment = async (event: React.FormEvent) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending) return;
    setSending(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/live`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Không gửi được bình luận");
      setComments((list) => [...list, data.comment]);
      setDraft("");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Không gửi được bình luận");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Stream Main Player */}
      <div className="relative">
        <LiveStreamPlayer url={videoUrl} title={`Live: ${campaignTitle}`} />

        {/* Dono alert overlay — lấy từ pledges SUCCESS của chính chiến dịch này */}
        {activeAlert && (
          <div className="pointer-events-none absolute bottom-4 left-4 z-20 max-w-[85%]">
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-400/40 bg-black/85 px-3 py-2 text-emerald-300 shadow-lg backdrop-blur">
              <Gift className="h-4 w-4 shrink-0 text-emerald-400" />
              <div className="text-xs font-semibold leading-tight">
                <span className="text-white">{activeAlert.name}</span> vừa ủng hộ{" "}
                <span className="font-black text-emerald-300">{formatVND(activeAlert.amount)}</span>
                <span className="mt-0.5 block text-[0.6875rem] font-medium text-emerald-200/80">
                  {activeAlert.rewardTitle ? `kèm quà: ${activeAlert.rewardTitle}` : "ủng hộ không kèm quà"}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Live chat: bình luận thật, tự làm mới mỗi 8 giây */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between border-b border-gray-100 pb-2">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-emerald-100 p-1.5 text-emerald-600">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-gray-900">Bình luận trực tiếp</h3>
              <p className="text-[0.6875rem] text-gray-500">
                {donations.length > 0
                  ? `${donations.length} khoản ủng hộ gần nhất đang chạy trên màn hình live`
                  : "Chưa có khoản ủng hộ nào được ghi nhận"}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-gray-100 px-2.5 py-1 text-[0.625rem] font-bold uppercase text-gray-500">
            {comments.length} bình luận
          </span>
        </div>

        <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
          {comments.length === 0 ? (
            <p className="py-6 text-center text-xs text-gray-400">Chưa có bình luận nào. Mở màn hình thứ hai để thử.</p>
          ) : (
            comments.map((comment) => (
              <div key={comment.id} className="flex items-start gap-2 rounded-xl bg-gray-50/70 px-3 py-2">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center overflow-hidden rounded-full bg-emerald-100 text-[0.625rem] font-black text-emerald-700">
                  {comment.avatar ? (
                    <img src={comment.avatar} alt="" className="h-full w-full object-cover" />
                  ) : (
                    comment.name.slice(0, 1).toUpperCase()
                  )}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[0.6875rem] text-gray-500">
                    <span className="font-bold text-gray-700">{comment.name}</span>
                    <span>{clockLabel(comment.createdAt)}</span>
                  </div>
                  <p className="break-words text-sm text-gray-800">{comment.content}</p>
                </div>
              </div>
            ))
          )}
        </div>

        <form onSubmit={submitComment} className="mt-3 flex items-center gap-2 border-t border-gray-100 pt-3">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={300}
            placeholder="Viết bình luận cho buổi live…"
            className="h-10 min-w-0 flex-1 rounded-xl border border-gray-200 px-3 text-sm text-gray-800 outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="h-10 shrink-0 rounded-xl bg-emerald-700 px-4 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:opacity-50"
          >
            {sending ? "Đang gửi…" : "Gửi"}
          </button>
        </form>
        {notice ? <p className="mt-2 text-xs font-semibold text-red-600">{notice}</p> : null}
      </div>

      {/* Live Commerce Products / Pinned Rewards Shelf */}
      {rewards.length > 0 && (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <span className="p-1.5 rounded-lg bg-orange-100 text-orange-600">
                <ShoppingBag className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-gray-900">Direct rewards & perks package</h3>
                <p className="text-xs text-gray-500">Close a pledge during the livestream</p>
              </div>
            </div>

            {/* Quick Checkout Trigger */}
            <CheckoutButton
              campaignId={campaignId}
              rewards={rewards.map((r) => ({
                id: r.id,
                title: r.title,
                amount: r.minAmount,
                description: r.description || "",
              }))}
            />
          </div>

          {/* Currently Pinned Highlight Card */}
          {pinnedReward && (
            <div className="rounded-xl border-2 border-emerald-500/60 bg-gradient-to-r from-emerald-50/50 to-white p-4 mb-4">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[0.625rem] font-black uppercase tracking-wider">
                    <Sparkles className="w-3 h-3" />
                    Pinned for sale on Live
                  </div>
                  <h4 className="text-base font-extrabold text-gray-900">{pinnedReward.title}</h4>
                  <p className="text-xs text-gray-600 line-clamp-2">{pinnedReward.description}</p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-lg font-black text-emerald-600">{formatVND(pinnedReward.minAmount)}</div>
                  {typeof pinnedReward.currentStock === "number" && (
                    <div className="text-[0.625rem] font-medium text-gray-500">
                      Left: {pinnedReward.currentStock} spots
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Other Rewards Selector */}
          {rewards.length > 1 && (
            <div className="space-y-2">
              <div className="text-[0.6875rem] font-bold uppercase tracking-wider text-gray-400">
                Other reward tiers in this campaign:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {rewards.map((reward, index) => {
                  const isSelected = index === pinnedIndex;
                  return (
                    <button
                      key={reward.id}
                      onClick={() => setPinnedIndex(index)}
                      className={`flex items-center justify-between p-2.5 rounded-xl border text-left transition-all ${
                        isSelected
                          ? "border-emerald-600 bg-emerald-50/40 shadow-sm"
                          : "border-gray-100 hover:border-gray-300 bg-gray-50/50"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="text-xs font-bold text-gray-800 truncate">{reward.title}</div>
                        <div className="text-xs font-semibold text-emerald-600">{formatVND(reward.minAmount)}</div>
                      </div>
                      {isSelected ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
