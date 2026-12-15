import { Metadata } from "next";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getBrandConfig } from "@/lib/brand-config";
import { ChatConversationClient } from "@/components/chat/ChatConversationClient";

export async function generateMetadata(): Promise<Metadata> {
  const { brandName } = await getBrandConfig();
  return {
    title: "Chat",
    description: `Live chat on ${brandName}`,
  };
}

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
