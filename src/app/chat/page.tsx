import { Metadata } from "next";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { ChatWithUser } from "@/components/chat/ChatWithUser";
import { ChatPageClient } from "@/components/chat/ChatPageClient";

export const metadata: Metadata = {
  title: "Messages | Tử Tế Fund",
  description: "Manage your messages",
};

interface ChatPageProps {
  searchParams: Promise<{ userId?: string }>;
}

export default async function ChatPage({ searchParams }: ChatPageProps) {
  const session = await auth();

  if (!session?.user) {
    redirect("/auth/login?callbackUrl=/chat");
  }

  const params = await searchParams;
  const targetUserId = params.userId;

  // If the URL has a userId, show the chat with that user
  if (targetUserId) {
    return <ChatWithUser targetUserId={targetUserId} />;
  }

  // Otherwise show the new chat layout with ChatSidebar
  return <ChatPageClient />;
}
