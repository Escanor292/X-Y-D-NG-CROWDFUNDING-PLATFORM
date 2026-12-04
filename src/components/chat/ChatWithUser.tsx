"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Loader2, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { chatRecordId } from "@/lib/chat-id";

interface ChatWithUserProps {
  targetUserId: string;
}

export function ChatWithUser({ targetUserId }: ChatWithUserProps) {
  const router = useRouter();
  const { data: session } = useSession();
  const [loading, setLoading] = useState(true);
  const [targetUser, setTargetUser] = useState<any>(null);

  useEffect(() => {
    const initChat = async () => {
      try {
        setLoading(true);

        // Load the target user
        const userRes = await fetch(`/api/users/${targetUserId}`);
        if (!userRes.ok) {
          throw new Error("User not found");
        }
        const userData = await userRes.json();
        setTargetUser(userData);

        // Find or create a conversation with this user (standard API)
        const convRes = await fetch("/api/chat/conversations/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            targetUserId: targetUserId,
          }),
        });

        if (!convRes.ok) {
          const errorData = await convRes.json();
          throw new Error(errorData.error || "Could not create the conversation");
        }

        const data = await convRes.json();
        // _id may be an object and needs to be converted to a string
        const conversationId = chatRecordId(data.conversation);

        // Go to the chat page for that conversation
        router.push(`/chat/${conversationId}`);
      } catch (error: any) {
        console.error("Error initializing chat:", error);
        toast.error(error.message || "Something went wrong");
        // Return to the main chat page
        setTimeout(() => router.push("/chat"), 2000);
      } finally {
        setLoading(false);
      }
    };

    if (session?.user && targetUserId) {
      initChat();
    }
  }, [session, targetUserId, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-pgreen mx-auto mb-4" />
          <p className="text-gray-600 font-medium">
            {targetUser ? `Opening a conversation with ${targetUser.name}...` : "Starting conversation..."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center">
      <div className="text-center">
        <p className="text-gray-600 mb-4">Redirecting...</p>
        <button
          onClick={() => router.push("/chat")}
          className="text-pgreen hover:text-fgreen font-medium flex items-center gap-2 mx-auto"
        >
          <ArrowLeft size={16} />
          Back to messages
        </button>
      </div>
    </div>
  );
}
