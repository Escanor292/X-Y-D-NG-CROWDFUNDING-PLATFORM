import { Metadata } from "next";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { ChatConversationClient } from "@/components/chat/ChatConversationClient";

export const metadata: Metadata = {
  title: "Chat | Tử Tế Fund",
  description: "Live chat on Tử Tế Fund",
};

interface ChatConversationPageProps {
  params: Promise<{
    conversationId: string;
  }>;
}

export default async function ChatConversationPage({ params }: ChatConversationPageProps) {
  const session = await auth();

  if (!session?.user) {
    redirect("/auth/login?callbackUrl=/chat");
  }

  const { conversationId } = await params;

  return <ChatConversationClient conversationId={conversationId} />;
}
