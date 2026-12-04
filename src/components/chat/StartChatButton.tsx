"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { MessageCircle, Loader2 } from "lucide-react";
import { chatRecordId } from "@/lib/chat-id";
import {
  encodeProductMarker,
  type ProductCardData,
} from "@/components/chat/ProductMessageCard";

interface StartChatButtonProps {
  campaignId?: string;
  campaignOwnerId: string;
  campaignOwnerName: string;
  campaignTitle?: string;
  campaignSlug?: string;
  /** Product id to attach to the conversation and the intro message */
  rewardId?: string;
  /** Product name (with price) for the intro message when asking about a product */
  rewardTitle?: string;
  /** Sale price shown in the intro message */
  rewardPrice?: string;
  /** Product image URL shown on the product card in the message */
  rewardImage?: string;
  /** Original price, struck through when there is a discount */
  rewardOriginalPrice?: string;
  /** Pre-order status and estimated delivery date */
  rewardIsPreorder?: boolean;
  rewardDeliveryDate?: string | null;
  variant?: "default" | "outline" | "none";
  className?: string;
  label?: string;
}

export function StartChatButton({
  campaignId,
  campaignOwnerId,
  campaignOwnerName,
  campaignTitle,
  campaignSlug,
  rewardId,
  rewardTitle,
  rewardPrice,
  rewardImage,
  rewardOriginalPrice,
  rewardIsPreorder = false,
  rewardDeliveryDate,
  variant = "default",
  className = "",
  label,
}: StartChatButtonProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const [loading, setLoading] = useState(false);

  const handleStartChat = async () => {
    // Check if user is logged in
    if (!session?.user) {
      const callbackUrl = rewardId
        ? `/products/${rewardId}`
        : campaignSlug
          ? `/campaigns/${campaignSlug}`
          : campaignId
            ? `/campaigns/${campaignId}`
            : `/profile/${campaignOwnerId}`;
      router.push(`/auth/login?callbackUrl=${callbackUrl}`);
      return;
    }

    // Check if user is the campaign owner
    if (session.user.id === campaignOwnerId) {
      alert("You can't message yourself");
      return;
    }

    try {
      setLoading(true);

      // Start or get conversation
      const response = await fetch("/api/chat/conversations/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetUserId: campaignOwnerId,
          campaignId,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Could not start the conversation");
      }

      const data = await response.json();
      const conversationId = chatRecordId(data.conversation);

      // Intro message: prefer product details (when opened from a product page);
      // otherwise use the campaign or project
      let introMessage: string | null = null;
      if (rewardId && rewardTitle) {
        const rewardUrl = `${window.location.origin}/products/${rewardId}`;
        const productCard = encodeProductMarker({
          id: rewardId,
          title: rewardTitle,
          price: rewardPrice || "",
          image: rewardImage,
          originalPrice: rewardOriginalPrice,
          isPreorder: rewardIsPreorder,
          deliveryDate: rewardDeliveryDate || null,
        } as ProductCardData);
        introMessage =
          `👋 Hello ${campaignOwnerName}!\n\n` +
          `I'd like to ask about your product:\n\n` +
          `${productCard}\n\n` +
          `Could you tell me more about this product?\n` +
          `🔗 ${rewardUrl}`;
      } else if (campaignTitle) {
        const campaignUrl = campaignSlug
          ? `${window.location.origin}/campaigns/${campaignSlug}`
          : `${window.location.origin}/campaigns/${campaignId}`;

        introMessage =
          `👋 Hello ${campaignOwnerName}!\n\n` +
          `I'd like to talk about your project:\n` +
          `📋 ${campaignTitle}\n` +
          `🔗 ${campaignUrl}\n\n` +
          `Could you help me learn more about this project?`;
      }

      // Send the intro message (ignore errors and still open the chat)
      if (introMessage) {
        try {
          await fetch(`/api/chat/conversations/${conversationId}/messages`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: introMessage }),
          });
        } catch {
          // Do not block the user if the automatic message fails
          console.warn("Could not send intro message, continuing to chat...");
        }
      }

      // Navigate to chat screen
      router.push(`/chat/${conversationId}`);
    } catch (err: any) {
      console.error("Start chat error:", err);
      alert(err.message || "Could not start the conversation");
    } finally {
      setLoading(false);
    }
  };

  const baseClasses = "flex items-center gap-2 rounded-lg px-4 py-2 font-medium transition-colors";
  const variantClasses = {
    default: "bg-primary text-white hover:bg-primary/90",
    outline: "border border-primary text-primary hover:bg-primary/5",
    none: "",
  };

  return (
    <button
      onClick={handleStartChat}
      disabled={loading}
      className={`${baseClasses} ${variantClasses[variant as keyof typeof variantClasses]} ${className} disabled:opacity-50 disabled:cursor-not-allowed`}
    >
      {loading ? (
        <Loader2 className="h-5 w-5 animate-spin" />
      ) : (
        <MessageCircle className="h-5 w-5" />
      )}
      <span>{label || `Message ${campaignOwnerName}`}</span>
    </button>
  );
}
