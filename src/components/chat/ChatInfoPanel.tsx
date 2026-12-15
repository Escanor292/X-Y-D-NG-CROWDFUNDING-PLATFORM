"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { UserAvatar } from "./UserAvatar";
import { useEffect, useState } from "react";
import { X, Loader2, Search, Flag, Ban } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import ReportEvidenceFields from "@/components/report/ReportEvidenceFields";

interface ChatInfoPanelProps {
  conversationId: string;
  otherUserId?: string;
  otherUserName?: string;
  otherUserAvatar?: string;
  otherUserRole?: string;
  /** The other person's account has been deleted from the system */
  otherUserDeleted?: boolean;
  campaign?: {
    campaignId: string;
    title: string;
    coverImage?: string;
    currentAmount: number;
    goalAmount: number;
  };
  onClose?: () => void;
}

const INFO_REPORT_REASONS = [
  { value: "spam", label: "Spam / Ads" },
  { value: "harassment", label: "Harassment / Bullying" },
  { value: "inappropriate", label: "Inappropriate content" },
  { value: "scam", label: "Scam" },
  { value: "other", label: "Other reason" },
];

export function ChatInfoPanel({
  conversationId,
  otherUserId,
  otherUserName,
  otherUserAvatar,
  otherUserRole,
  otherUserDeleted = false,
  campaign,
  onClose,
}: ChatInfoPanelProps) {
  const { data: session } = useSession();
  const router = useRouter();
  const [sharedMedia, setSharedMedia] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Report dialog state
  const [showReportDialog, setShowReportDialog] = useState(false);
  const [reportReason, setReportReason] = useState("spam");
  const [reportDescription, setReportDescription] = useState("");
  const [reportOccurredAt, setReportOccurredAt] = useState("");
  const [reportImages, setReportImages] = useState<string[]>([]);
  const [reporting, setReporting] = useState(false);

  // Block state
  const [blocking, setBlocking] = useState(false);

  // Load shared media from messages with attachments
  useEffect(() => {
    let cancelled = false;
    const loadSharedMedia = async () => {
      try {
        const response = await fetch(
          `/api/chat/conversations/${conversationId}/messages?limit=100`
        );
        if (!response.ok) return;
        const data = await response.json();
        if (cancelled) return;
        const mediaItems: any[] = [];
        (data.messages || []).forEach((msg: any) => {
          if (msg.attachments) {
            msg.attachments.forEach((att: any) => {
              if (att.type === "image" || att.type === "file") {
                mediaItems.push({
                  url: att.url,
                  type: att.type,
                  filename: att.filename,
                  senderName: msg.senderName,
                });
              }
            });
          }
        });
        setSharedMedia(mediaItems);
      } catch (err) {
        console.error("Load shared media error:", err);
      }
    };
    if (conversationId) {
      setLoading(true);
      loadSharedMedia().finally(() => {
        if (!cancelled) setLoading(false);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [conversationId]);

  const handleReport = async () => {
    if (!reportDescription.trim()) {
      alert("Please describe why you're reporting this");
      return;
    }
    if (!reportOccurredAt) {
      alert("Please select when the incident happened");
      return;
    }
    if (reportImages.length < 1) {
      alert("Please attach at least 1 supporting image");
      return;
    }
    try {
      setReporting(true);
      const response = await fetch(
        `/api/chat/conversations/${conversationId}/report`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reason: reportReason,
            description: reportDescription.trim(),
            imageUrls: reportImages,
            occurredAt: reportOccurredAt || null,
          }),
        }
      );
      if (response.ok) {
        setShowReportDialog(false);
        setReportDescription("");
        setReportOccurredAt("");
        setReportImages([]);
        alert(
          "Thank you for the report. The admin team will review it as soon as possible."
        );
      } else {
        const data = await response.json();
        alert(data.error || "Could not submit the report");
      }
    } catch (err: any) {
      console.error("Report error:", err);
      alert(err.message || "Could not submit the report");
    } finally {
      setReporting(false);
    }
  };

  const handleBlockUser = async () => {
    if (!confirm(`Are you sure you want to block ${otherUserName || "this user"}?`)) {
      return;
    }
    try {
      setBlocking(true);
      const response = await fetch(
        `/api/chat/conversations/${conversationId}/block`,
        {
          method: "POST",
        }
      );
      if (response.ok) {
        alert("This user is blocked. This conversation will be hidden.");
        router.push("/chat");
      } else {
        const data = await response.json();
        alert(data.error || "Could not block the user");
      }
    } catch (err: any) {
      console.error("Block error:", err);
      alert(err.message || "Could not block the user");
    } finally {
      setBlocking(false);
    }
  };

  const handleSearchInConversation = () => {
    // Dispatch a custom event so ChatWindow can open its search dialog.
    // ChatWindow also has its own "Search" menu, so this is a convenience.
    window.dispatchEvent(
      new CustomEvent("chat:open-search", { detail: { conversationId } })
    );
    alert(
      "Use the 🔍 Search button on the chat toolbar to search this conversation."
    );
  };

  if (!otherUserId) {
    return (
      <div className="h-full flex items-center justify-center text-gray-500">
        <p>Select a conversation to view details</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Information</h2>
        {onClose && (
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-700 transition-colors"
            title="Close details"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto">
        {/* User info */}
        <div className="p-4 border-b border-gray-100">
          <div className="flex flex-col items-center text-center">
            <UserAvatar
              src={otherUserAvatar}
              name={otherUserName || "User"}
              size="lg"
              userId={otherUserId}
              clickable={true}
              deleted={otherUserDeleted}
            />
            <h3 className={`mt-3 font-semibold ${otherUserDeleted ? "text-gray-400 italic" : "text-gray-900"}`}>
              {otherUserDeleted ? "Deleted user" : otherUserName}
            </h3>
            <p className="text-sm text-gray-500">
              {otherUserDeleted ? "Account deleted" : otherUserRole || "User"}
            </p>
          </div>
        </div>

        {/* Campaign info */}
        {campaign && (
          <div className="p-4 border-b border-gray-100">
            <h4 className="text-sm font-semibold text-gray-900 mb-2">
              Campaign
            </h4>
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="font-medium text-gray-900 text-sm truncate">
                {campaign.title}
              </p>
              <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full"
                  style={{
                    width: `${(() => {
                      const raised = Number(campaign.currentAmount);
                      const goal = Number(campaign.goalAmount);
                      if (!Number.isFinite(raised) || !Number.isFinite(goal) || goal <= 0) return 0;
                      return Math.min(100, Math.round((raised / goal) * 100));
                    })()}%`,
                  }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {(() => {
                  const raised = Number(campaign.currentAmount);
                  const goal = Number(campaign.goalAmount);
                  const percent = Number.isFinite(raised) && Number.isFinite(goal) && goal > 0 ? Math.round((raised / goal) * 100) : 0;
                  return `${percent}% funded`;
                })()}
              </p>
            </div>
          </div>
        )}

        {/* Shared media */}
        <div className="p-4 border-b border-gray-100">
          <h4 className="text-sm font-semibold text-gray-900 mb-2">
            Shared media
          </h4>
          {loading ? (
            <p className="text-sm text-gray-500">Loading...</p>
          ) : sharedMedia.length === 0 ? (
            <p className="text-sm text-gray-500">No media yet</p>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {sharedMedia.map((media, index) => (
                <a
                  key={index}
                  href={media.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={media.filename}
                  className="aspect-square bg-gray-100 rounded-lg overflow-hidden block"
                >
                  {media.type === "image" ? (
                    <img
                      src={media.url}
                      alt={media.filename || "Media"}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-2">
                      <span className="text-[0.625rem] text-gray-500 text-center truncate">
                        {media.filename}
                      </span>
                    </div>
                  )}
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="p-4">
          <h4 className="text-sm font-semibold text-gray-900 mb-2">
            Options
          </h4>
          <div className="space-y-2">
            <button
              onClick={handleSearchInConversation}
              className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg transition-colors flex items-center gap-2"
            >
              <Search className="h-4 w-4" />
              Search this conversation
            </button>
            <button
              onClick={() => setShowReportDialog(true)}
              className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-2"
            >
              <Flag className="h-4 w-4" />
              Report conversation
            </button>
            <button
              onClick={handleBlockUser}
              disabled={blocking}
              className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              {blocking ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Ban className="h-4 w-4" />
              )}
              Block user
            </button>
          </div>
        </div>
      </div>

      {/* Report Dialog */}
      <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Flag className="h-5 w-5 text-red-500" />
              Report conversation
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-700">
                Report reason
              </label>
              {INFO_REPORT_REASONS.map((reason) => (
                <label
                  key={reason.value}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 cursor-pointer"
                >
                  <input
                    type="radio"
                    name="info-report-reason"
                    value={reason.value}
                    checked={reportReason === reason.value}
                    onChange={() => setReportReason(reason.value)}
                    className="accent-red-500"
                  />
                  <span className="text-sm text-gray-700">{reason.label}</span>
                </label>
              ))}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Detailed description <span className="text-red-500">*</span>
              </label>
              <Textarea
                placeholder="Please describe the issue you're facing in detail..."
                value={reportDescription}
                onChange={(e) => setReportDescription(e.target.value)}
                className="min-h-24"
              />
            </div>
            <ReportEvidenceFields
              occurredAt={reportOccurredAt}
              onOccurredAtChange={setReportOccurredAt}
              imageUrls={reportImages}
              onImageUrlsChange={setReportImages}
              disabled={reporting}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowReportDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleReport}
              disabled={reporting || !reportDescription.trim() || !reportOccurredAt || reportImages.length < 1}
              className="bg-red-500 hover:bg-red-600 text-white"
            >
              {reporting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                  Sending...
                </>
              ) : (
                "Submit report"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
